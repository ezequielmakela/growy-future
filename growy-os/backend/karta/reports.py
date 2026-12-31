"""
O que rende cada prato e o resumo do dia para o dono.
Dinheiro contado = pedidos pagos, não anulados nem devolvidos (igual às métricas).
"Sobra" é depois do custo dos pratos: rendas e salários não estão aqui.
"""

from datetime import timedelta

from django.utils import timezone

from .models import Order, OrderItem, Product
from .services import day_range

MIN_SALES = 20  # com menos vendas que isto não se tira conclusões
POPULAR = 0.7   # engenharia de menu: popular = pelo menos 70% da parte média


def kz(value):
    return f"{round(value):,}".replace(",", " ") + " Kz"


def dishes(restaurant, days=30):
    today = timezone.localdate()
    since = day_range(today - timedelta(days=days - 1))[0]
    sold = {}
    items = OrderItem.objects.filter(
        order__restaurant=restaurant, order__created_at__gte=since, order__payment_status="paid"
    ).exclude(order__status="cancelled")
    for product_id, qty, price, cost in items.values_list("product_id", "quantity", "unit_price", "unit_cost"):
        line = sold.setdefault(product_id, [0, 0.0, 0.0])
        line[0] += qty
        line[1] += qty * float(price)
        if cost > 0:
            line[2] += qty * float(price - cost)

    rows = []
    for p in Product.objects.filter(restaurant=restaurant, is_active=True):
        price, cost = float(p.price), float(p.cost_price)
        qty, revenue, earned = sold.get(p.pk, (0, 0.0, 0.0))
        rows.append(
            {
                "id": p.pk, "name": p.name, "price": price, "cost": cost,
                "margin": price - cost if cost > 0 else None,
                "cmv": round(cost / price * 100) if cost > 0 and price > 0 else None,
                "quantity": qty, "revenue": revenue, "earned": earned,
                "group": "no_cost" if cost <= 0 else "early",
            }
        )

    costed = [r for r in rows if r["group"] != "no_cost"]
    total = sum(r["quantity"] for r in costed)
    if total >= MIN_SALES:
        popular = total / len(costed) * POPULAR
        average = sum(r["margin"] * r["quantity"] for r in costed) / total
        for r in costed:
            sells, pays = r["quantity"] >= popular, r["margin"] >= average
            r["group"] = "star" if sells and pays else "thin" if sells else "hidden" if pays else "weak"

    rows.sort(key=lambda r: (-r["earned"], -r["quantity"], r["name"]))
    return {"days": days, "enough": total >= MIN_SALES, "sales": total, "needed": MIN_SALES, "dishes": rows}


def _phone(raw):
    digits = "".join(c for c in raw if c.isdigit())
    if digits.startswith("00"):
        digits = digits[2:]
    return f"244{digits}" if len(digits) == 9 and digits.startswith("9") else digits


def summary(restaurant, day, money=True):
    start, end = day_range(day)
    orders = (
        Order.objects.filter(restaurant=restaurant, created_at__gte=start, created_at__lt=end)
        .exclude(status="cancelled")
        .exclude(payment_status="refunded")
    )
    rows = list(orders.values_list("total_amount", "payment_status"))
    paid = [float(a) for a, state in rows if state == "paid"]
    unpaid = sum(float(a) for a, state in rows if state == "pending")

    earned = costed = 0.0
    top = {}
    items = OrderItem.objects.filter(order__in=orders.filter(payment_status="paid"))
    for name, qty, price, cost in items.values_list("product__name", "quantity", "unit_price", "unit_cost"):
        top[name] = top.get(name, 0) + qty
        if cost > 0:
            earned += qty * float(price - cost)
            costed += qty * float(price)

    lines = [f"*{restaurant.name}*, {day:%d/%m}"]
    if not rows:
        lines.append("Não houve pedidos registados no sistema.")
    else:
        lines.append(f"Entrou: {kz(sum(paid))} ({len(paid)} {'pedido pago' if len(paid) == 1 else 'pedidos pagos'})")
        if unpaid:
            lines.append(f"Falta cobrar: {kz(unpaid)}")
        if costed and money:
            partial = "" if costed >= sum(paid) else ", só nos pratos com custo"
            lines.append(f"Sobra depois do custo dos pratos{partial}: {kz(earned)}")
        if top:
            name, qty = max(top.items(), key=lambda t: t[1])
            lines.append(f"Mais vendido: {name} ({qty})")

    month = dishes(restaurant)["dishes"] if money else []
    missing = sum(1 for d in month if d["group"] == "no_cost")
    thin = next((d for d in month if d["group"] == "thin"), None)
    if unpaid:
        lines.append("A fazer: confirmar o que falta cobrar.")
    elif missing:
        lines.append(f"A fazer: preencher o custo de {missing} {'prato' if missing == 1 else 'pratos'}.")
    elif thin:
        lines.append(f"A fazer: rever o preço ou o custo de {thin['name']}.")

    return {"phone": _phone(restaurant.whatsapp), "text": "\n".join(lines)}
