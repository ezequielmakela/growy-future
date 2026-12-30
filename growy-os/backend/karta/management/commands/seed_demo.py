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
    for n in range(240):
        when = now - timedelta(days=(n * 7) % 330, minutes=n)
        customer = people[n % 3] if n % 9 == 0 else None
        items = [products[n % len(products)], products[(n * 3 + 1) % len(products)]]
        order = Order.objects.create(
            restaurant=r, customer=customer, table_number=str(n % 12 + 1), status="delivered",
            payment_status="paid", paid_at=when, total_amount=sum(p.price for p in items),
        )
        Order.objects.filter(pk=order.pk).update(created_at=when)
        for p in items:
            OrderItem.objects.create(order=order, product=p, quantity=1, unit_price=p.price, unit_cost=p.cost_price)
        if customer:
            customer.total_visits += 1
            customer.total_spent += order.total_amount
            customer.last_visit_at = max(customer.last_visit_at or when, when)
            customer.save()
    for m in range(0, 330, 30):
        Expense.objects.create(
            restaurant=r, description="Renda e energia (exemplo)", amount=18000,
            date=timezone.localdate() - timedelta(days=m),
        )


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
