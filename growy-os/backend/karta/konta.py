"""
Konta: o dinheiro do dono. Entrou, custo dos pratos, despesas e o que sobrou.
O texto vem de regras fixas sobre os números (sem IA).
"Entrou" = pedidos pagos, não anulados nem devolvidos (igual às métricas).
"""

from datetime import date, timedelta

from django.db import transaction
from django.utils import timezone

from .models import ControlAudit, Expense, Order, OrderItem, Restaurant
from .reports import kz
from .services import day_range

MONTHS = ("Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
          "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro")
HIGH_COST = 40   # % do preço que já é custo alto
UNCOSTED = 10    # % das vendas sem custo a partir da qual o lucro é provisório
CHANGES = ("order_cancelled", "order_refunded", "local_price", "local_removed", "local_expense")


def add_months(month, n):
    total = month.year * 12 + month.month - 1 + n
    return date(total // 12, total % 12 + 1, 1)


def window(year):
    """Janeiro a Dezembro do ano, mais Novembro e Dezembro anteriores para comparar."""
    return [add_months(date(year, 1, 1), n) for n in range(-2, 12)]


def first_year(restaurant):
    order = Order.objects.filter(restaurant=restaurant).order_by("created_at").values_list("created_at", flat=True).first()
    expense = Expense.objects.filter(restaurant=restaurant).order_by("date").values_list("date", flat=True).first()
    years = [timezone.localdate().year]
    if order:
        years.append(timezone.localtime(order).year)
    if expense:
        years.append(expense.year)
    return min(years)


def daily(restaurant, month):
    """O que entrou em cada dia do mês, até hoje."""
    last = min(add_months(month, 1) - timedelta(days=1), timezone.localdate())
    if last < month:
        return []
    days = {month + timedelta(days=n): 0.0 for n in range((last - month).days + 1)}
    paid = (
        Order.objects.filter(restaurant=restaurant, payment_status="paid", created_at__gte=day_range(month)[0], created_at__lt=day_range(last)[1])
        .exclude(status="cancelled")
    )
    for created, amount in paid.values_list("created_at", "total_amount"):
        day = timezone.localtime(created).date()
        if day in days:
            days[day] += float(amount)
    return [{"date": d.isoformat(), "revenue": v} for d, v in days.items()]


def totals(restaurant, year):
    months = window(year)
    since = day_range(months[0])[0]
    rows = {m: {"revenue": 0.0, "costed": 0.0, "cost": 0.0, "expenses": 0.0, "tax": 0.0, "unpaid": 0.0, "orders": 0} for m in months}

    def month_of(moment):
        return timezone.localtime(moment).date().replace(day=1)

    valid = (
        Order.objects.filter(restaurant=restaurant, created_at__gte=since)
        .exclude(status="cancelled").exclude(payment_status="refunded")
    )
    for created, amount, state in valid.values_list("created_at", "total_amount", "payment_status"):
        row = rows.get(month_of(created))
        if not row:
            continue
        if state == "paid":
            row["revenue"] += float(amount)
            row["orders"] += 1
        else:
            row["unpaid"] += float(amount)

    items = OrderItem.objects.filter(order__in=valid.filter(payment_status="paid"), unit_cost__gt=0)
    for created, qty, price, cost in items.values_list("order__created_at", "quantity", "unit_price", "unit_cost"):
        row = rows.get(month_of(created))
        if row:
            row["costed"] += qty * float(price)
            row["cost"] += qty * float(cost)

    spent = Expense.objects.filter(restaurant=restaurant, date__gte=months[0], date__lt=add_months(months[-1], 1))
    for day, amount, category in spent.values_list("date", "amount", "category"):
        row = rows.get(day.replace(day=1))
        if row:
            row["tax" if "imposto" in category else "expenses"] += float(amount)

    for row in rows.values():
        row["profit"] = row["revenue"] - row["cost"] - row["expenses"] - row["tax"]
        row["margin"] = round(row["profit"] / row["revenue"] * 100) if row["revenue"] else None
        row["uncosted"] = max(0, round((row["revenue"] - row["costed"]) / row["revenue"] * 100)) if row["revenue"] else 0
    return rows


def reading(month, rows, expenses):
    """O que está a acontecer e o que fazer, por ordem de importância (no máximo duas acções)."""
    row = rows[month]
    name = MONTHS[month.month - 1].lower()
    if not row["revenue"] and not row["expenses"]:
        return {"happening": [f"Ainda não há registos em {name}."], "todo": []}

    happening = []
    if row["profit"] < 0:
        happening.append(f"Saiu mais do que entrou: faltam {kz(-row['profit'])}.")
    elif not expenses or row["uncosted"] > UNCOSTED:
        happening.append(f"Entraram {kz(row['revenue'])}. Falta informação para saber o lucro.")
    elif row["revenue"]:
        happening.append(f"Em cada 100 Kz que entraram, sobraram {row['margin']} Kz.")

    # o mês a meio não se compara com um mês inteiro
    before, two = add_months(month, -1), add_months(month, -2)
    current = timezone.localdate().replace(day=1)
    a, b = (month, before) if month < current else (before, two)
    if a in rows and b in rows and rows[a]["revenue"] and rows[b]["revenue"]:
        change = round((rows[a]["revenue"] - rows[b]["revenue"]) / rows[b]["revenue"] * 100)
        if change:
            happening.append(
                f"Em {MONTHS[a.month - 1].lower()} entrou {abs(change)}% {'mais' if change > 0 else 'menos'} que em {MONTHS[b.month - 1].lower()}."
            )

    todo = []
    if row["uncosted"] > UNCOSTED:
        todo.append(f"Preenche o custo dos pratos. {row['uncosted']}% das vendas não têm custo, por isso o lucro parece maior do que é.")
    if not expenses:
        todo.append("Regista renda, salários e outras despesas do mês. Sem isso, o que sobra ainda não é lucro.")
    if row["profit"] < 0 and expenses:
        top = max(expenses, key=lambda e: e.amount)
        todo.append(f"Começa pela maior despesa: {top.description}, {kz(top.amount)}.")
    if row["costed"] and row["cost"] / row["costed"] * 100 > HIGH_COST:
        todo.append(f"Os pratos custam {round(row['cost'] / row['costed'] * 100)}% do preço. Revê porção, fornecedor ou preço nos de custo alto.")
    if row["unpaid"]:
        todo.append(f"Há {kz(row['unpaid'])} por cobrar. Confirma com o gerente.")
    if not todo:
        todo.append("Mantém. Escolhe um prato que deixa bem e pede à equipa para o sugerir.")
    return {"happening": happening, "todo": todo[:2]}


def repeat_fixed(restaurant):
    """As despesas fixas passam sozinhas para o mês novo, uma única vez por mês (apagar uma não a faz voltar)."""
    current = timezone.localdate().replace(day=1)
    mark = current.strftime("%Y-%m")
    if restaurant.is_demo:
        return
    with transaction.atomic():
        Restaurant.objects.select_for_update().get(pk=restaurant.pk)
        if ControlAudit.objects.filter(restaurant=restaurant, action="expenses_auto", notes=mark).exists():
            return
        # se o mês passado já foi repetido, vale o que lá ficou (apagar uma fixa pára-a); senão olha até 3 meses atrás
        previous = add_months(current, -1)
        kept = ControlAudit.objects.filter(restaurant=restaurant, action="expenses_auto", notes=previous.strftime("%Y-%m")).exists()
        past = Expense.objects.filter(
            restaurant=restaurant, category__contains="fixa", date__gte=previous if kept else add_months(current, -3), date__lt=current
        )
        latest = past.order_by("-date").values_list("date", flat=True).first()
        if not latest:
            return
        month = latest.replace(day=1)
        for e in past.filter(date__gte=month, date__lt=add_months(month, 1)):
            if not Expense.objects.filter(restaurant=restaurant, description=e.description, date__gte=current).exists():
                Expense.objects.create(restaurant=restaurant, description=e.description, amount=e.amount, date=current, category=e.category)
        ControlAudit.objects.create(restaurant=restaurant, action="expenses_auto", notes=mark)


def star_dish(restaurant, month):
    """O prato que mais lucro bruto deixou no mês."""
    items = OrderItem.objects.filter(
        order__restaurant=restaurant, order__payment_status="paid", unit_cost__gt=0,
        order__created_at__gte=day_range(month)[0], order__created_at__lt=day_range(add_months(month, 1))[0],
    ).exclude(order__status="cancelled")
    dishes = {}
    for name, qty, price, cost in items.values_list("product__name", "quantity", "unit_price", "unit_cost"):
        profit, sold = dishes.get(name, (0.0, 0))
        dishes[name] = (profit + qty * float(price - cost), sold + qty)
    if not dishes:
        return None
    name, (profit, sold) = max(dishes.items(), key=lambda d: d[1][0])
    return {"name": name, "profit": profit, "quantity": sold}


def changes(restaurant):
    """O que foi anulado, devolvido ou mudado nos últimos 30 dias, e por quem."""
    since = timezone.now() - timedelta(days=30)
    events = (
        ControlAudit.objects.filter(restaurant=restaurant, action__in=CHANGES, when__gte=since)
        .select_related("actor").order_by("-when", "-pk")[:100]
    )
    return [
        {
            "id": e.pk, "action": e.action, "who": e.actor.get_username() if e.actor else "",
            "amount": float(e.amount) if e.amount is not None else None,
            "notes": e.notes, "when": e.when.isoformat(),
        }
        for e in events
    ]


def overview(restaurant, month=None):
    repeat_fixed(restaurant)
    today = timezone.localdate()
    current = today.replace(day=1)
    oldest = first_year(restaurant)
    if not month or not oldest <= month.year <= today.year or month > current:
        month = current
    rows = totals(restaurant, month.year)
    expenses = list(Expense.objects.filter(restaurant=restaurant, date__gte=month, date__lt=add_months(month, 1)).order_by("-date", "-pk"))
    key = month.strftime("%Y-%m")
    return {
        "name": restaurant.name,
        "month": key,
        "current": month == current,
        "today": (daily(restaurant, current) or [{"revenue": 0.0}])[-1]["revenue"],
        "days": daily(restaurant, month),
        "years": list(range(oldest, today.year + 1)),
        "months": [
            {
                "month": m.strftime("%Y-%m"), "label": MONTHS[m.month - 1],
                "has_data": bool(r["revenue"] or r["expenses"]),
                **{k: r[k] for k in ("revenue", "cost", "expenses", "tax", "profit", "margin", "uncosted", "unpaid", "orders")},
            }
            for m, r in rows.items() if m.year == month.year
        ],
        "reading": reading(month, rows, [e for e in expenses if "imposto" not in e.category]),
        "expenses": [{"id": e.pk, "description": e.description, "amount": float(e.amount), "date": e.date.isoformat(), "fixed": "fixa" in e.category, "tax": "imposto" in e.category} for e in expenses],
        "star": star_dish(restaurant, month),
        "changes": changes(restaurant),
    }
