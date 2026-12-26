"""Volta: visitas e prémios calculados no servidor, a partir de pedidos pagos."""

import uuid

from django.db import transaction
from django.db.models import Q
from django.utils import timezone
from ninja.errors import HttpError

from .models import Order, Redemption
from .services import day_range


def _code(kind: str, period: str) -> str:
    return f"{kind}:{period}"


def ensure_token(customer):
    if not customer.card_token:
        customer.card_token = str(uuid.uuid4())
        customer.save(update_fields=["card_token"])
    return str(customer.card_token)


def _month_start():
    today = timezone.localdate()
    start, _ = day_range(today.replace(day=1))
    return start


def _paid_q(start, end=None):
    new = Q(paid_at__gte=start)
    old = Q(paid_at__isnull=True, created_at__gte=start)
    if end:
        new &= Q(paid_at__lt=end)
        old &= Q(created_at__lt=end)
    return Q(payment_status="paid") & (new | old)


def visit_days(restaurant, customers):
    """{cliente_id: set(dias)} no mês corrente. Dois pedidos no mesmo dia = 1 visita."""
    start = _month_start()
    days = {c.id: set() for c in customers}
    for o in Order.objects.filter(_paid_q(start), restaurant=restaurant, customer_id__in=days):
        days[o.customer_id].add(timezone.localtime(o.paid_at or o.created_at).date())
    return days


def status(customer, days, redeemed_codes):
    goal = customer.restaurant.loyalty_goal
    month = timezone.localdate().strftime("%Y-%m")
    visits = len(days)
    monthly_code = _code("monthly", month)
    welcome_code = _code("welcome", "once")
    claimed = monthly_code in redeemed_codes
    came_before = customer.total_visits > 1 or (
        customer.total_visits == 1 and timezone.localdate() not in days
    )
    return {
        "visits": visits,
        "goal": goal,
        "unlocked": visits >= goal and not claimed,
        "claimed": claimed,
        "welcome": came_before and welcome_code not in redeemed_codes,
    }


def status_of(customer):
    days = visit_days(customer.restaurant, [customer])[customer.id]
    codes = set(customer.redemptions.values_list("reward", flat=True))
    return status(customer, days, codes)


@transaction.atomic
def redeem(customer, kind: str, user=None):
    if kind not in ("welcome", "monthly"):
        raise HttpError(400, "Tipo de prémio inválido.")
    current = status_of(customer)
    if kind == "welcome":
        if not current["welcome"]:
            raise HttpError(409, "Prémio ainda não disponível ou já entregue.")
        period = "once"
    else:
        if not current["unlocked"]:
            raise HttpError(409, "Prémio ainda não disponível ou já entregue.")
        period = timezone.localdate().strftime("%Y-%m")

    code = _code(kind, period)
    if Redemption.objects.filter(customer=customer, reward=code).exists():
        raise HttpError(409, "Já foi entregue.")
    return Redemption.objects.create(
        restaurant=customer.restaurant,
        customer=customer,
        reward=code,
        redeemed_at=timezone.now(),
    )
