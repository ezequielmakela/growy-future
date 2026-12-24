"""Volta: visitas e prémios. Tudo calculado no servidor, a partir de pedidos pagos."""

import uuid

from django.db import IntegrityError, transaction
from django.db.models import Q
from django.utils import timezone
from ninja.errors import HttpError

from .models import Order, Redemption
from .services import day_start

WELCOME = "Um café por nossa conta"


def ensure_token(customer):
    if not customer.card_token:
        customer.card_token = uuid.uuid4()
        customer.save(update_fields=["card_token"])
    return str(customer.card_token)


def paid_between(start, end=None):
    """Pedidos pagos num intervalo (os antigos sem paid_at contam pela criação)."""
    new = Q(paid_at__gte=start)
    old = Q(paid_at__isnull=True, created_at__gte=start)
    if end:
        new &= Q(paid_at__lt=end)
        old &= Q(created_at__lt=end)
    return Q(payment_status="paid") & (new | old)


def visit_days(restaurant, customers):
    """{cliente: dias distintos com pedido pago este mês}. Dois pedidos no mesmo dia = 1 visita."""
    month = day_start(timezone.localdate().replace(day=1))
    days = {c.id: set() for c in customers}
    for o in Order.objects.filter(paid_between(month), restaurant=restaurant, customer_id__in=days):
        days[o.customer_id].add(timezone.localtime(o.paid_at or o.created_at).date())
    return days


def status(customer, days, redeemed):
    """redeemed: {(kind, period)} já entregues a este cliente."""
    goal = customer.restaurant.loyalty_goal
    month = timezone.localdate().strftime("%Y-%m")
    visits = len(days)
    claimed = ("monthly", month) in redeemed
    # o café de boas-vindas vale a partir do dia seguinte à primeira visita paga
    came_before = customer.total_visits > 1 or (customer.total_visits == 1 and timezone.localdate() not in days)
    return {
        "visits": visits,
        "goal": goal,
        "unlocked": visits >= goal and not claimed,
        "claimed": claimed,
        "welcome": came_before and ("welcome", "once") not in redeemed,
    }


def status_of(customer):
    days = visit_days(customer.restaurant, [customer])[customer.id]
    redeemed = set(customer.redemptions.values_list("kind", "period"))
    return status(customer, days, redeemed)


@transaction.atomic
def redeem(customer, kind, user):
    current = status_of(customer)
    if not (current["welcome"] if kind == "welcome" else current["unlocked"]):
        raise HttpError(409, "Prémio ainda não disponível ou já entregue.")
    period = "once" if kind == "welcome" else timezone.localdate().strftime("%Y-%m")
    try:
        Redemption.objects.create(customer=customer, kind=kind, period=period, redeemed_by=user)
    except IntegrityError:
        raise HttpError(409, "Já foi entregue.")
