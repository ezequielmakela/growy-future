"""python manage.py seed_demo  (repõe a demo; agenda uma vez por noite)"""

import uuid
from datetime import timedelta

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from karta.models import (Category, Customer, Expense, Membership, Order, OrderItem,
                          Product, Restaurant)

MENU = {
    "Hambúrgueres": [("Burger da Casa", 6500, 2300, True), ("Burger Duplo", 8500, 3400, False)],
    "Combos": [("Combo Burger da Casa", 7500, 2900, True), ("Combo Duplo", 9800, 4000, False)],
    "Para a família": [("Balde Família", 19500, 8200, True), ("Mesa para 4", 24000, 10500, False)],
    "Bebidas": [("Sumo de múcua", 1500, 500, False), ("Gasosa", 800, 350, False)],
    "Sobremesas": [("Brownie", 2500, 900, False)],
}


class Command(BaseCommand):
    @transaction.atomic
    def handle(self, *args, **options):
        existing = Restaurant.objects.filter(slug="demo-growy").first()
        if existing and not existing.is_demo:
            raise CommandError("demo-growy existe e não está marcado como demo. Não apago nada.")
        if existing:
            existing.delete()
        r = Restaurant.objects.create(name="Demo Bistrô", slug="demo-growy", prefix="DEMO", is_demo=True)
        for order, (name, products) in enumerate(MENU.items(), start=1):
            cat = Category.objects.create(restaurant=r, name=name, sort_order=order)
            for pname, price, cost, star in products:
                Product.objects.create(
                    restaurant=r, category=cat, name=pname, price=price, cost_price=cost, is_star=star
                )
        user, _ = get_user_model().objects.get_or_create(username="demo")
        user.set_unusable_password()
        user.is_staff = user.is_superuser = False
        user.save()
        Membership.objects.create(user=user, restaurant=r, role="manager")
        history(r)
        recent(r)
        self.stdout.write(self.style.SUCCESS("Demo pronta."))


def history(r):
    """Vendas, despesas e clientes de exemplo, para a demo não abrir vazia."""
    products = list(Product.objects.filter(restaurant=r))
    now = timezone.now()
    people = [
        Customer.objects.create(restaurant=r, name=name, whatsapp=f"+244 000 000 00{i}", card_token=uuid.uuid4())
        for i, name in enumerate(["Cliente Exemplo A", "Cliente Exemplo B", "Cliente Exemplo C"], start=1)
    ]
    # cerca de um ano de vendas, para o Konta mostrar meses comparáveis
    orders, baskets = [], []
    n = 0
    for day in range(15, 365):
        for i in range(7 + day * 3 % 4):
            n += 1
            when = now - timedelta(days=day, minutes=i * 19)
            items = [products[n % len(products)], products[(n * 3 + 1) % len(products)]]
            orders.append(Order(
                restaurant=r, order_code=f"DEMO-H{n:05}", customer=people[n % 3] if n % 90 == 0 else None,
                table_number=str(n % 12 + 1), status="delivered", payment_status="paid", paid_at=when,
                total_amount=sum(p.price for p in items),
            ))
            baskets.append((when, items))
    Order.objects.bulk_create(orders, batch_size=500)
    # o MySQL não devolve os ids numa criação em bloco: lêem-se pelo código
    saved = {o.order_code: o for o in Order.objects.filter(restaurant=r, order_code__startswith="DEMO-H")}
    lines = []
    for order, (when, items) in zip(orders, baskets):
        row = saved[order.order_code]
        row.created_at = when
        lines += [OrderItem(order=row, product=p, quantity=1, unit_price=p.price, unit_cost=p.cost_price) for p in items]
        if order.customer:
            c = order.customer
            c.total_visits += 1
            c.total_spent += order.total_amount
            c.last_visit_at = max(c.last_visit_at or when, when)
    Order.objects.bulk_update(saved.values(), ["created_at"], batch_size=500)
    OrderItem.objects.bulk_create(lines, batch_size=500)
    for c in people:
        c.save()
    expenses(r)


# despesas de um mês inteiro, em proporção às vendas de exemplo
MONTHLY = (("Renda (exemplo)", 600_000), ("Salários (exemplo)", 1_100_000), ("Energia e água (exemplo)", 250_000), ("Gás (exemplo)", 100_000))


def expenses(r):
    today = timezone.localdate()
    month = today.replace(day=1)
    for back in range(12):
        # no mês em curso conta só o que corresponde aos dias já passados
        share = min(today.day / 30, 1) if back == 0 else 1
        day = today if back == 0 else month.replace(day=5)
        Expense.objects.bulk_create(
            [Expense(restaurant=r, description=name, amount=round(value * share), date=day) for name, value in MONTHLY]
        )
        month = (month - timedelta(days=1)).replace(day=1)


def recent(r):
    """Duas semanas vivas e um dia a meio, para a demo se perceber num olhar."""
    products = list(Product.objects.filter(restaurant=r))
    now = timezone.now()

    def order(n, when, status, paid):
        items = [products[n % len(products)], products[(n * 3 + 1) % len(products)]]
        o = Order.objects.create(
            restaurant=r, table_number=str(n % 8 + 1), status=status,
            payment_status="paid" if paid else "pending", paid_at=when if paid else None,
            total_amount=sum(p.price for p in items),
        )
        Order.objects.filter(pk=o.pk).update(created_at=when)
        for p in items:
            OrderItem.objects.create(order=o, product=p, quantity=1, unit_price=p.price, unit_cost=p.cost_price)

    n = 0
    for day in range(1, 15):
        for i in range(5 + (14 - day) // 3 + day % 3):
            n += 1
            order(n, now - timedelta(days=day, minutes=i * 23), "delivered", True)
    # hoje: já pagos, por cobrar, e três ainda na cozinha
    for i in range(15):
        n += 1
        order(n, now - timedelta(minutes=20 + i * 9), "delivered", i > 0)
    for minutes, status in ((12, "preparing"), (6, "received"), (2, "received")):
        n += 1
        order(n, now - timedelta(minutes=minutes), status, False)
