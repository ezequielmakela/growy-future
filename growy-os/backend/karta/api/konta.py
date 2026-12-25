from datetime import date, timedelta

from django.db.models import F, Sum
from django.utils import timezone
from ninja import Router
from django.shortcuts import get_object_or_404
from ninja.errors import HttpError
from ninja.security import django_auth

from ..loyalty import paid_between
from ..models import Expense, Order, OrderItem
from ..schemas import ExpenseIn
from ..security import money_roles, require, restaurant_for
from ..services import day_start

router = Router(auth=django_auth)


def books(request, slug):
    restaurant = restaurant_for(request, slug)
    require(request, restaurant, money_roles(restaurant))
    return restaurant
MONTHS = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"]


def period(restaurant, first, after):
    """Contas de [first, after[. Quem calcula é o código, nunca um modelo de IA."""
    paid = Order.objects.filter(paid_between(day_start(first), day_start(after)), restaurant=restaurant)
    revenue = float(paid.aggregate(t=Sum("total_amount"))["t"] or 0)
    cmv = float(OrderItem.objects.filter(order__in=paid).aggregate(t=Sum(F("quantity") * F("unit_cost")))["t"] or 0)
    expenses = float(
        Expense.objects.filter(restaurant=restaurant, date__gte=first, date__lt=after)
        .aggregate(t=Sum("amount"))["t"] or 0
    )
    profit = revenue - cmv - expenses
    return {
        "revenue": revenue, "cmv": cmv, "expenses": expenses, "profit": profit,
        "margin": round(profit / revenue * 100, 1) if revenue > 0 else 0,
        "orders": paid.count(),
    }


def next_month(d):
    return date(d.year + d.month // 12, d.month % 12 + 1, 1)


def money(v):
    return f"{round(v):,}".replace(",", " ") + " Kz"


def reading(m, before):
    """O que está a acontecer e o que fazer. Regras fixas sobre números reais."""
    if not m["revenue"]:
        return ("Ainda não há vendas pagas este mês.",
                "Marca os pedidos como pagos na Cozinha para as contas aparecerem.")
    happening = f"Vendeste {money(m['revenue'])} este mês e ficaram {money(m['profit'])}."
    if before["revenue"]:
        happening += f" No mês passado inteiro vendeste {money(before['revenue'])}."
    if m["profit"] < 0:
        todo = ("O maior peso são as despesas: revê a maior delas."
                if m["expenses"] > m["cmv"] else "O maior peso é o custo dos pratos: revê preços e porções.")
    elif m["cmv"] / m["revenue"] > 0.4:
        todo = "O custo dos pratos está alto: revê preços ou porções nos mais vendidos."
    elif not m["expenses"]:
        todo = "Regista renda, salários e gás. Sem isso o lucro parece maior do que é."
    else:
        todo = "A margem está saudável. Dá destaque no menu aos pratos que dão mais lucro."
    return happening, todo


@router.get("/{slug}/summary")
def summary(request, slug: str, year: int = None):
    restaurant = books(request, slug)
    today = timezone.localdate()
    year = year or today.year
    if not 2000 <= year <= today.year:
        raise HttpError(400, "Ano inválido.")
    first = today.replace(day=1)
    month = period(restaurant, first, next_month(first))

    months = []
    for i in range(1, 13):
        start = date(year, i, 1)
        p = period(restaurant, start, next_month(start))
        months.append({"name": MONTHS[i - 1], **p})

    previous = (first - timedelta(days=1)).replace(day=1)
    # compara o mês até hoje com os mesmos dias do mês passado
    same_day = min(previous + timedelta(days=today.day), first)
    yesterday = today - timedelta(days=1)
    happening, todo = reading(month, period(restaurant, previous, first))

    stars = (
        OrderItem.objects.filter(
            order__in=Order.objects.filter(paid_between(day_start(first)), restaurant=restaurant)
        )
        .values("product__name")
        .annotate(count=Sum("quantity"), profit=Sum(F("quantity") * (F("unit_price") - F("unit_cost"))))
        .order_by("-profit")[:4]
    )
    expenses = Expense.objects.filter(restaurant=restaurant).order_by("-date", "-id")[:30]
    return {
        "restaurant": restaurant.name, "year": year,
        "today": period(restaurant, today, today + timedelta(days=1)),
        "yesterday": period(restaurant, yesterday, today),
        "previous": period(restaurant, previous, same_day),
        "month": month, "months": months, "happening": happening, "todo": todo,
        "top": [{"name": s["product__name"], "count": s["count"], "profit": float(s["profit"])} for s in stars],
        "expenses": [
            {"id": e.id, "description": e.description, "amount": float(e.amount), "date": e.date.isoformat()}
            for e in expenses
        ],
    }


@router.post("/{slug}/expenses")
def add_expense(request, slug: str, payload: ExpenseIn):
    restaurant = books(request, slug)
    return {"success": True, "id": Expense.objects.create(restaurant=restaurant, **payload.dict()).id}


@router.delete("/expenses/{expense_id}")
def delete_expense(request, expense_id: int):
    expense = get_object_or_404(Expense.objects.select_related("restaurant"), pk=expense_id)
    require(request, expense.restaurant, money_roles(expense.restaurant))
    expense.delete()
    return {"success": True}
