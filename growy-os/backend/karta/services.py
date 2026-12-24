import secrets
from datetime import datetime, time, timedelta

from django.db import transaction
from django.utils import timezone
from ninja.errors import HttpError

from .models import Customer, Order, OrderItem, Product


def day_start():
    today = timezone.localdate()
    tz = timezone.get_current_timezone()
    return timezone.make_aware(datetime.combine(today, time.min), tz)


def day_range(day):
    tz = timezone.get_current_timezone()
    start = timezone.make_aware(datetime.combine(day, time.min), tz)
    return start, start + timedelta(days=1)


def merge_branding(restaurant):
    base = {
        "primary_color": "#b89a62",
        "background_color": "#f3f1eb",
        "text_color": "#101b30",
    }
    base.update(restaurant.branding or {})
    return base


PAIR_RULES = [
    (("pizza", "pizzas"), ["bebida", "bebidas", "sumo", "refrigerante"]),
    (("hambur", "hambúrguer", "burger"), ["bebida", "bebidas", "refrigerante", "batata"]),
    (("doce", "sobremesa", "bolo", "brownie"), ["café", "cafe", "cappuccino", "espresso"]),
]


def suggest_pair(product, all_products):
    hay = f"{(product.name or '').lower()} {(product.category.name or '').lower()}"
    for triggers, targets in PAIR_RULES:
        if any(t in hay for t in triggers):
            for p in all_products:
                if p.id == product.id:
                    continue
                ph = f"{(p.name or '').lower()} {(p.category.name or '').lower()}"
                if any(t in ph for t in targets):
                    return p
    return None


@transaction.atomic
def place_order(restaurant, payload):
    if not restaurant.is_active and not restaurant.is_demo:
        raise HttpError(403, "Restaurante inativo.")

    if not payload.items:
        raise HttpError(400, "Pedido vazio.")

    customer = None
    if payload.whatsapp:
        wa = "".join(ch for ch in payload.whatsapp if ch.isdigit() or ch == "+")
        if wa:
            customer, _ = Customer.objects.get_or_create(
                restaurant=restaurant,
                whatsapp=wa,
                defaults={"name": payload.customer_name or "Cliente", "consent_at": timezone.now() if payload.consent else None},
            )
            if payload.customer_name:
                customer.name = payload.customer_name
            if payload.consent and not customer.consent_at:
                customer.consent_at = timezone.now()
            if not customer.card_token:
                customer.card_token = secrets.token_urlsafe(16)
            customer.last_visit_at = timezone.now()
            customer.save()

    order = Order.objects.create(
        restaurant=restaurant,
        customer=customer,
        table_number=str(payload.table_number).strip(),
        status="received",
    )

    total = 0
    for item in payload.items:
        if item.quantity <= 0 or item.quantity > 50:
            raise HttpError(400, "Quantidade inválida.")
        product = Product.objects.filter(id=item.product_id, restaurant=restaurant, is_active=True).first()
        if not product:
            raise HttpError(400, "Produto indisponível.")
        total += product.price * item.quantity
        OrderItem.objects.create(
            order=order,
            product=product,
            quantity=item.quantity,
            unit_price=product.price,
            unit_cost=product.cost_price,
            notes=(item.notes or "")[:200] or None,
        )

    order.total_amount = total
    order.save()
    return order


@transaction.atomic
def mark_paid(order_id: int):
    order = Order.objects.select_for_update().filter(id=order_id).first()
    if not order:
        raise HttpError(404, "Pedido não encontrado.")
    if order.payment_status == "paid":
        return order
    order.payment_status = "paid"
    order.paid_at = timezone.now()
    if order.status in ("received", "preparing"):
        order.status = "delivered"
    order.save()
    if order.customer:
        c = order.customer
        c.total_visits += 1
        c.total_spent += order.total_amount
        if not c.card_token:
            c.card_token = secrets.token_urlsafe(16)
        c.last_visit_at = timezone.now()
        c.save()
    return order


@transaction.atomic
def refund(order_id: int):
    order = Order.objects.select_for_update().filter(id=order_id).first()
    if not order:
        raise HttpError(404, "Pedido não encontrado.")
    was_paid = order.payment_status == "paid"
    order.payment_status = "refunded"
    order.status = "cancelled"
    order.save()
    if was_paid and order.customer:
        c = order.customer
        c.total_visits = max(0, c.total_visits - 1)
        c.total_spent = max(0, c.total_spent - order.total_amount)
        c.save()
    return order
