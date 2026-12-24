"""Regras de negócio: dinheiro e visitas."""

from datetime import datetime, time, timedelta

from django.db import transaction
from django.db.models import F
from django.utils import timezone
from ninja.errors import HttpError

from .models import Customer, Order, OrderItem, Product

PAIR_RULES = [
    (("pizza",), ("bebida", "sumo", "suco", "refrigerante")),
    (("hambur", "hambúrguer", "burger"), ("bebida", "gasosa", "refrigerante")),
    (("doce", "sobremesa", "cinnabon", "bolo", "brownie"), ("café", "cafe", "cappuccino", "espresso")),
]

DEFAULT_BRANDING = {
    "primary_color": "#b89a62",
    "background_color": "#f3f1eb",
    "text_color": "#101b30",
}


def merge_branding(restaurant):
    return {**DEFAULT_BRANDING, **(restaurant.branding or {})}


def suggest_pair(product, products):
    def text(p):
        return f"{p.name} {p.category.name}".lower()

    for triggers, targets in PAIR_RULES:
        if any(t in text(product) for t in triggers):
            for other in products:
                if other.id != product.id and any(t in text(other) for t in targets):
                    return other
    return None


def day_start(day=None):
    """Início do dia em Luanda (evita depender das tabelas de fuso do MySQL)."""
    day = day or timezone.localdate()
    return timezone.make_aware(datetime.combine(day, time.min))


def day_range(day):
    start = day_start(day)
    return start, start + timedelta(days=1)


@transaction.atomic
def place_order(restaurant, data):
    customer, is_new = None, False
    if data.whatsapp and data.consent:  # sem autorização não guardamos o número
        number = data.whatsapp.replace(" ", "")
        customer, is_new = Customer.objects.get_or_create(
            restaurant=restaurant,
            whatsapp=number,
            defaults={"name": data.customer_name or "Cliente", "consent_at": timezone.now()},
        )
        # o nome já guardado não pode ser trocado por quem só sabe o número

    order = Order.objects.create(
        restaurant=restaurant, customer=customer, table_number=data.table_number
    )
    total = 0
    for item in data.items:
        product = Product.objects.filter(
            id=item.product_id, restaurant=restaurant, is_active=True
        ).first()
        if product is None:
            raise HttpError(400, "Produto indisponível.")
        # o preço vem sempre da base de dados, nunca do cliente
        total += product.price * item.quantity
        OrderItem.objects.create(
            order=order,
            product=product,
            quantity=item.quantity,
            unit_price=product.price,
            unit_cost=product.cost_price,
            notes=item.notes,
        )
    order.total_amount = total
    order.save(update_fields=["total_amount"])
    order.new_customer = customer if is_new else None
    return order


@transaction.atomic
def mark_paid(order_id):
    order = Order.objects.select_for_update().get(pk=order_id)
    if order.payment_status != "pending" or order.status == "cancelled":
        return order  # pagar duas vezes, ou pagar um reembolsado, não conta
    order.payment_status = "paid"
    order.paid_at = timezone.now()
    if order.status in ("received", "preparing"):
        order.status = "delivered"
    order.save()
    if order.customer_id:
        Customer.objects.filter(pk=order.customer_id).update(
            total_visits=F("total_visits") + 1,
            total_spent=F("total_spent") + order.total_amount,
            last_visit_at=timezone.now(),
        )
    return order


@transaction.atomic
def refund(order_id):
    order = Order.objects.select_for_update().get(pk=order_id)
    if order.payment_status != "paid":
        raise HttpError(409, "Só pedidos pagos podem ser reembolsados.")
    if order.customer_id:
        c = Customer.objects.select_for_update().get(pk=order.customer_id)
        c.total_visits = max(0, c.total_visits - 1)
        c.total_spent = max(0, c.total_spent - order.total_amount)
        c.save()
    order.payment_status = "refunded"
    order.status = "cancelled"
    order.save()
    return order
