from django.db.models import F, Sum
from django.utils import timezone
from ninja import Router
from ninja.security import django_auth

from ..models import Expense, Order, OrderItem
from ..security import OWNER, restaurant_for
from ..services import day_range

router = Router(auth=django_auth)

MONTHS = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"]


def _sum(qs, field):
    return float(qs.aggregate(t=Sum(field))["t"] or 0)


@router.get("/{slug}/profit")
def profit(request, slug: str):
    restaurant = restaurant_for(request, slug, OWNER)
    paid = Order.objects.filter(restaurant=restaurant, payment_status="paid").exclude(status="cancelled")

    revenue = _sum(paid, "total_amount")
    cmv = float(
        OrderItem.objects.filter(order__in=paid)
        .aggregate(t=Sum(F("quantity") * F("unit_cost")))["t"]
        or 0
    )
    expenses = _sum(Expense.objects.filter(restaurant=restaurant), "amount")
    result = revenue - cmv - expenses
    margin = round(result / revenue * 100, 1) if revenue > 0 else 0

    today = timezone.localdate()
    start_today, end_today = day_range(today)
    daily = _sum(paid.filter(created_at__gte=start_today, created_at__lt=end_today), "total_amount")
    monthly = _sum(paid.filter(created_at__year=today.year, created_at__month=today.month), "total_amount")

    series = []
    for m in range(1, 13):
        m_orders = paid.filter(created_at__year=today.year, created_at__month=m)
        m_rev = _sum(m_orders, "total_amount")
        m_cmv = float(
            OrderItem.objects.filter(order__in=m_orders)
            .aggregate(t=Sum(F("quantity") * F("unit_cost")))["t"]
            or 0
        )
        m_exp = _sum(
            Expense.objects.filter(restaurant=restaurant, date__year=today.year, date__month=m),
            "amount",
        )
        series.append({"month": MONTHS[m - 1], "profit": round(m_rev - m_cmv - m_exp, 2)})

    if revenue == 0:
        intelligence = "Sem vendas pagas ainda. Marca pedidos como pagos no KDS e registra despesas para ver o lucro real."
    elif margin <= 0:
        intelligence = "Estás a perder dinheiro: CMV e despesas superam o faturamento. Prioridade: rever preços e cortar desperdício."
    elif margin < 15:
        intelligence = "Margem muito apertada. Revê o CMV dos pratos mais vendidos e reduz despesas fixas."
    elif margin < 30:
        intelligence = "Margem razoável, mas vulnerável. Aumenta ticket médio no Karta e recorrência no Volta."
    else:
        intelligence = "Margem saudável. Protege o CMV e mantém foco em ticket médio e recorrência."

    return {
        "revenue": revenue,
        "daily_revenue": daily,
        "monthly_revenue": monthly,
        "cmv": cmv,
        "expenses": expenses,
        "profit": result,
        "margin": margin,
        "monthly_series": series,
        "intelligence": intelligence,
    }
