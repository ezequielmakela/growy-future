import secrets
from datetime import datetime, time, timedelta

from django.db import transaction
from django.utils import timezone
from ninja.errors import HttpError

from .models import ControlAudit, Customer, Membership, Order, OrderItem, Payment, Product, Restaurant

GRACE_HOURS = 5
WARN_DAYS = 7
CONTRACT_DAYS = 90


def day_start():
    today = timezone.localdate()
    tz = timezone.get_current_timezone()
    return timezone.make_aware(datetime.combine(today, time.min), tz)


def day_range(day):
    tz = timezone.get_current_timezone()
    start = timezone.make_aware(datetime.combine(day, time.min), tz)
    return start, start + timedelta(days=1)


def merge_branding(restaurant):
    base = {"primary_color": "#1b1b1d", "background_color": "#f3f1eb", "text_color": "#1b1b1d"}
    base.update(restaurant.branding or {})
    return base


def contract_status(r: Restaurant) -> str:
    if r.is_demo:
        return "active"
    if r.access_status == "suspended":
        return "suspended"
    if r.access_status != "active":
        return "pending"
    if not r.contract_ends_at or not r.is_active:
        return "suspended"
    now = timezone.now()
    delta = r.contract_ends_at - now
    if delta.total_seconds() <= 0:
        if now <= r.contract_ends_at + timedelta(hours=GRACE_HOURS):
            return "grace"
        return "expired"
    if delta.days <= WARN_DAYS:
        return "expiring"
    return "active"


def contract_grace_until(r: Restaurant):
    return r.contract_ends_at + timedelta(hours=GRACE_HOURS) if r.contract_ends_at else None


@transaction.atomic
def record_payment(restaurant, *, amount, method, received_at=None, reference="", extends_days=CONTRACT_DAYS, actor=None, notes=""):
    received_at = received_at or timezone.now()
    if restaurant.contract_ends_at and restaurant.contract_ends_at > received_at:
        new_end = restaurant.contract_ends_at + timedelta(days=extends_days)
    else:
        new_end = received_at + timedelta(days=extends_days)

    p = Payment.objects.create(
        restaurant=restaurant,
        amount=amount,
        method=method,
        reference=reference,
        received_at=received_at,
        extends_days=extends_days,
        confirmed_by=actor if getattr(actor, "is_authenticated", False) else None,
        notes=notes,
    )
    restaurant.contract_started_at = restaurant.contract_started_at or received_at
    restaurant.contract_ends_at = new_end
    restaurant.access_status = "active"
    restaurant.is_active = True
    restaurant.save(update_fields=["contract_started_at", "contract_ends_at", "access_status", "is_active"])
    ControlAudit.objects.create(
        actor=actor if getattr(actor, "is_authenticated", False) else None,
        action="payment_created",
        restaurant=restaurant,
        amount=amount,
        notes=f"{method} · {reference}".strip(" ·"),
    )
    return p


@transaction.atomic
def activate_contract(restaurant, *, extends_days=CONTRACT_DAYS, actor=None):
    now = timezone.now()
    restaurant.contract_started_at = restaurant.contract_started_at or now
    new_end = now + timedelta(days=extends_days)
    # activar nunca encurta um contrato que ainda tem mais tempo
    restaurant.contract_ends_at = max(filter(None, [restaurant.contract_ends_at, new_end]))
    restaurant.access_status = "active"
    restaurant.is_active = True
    restaurant.save(update_fields=["contract_started_at", "contract_ends_at", "access_status", "is_active"])
    ControlAudit.objects.create(actor=actor, action="activated", restaurant=restaurant)
    return restaurant


PILOT_DAYS = 14


@transaction.atomic
def start_pilot(restaurant, *, actor=None):
    """14 dias sem pagar, uma só vez: só para quem nunca teve contrato nem pagou."""
    if restaurant.contract_ends_at or Payment.objects.filter(restaurant=restaurant).exists():
        raise HttpError(409, "Este restaurante já teve acesso. O piloto é só para começar.")
    now = timezone.now()
    restaurant.contract_started_at = now
    restaurant.contract_ends_at = now + timedelta(days=PILOT_DAYS)
    restaurant.access_status = "active"
    restaurant.is_active = True
    restaurant.save(update_fields=["contract_started_at", "contract_ends_at", "access_status", "is_active"])
    ControlAudit.objects.create(actor=actor, action="pilot_started", restaurant=restaurant)
    return restaurant


@transaction.atomic
def suspend_contract(restaurant, *, actor=None, notes=""):
    restaurant.access_status = "suspended"
    restaurant.save(update_fields=["access_status"])
    ControlAudit.objects.create(actor=actor, action="suspended", restaurant=restaurant, notes=notes)
    return restaurant


@transaction.atomic
def reactivate_contract(restaurant, *, actor=None):
    restaurant.access_status = "active"
    restaurant.save(update_fields=["access_status"])
    ControlAudit.objects.create(actor=actor, action="reactivated", restaurant=restaurant)
    return restaurant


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


REPEAT_SECONDS = 20


def recent_twin(restaurant, payload, customer):
    """Pedido igual, da mesma mesa e acabado de entrar: é um reenvio, não um pedido novo."""
    wanted = sorted((i.product_id, i.quantity, (i.notes or "")[:200]) for i in payload.items)
    recent = Order.objects.filter(
        restaurant=restaurant,
        customer=customer,
        table_number=str(payload.table_number).strip(),
        status="received",
        payment_status="pending",
        created_at__gte=timezone.now() - timedelta(seconds=REPEAT_SECONDS),
    ).prefetch_related("items")
    for order in recent:
        if sorted((i.product_id, i.quantity, i.notes or "") for i in order.items.all()) == wanted:
            return order
    return None


@transaction.atomic
def place_order(restaurant, payload):
    if contract_status(restaurant) not in ("active", "expiring", "grace"):
        raise HttpError(403, "Restaurante sem contrato ativo.")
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

    # dois envios ao mesmo tempo esperam um pelo outro
    Restaurant.objects.select_for_update().get(pk=restaurant.pk)
    twin = recent_twin(restaurant, payload, customer)
    if twin:
        return twin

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
    # pagar duas vezes, ou pagar um pedido anulado, não conta
    if order.payment_status != "pending" or order.status == "cancelled":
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
