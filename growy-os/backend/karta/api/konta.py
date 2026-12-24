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
    orders_count = paid.count()
    ticket = round(revenue / orders_count, 2) if orders_count else 0
    cmv_pct = round(cmv / revenue * 100, 1) if revenue > 0 else 0
    prime_cost = round((cmv + expenses) / revenue * 100, 1) if revenue > 0 else 0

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
        series.append(
            {
                "month": MONTHS[m - 1],
                "revenue": round(m_rev, 2),
                "profit": round(m_rev - m_cmv - m_exp, 2),
            }
        )

    if revenue == 0:
        intelligence = "Sem vendas pagas ainda. Marca pedidos como pagos no KDS para o Konta calcular lucro e margem."
        actions = ["Marca o primeiro pedido como pago no KDS", "Define o CMV dos 5 pratos mais vendidos no Admin"]
    elif margin <= 0:
        intelligence = "Estás a perder dinheiro: CMV e despesas superam o faturamento."
        actions = ["Revê preços e porções dos pratos com CMV alto", "Corta desperdício e despesas fixas"]
    elif margin < 15:
        intelligence = "Margem muito apertada. O volume está a esconder a falta de lucro."
        actions = ["Atualiza custos (CMV) no Admin", "Ajusta preço ou porção dos pratos mais vendidos"]
    elif margin < 30:
        intelligence = "Margem razoável, mas vulnerável."
        actions = ["Usa o Karta para sugerir complementos de margem alta", "Ativa a recorrência no Volta (4 visitas)"]
    else:
        intelligence = "Margem saudável. Protege o CMV e mantém foco em ticket médio e recorrência."
        actions = ["Mantém controlo de CMV semanal", "Usa o Volta para trazer clientes ocasionais de volta"]

    return {
        "revenue": revenue,
        "daily_revenue": daily,
        "monthly_revenue": monthly,
        "cmv": cmv,
        "cmv_pct": cmv_pct,
        "expenses": expenses,
        "prime_cost": prime_cost,
        "orders_count": orders_count,
        "ticket_medium": ticket,
        "profit": result,
        "margin": margin,
        "monthly_series": series,
        "intelligence": intelligence,
        "actions": actions,
    }
