import os
import re
import uuid
from collections import defaultdict
import calendar
from datetime import date, timedelta

from django.conf import settings
from django.db.models import DecimalField, F, Sum
from django.shortcuts import get_object_or_404
from django.utils import timezone
from ninja import File, Router, Schema
from ninja.errors import HttpError
from ninja.files import UploadedFile
from ninja.security import django_auth
from PIL import Image, ImageOps

from .. import konta, reports
from ..access import item, panel
from ..models import Category, ControlAudit, Expense, Membership, Order, OrderItem, Product
from ..schemas import BrandingIn, CategoryIn, DashboardStatsOut, ProductIn, ProductPatch
from ..security import MANAGE
from ..services import day_range, day_start, merge_branding

router = Router(auth=django_auth)

MAX_IMAGE = 4 * 1024 * 1024
MAX_PIXELS = 24_000_000
HEX = re.compile(r"^#[0-9a-fA-F]{6}$")
FORMATS = {"JPEG": ".jpg", "PNG": ".png", "WEBP": ".webp"}


def sees_money(request, restaurant):
    """Custo, margem e lucro são do dono (e da equipa Growy). O gerente opera, não vê o que sobra."""
    user = request.auth
    if user.is_staff or restaurant.is_demo:
        return True
    return Membership.objects.filter(user=user, restaurant=restaurant, role="owner").exists()


def note(request, restaurant_id, action, text, amount=None):
    """Fica escrito quem mexeu: o dono vê isto no Konta."""
    ControlAudit.objects.create(actor=request.auth, action=action, restaurant_id=restaurant_id, amount=amount, notes=text)


def owner_panel(request, slug, write=False):
    restaurant = panel(request, slug, MANAGE, write=write)
    if not sees_money(request, restaurant):
        raise HttpError(403, "O Konta é só do dono.")
    return restaurant


def month_of(text):
    try:
        return date.fromisoformat(f"{text}-01") if text else None
    except ValueError:
        raise HttpError(400, "Mês inválido.")


class ExpenseIn(Schema):
    description: str
    amount: float
    date: date


@router.get("/{slug}/konta")
def konta_overview(request, slug: str, month: str = ""):
    return konta.overview(owner_panel(request, slug), month_of(month))


@router.post("/{slug}/expenses")
def add_expense(request, slug: str, payload: ExpenseIn):
    restaurant = owner_panel(request, slug, write=True)
    description = payload.description.strip()[:255]
    if not description:
        raise HttpError(400, "Escreve o que foi.")
    if not 0 < payload.amount < 10_000_000_000:
        raise HttpError(400, "Valor inválido.")
    if payload.date > timezone.localdate() + timedelta(days=31):
        raise HttpError(400, "Data demasiado à frente.")
    expense = Expense.objects.create(restaurant=restaurant, description=description, amount=round(payload.amount, 2), date=payload.date)
    return {"success": True, "id": expense.pk}


@router.post("/{slug}/expenses/repeat")
def repeat_expenses(request, slug: str, month: str):
    """Renda e salários repetem-se: copia as do mês anterior, uma única vez."""
    restaurant = owner_panel(request, slug, write=True)
    target = month_of(month)
    if not target or not 2020 <= target.year or target > timezone.localdate():
        raise HttpError(400, "Mês inválido.")
    mine = Expense.objects.filter(restaurant=restaurant)
    if mine.filter(date__gte=target, date__lt=konta.add_months(target, 1)).exists():
        raise HttpError(409, "Este mês já tem despesas.")
    last = calendar.monthrange(target.year, target.month)[1]
    copies = [
        Expense(restaurant=restaurant, description=e.description, amount=e.amount, category=e.category, date=target.replace(day=min(e.date.day, last)))
        for e in mine.filter(date__gte=konta.add_months(target, -1), date__lt=target)
    ]
    Expense.objects.bulk_create(copies)
    return {"success": True, "copied": len(copies)}


@router.delete("/expenses/{expense_id}")
def delete_expense(request, expense_id: int):
    expense = item(request, Expense, expense_id, MANAGE, write=True)
    if not sees_money(request, expense.restaurant):
        raise HttpError(403, "O Konta é só do dono.")
    note(request, expense.restaurant_id, "local_expense", f"{expense.description} ({expense.date:%d/%m})", expense.amount)
    expense.delete()
    return {"success": True}


def check_image_url(url):
    if url and not (url.startswith(f"{settings.MEDIA_URL}products/") or url.startswith("https://")):
        raise HttpError(400, "Endereço de imagem inválido.")


def check_product(data):
    if "name" in data and data["name"] is not None:
        data["name"] = data["name"].strip()
        if not data["name"]:
            raise HttpError(400, "O prato precisa de um nome.")
    if data.get("price") is not None and data["price"] <= 0:
        raise HttpError(400, "O preço tem de ser superior a zero.")
    if data.get("cost_price") is not None and data["cost_price"] < 0:
        raise HttpError(400, "O custo não pode ser negativo.")


@router.get("/{slug}/restaurant")
def get_restaurant(request, slug: str):
    r = panel(request, slug, MANAGE)
    return {"name": r.name, "slug": r.slug, "branding": merge_branding(r), "money": sees_money(request, r)}


@router.get("/{slug}/setup")
def setup_progress(request, slug: str):
    r = panel(request, slug, MANAGE)
    return {
        "name": r.name,
        "logo": bool((r.branding or {}).get("logo_url")),
        "dishes": Product.objects.filter(restaurant=r, is_active=True, category__is_active=True).count(),
        "demo": r.is_demo,
        "city": r.city,
    }


class CityIn(Schema):
    city: str


@router.patch("/{slug}/profile")
def update_profile(request, slug: str, payload: CityIn):
    r = panel(request, slug, MANAGE, write=True)
    r.city = payload.city.strip()[:80]
    r.save(update_fields=["city"])
    return {"success": True}


@router.get("/{slug}/dashboard", response=DashboardStatsOut)
def dashboard(request, slug: str):
    restaurant = panel(request, slug, MANAGE)
    orders_today = (
        Order.objects.filter(restaurant=restaurant, created_at__gte=day_start())
        .exclude(status="cancelled")
        .exclude(payment_status="refunded")
    )

    def total(qs):
        return float(qs.aggregate(t=Sum("total_amount"))["t"] or 0)

    top = (
        OrderItem.objects.filter(order__in=orders_today)
        .values("product__name")
        .annotate(count=Sum("quantity"))
        .order_by("-count")[:3]
    )

    chart = []
    today = timezone.localdate()
    for i in range(6, -1, -1):
        day = today - timedelta(days=i)
        start, end = day_range(day)
        paid = Order.objects.filter(
            restaurant=restaurant, payment_status="paid",
            created_at__gte=start, created_at__lt=end,
        )
        chart.append({"name": day.strftime("%d/%m"), "vendas": total(paid)})

    return {
        "total_orders_today": orders_today.count(),
        "revenue_today": total(orders_today.filter(payment_status="paid")),
        "top_products": [{"name": t["product__name"], "count": t["count"]} for t in top],
        "chart_data": chart,
    }


PERIODS = ("today", "month", "30d", "year", "all")


def period_ranges(period, today, first):
    """(início, fim do eixo, início anterior, fim anterior). Datas inclusivas."""
    if period == "today":
        return today, today, today - timedelta(days=1), today - timedelta(days=1)
    if period == "month":
        start = today.replace(day=1)
        end = (start + timedelta(days=32)).replace(day=1) - timedelta(days=1)
        last = start - timedelta(days=1)
        previous = last.replace(day=1)
        return start, end, previous, min(previous + timedelta(days=today.day - 1), last)
    if period == "30d":
        start = today - timedelta(days=29)
        return start, today, start - timedelta(days=30), start - timedelta(days=1)
    if period == "year":
        start = today.replace(month=1, day=1)
        day = 28 if (today.month, today.day) == (2, 29) else today.day
        return start, today.replace(month=12, day=31), start.replace(year=start.year - 1), today.replace(year=today.year - 1, day=day)
    return first, today, None, None


def buckets(start, end, monthly):
    day = start.replace(day=1) if monthly else start
    while day <= end:
        yield day
        day = (day + timedelta(days=32)).replace(day=1) if monthly else day + timedelta(days=1)


@router.get("/{slug}/metrics")
def metrics(request, slug: str, period: str = "month"):
    restaurant = panel(request, slug, MANAGE)
    if period not in PERIODS:
        raise HttpError(400, "Período inválido.")

    orders = Order.objects.filter(restaurant=restaurant)
    today = timezone.localdate()
    oldest = orders.order_by("created_at").values_list("created_at", flat=True).first()
    first = timezone.localdate(oldest) if oldest else today
    start, end, previous_start, previous_end = period_ranges(period, today, first)

    # "Hoje" mostra 14 dias, para o dia ter contexto
    chart_start = today - timedelta(days=13) if period == "today" else start
    monthly = (end - chart_start).days > 92
    since = min(d for d in (chart_start, previous_start, start) if d)

    rows = [
        (timezone.localtime(created), float(amount), state, payment)
        for created, amount, state, payment in orders.filter(created_at__gte=day_range(since)[0]).values_list(
            "created_at", "total_amount", "status", "payment_status"
        )
    ]

    def valid(row):
        return row[2] != "cancelled" and row[3] != "refunded"

    def between(a, b):
        return [r for r in rows if a <= r[0].date() <= b]

    def summary(chosen):
        good = [r for r in chosen if valid(r)]
        paid = [r[1] for r in good if r[3] == "paid"]
        unpaid = [r[1] for r in good if r[3] == "pending"]
        return {
            "sales": sum(paid),
            "orders": len(good),
            "ticket": sum(paid) / len(paid) if paid else 0,
            "unpaid": sum(unpaid),
            "cancelled": sum(1 for r in chosen if r[2] == "cancelled"),
        }

    current = between(start, today)
    now = summary(current)
    earlier_rows = between(previous_start, previous_end) if previous_start else []
    if period == "today":
        # ontem até à mesma hora: um dia a meio não se compara com um dia inteiro
        hour = timezone.localtime().time()
        earlier_rows = [r for r in earlier_rows if r[0].time() <= hour]
    then = summary(earlier_rows) if previous_start else None

    def card(key):
        change = None
        if then and then[key]:
            change = round((now[key] - then[key]) / then[key] * 100, 1)
        return {"value": now[key], "change": change}

    def key(day):
        return day.replace(day=1) if monthly else day

    sold = defaultdict(lambda: [0.0, 0])
    for r in rows:
        day = r[0].date()
        if valid(r) and r[3] == "paid":
            sold[day][0] += r[1]
            sold[day][1] += 1

    grouped = defaultdict(lambda: [0.0, 0])
    for day, (value, count) in sold.items():
        if chart_start <= day <= today:
            grouped[key(day)][0] += value
            grouped[key(day)][1] += count

    # a mesma posição no período anterior, para comparar lado a lado
    axis, earlier = [], defaultdict(float)
    if previous_start and period != "today":
        last = previous_start.replace(month=12, day=31) if period == "year" else start - timedelta(days=1)
        axis = list(buckets(previous_start, last, monthly))
        for day, (value, _) in sold.items():
            if previous_start <= day <= last:
                earlier[key(day)] += value

    series = []
    for index, bucket in enumerate(buckets(chart_start, end, monthly)):
        previous = None
        if period == "today":
            previous = sold.get(bucket - timedelta(days=1), (0.0, 0))[0]
        elif index < len(axis):
            previous = earlier.get(axis[index], 0.0)
        value, count = grouped.get(bucket, (0.0, 0))
        series.append({"date": bucket.isoformat(), "value": value, "previous": previous, "count": count, "names": [], "future": bucket > today})

    hours = defaultdict(int)
    for r in current:
        if valid(r):
            hours[r[0].hour] += 1

    top = (
        OrderItem.objects.filter(order__restaurant=restaurant, order__created_at__gte=day_range(start)[0])
        .exclude(order__status="cancelled")
        .exclude(order__payment_status="refunded")
        .values("product_id", "product__name", "product__image_url")
        .annotate(qty=Sum("quantity"), total=Sum(F("quantity") * F("unit_price"), output_field=DecimalField()))
        .order_by("-qty")[:5]
    )

    # o que sobra depois do custo dos pratos: só o que já foi pago e tem custo preenchido
    items = OrderItem.objects.filter(
        order__restaurant=restaurant, order__created_at__gte=day_range(start)[0], order__payment_status="paid"
    ).exclude(order__status="cancelled")
    line = Sum(F("quantity") * F("unit_price"), output_field=DecimalField())
    everything = float(items.aggregate(v=line)["v"] or 0)
    costed = items.filter(unit_cost__gt=0).aggregate(
        revenue=line, cost=Sum(F("quantity") * F("unit_cost"), output_field=DecimalField())
    )
    base = float(costed["revenue"] or 0)

    margin = {"value": base - float(costed["cost"] or 0), "base": base, "complete": base >= everything}

    return {
        **({"margin": margin} if sees_money(request, restaurant) else {}),
        "period": period,
        "granularity": "month" if monthly else "day",
        **{k: card(k) for k in ("sales", "orders", "ticket", "unpaid", "cancelled")},
        "series": series,
        "hours": [{"hour": h, "orders": hours[h]} for h in range(min(hours), max(hours) + 1)] if hours else [],
        "top": [
            {"name": t["product__name"], "image_url": t["product__image_url"], "quantity": t["qty"], "total": float(t["total"] or 0)}
            for t in top
        ],
    }


@router.get("/{slug}/dishes")
def dish_report(request, slug: str, days: int = 30):
    restaurant = panel(request, slug, MANAGE)
    if not sees_money(request, restaurant):
        raise HttpError(403, "Só o dono vê a margem dos pratos.")
    if days not in (7, 30, 90):
        raise HttpError(400, "Período inválido.")
    return reports.dishes(restaurant, days)


@router.get("/{slug}/summary")
def owner_summary(request, slug: str, day: str = "today"):
    """O que o gerente manda ao dono: entradas e pendentes, sem custo nem margem."""
    restaurant = panel(request, slug, MANAGE)
    if day not in ("today", "yesterday"):
        raise HttpError(400, "Dia inválido.")
    when = timezone.localdate() - timedelta(days=1 if day == "yesterday" else 0)
    return reports.summary(restaurant, when, money=False)


@router.get("/{slug}/products")
def list_products(request, slug: str):
    restaurant = panel(request, slug, MANAGE)
    qs = Product.objects.filter(restaurant=restaurant, is_active=True).select_related("category")
    money = sees_money(request, restaurant)
    return [
        {
            "id": p.id, "name": p.name, "description": p.description,
            "price": float(p.price), **({"cost_price": float(p.cost_price)} if money else {}),
            "is_star": p.is_star, "image_url": p.image_url,
            "category_id": p.category_id, "category": p.category.name,
        }
        for p in qs
    ]


def category_of(restaurant, category_id):
    return get_object_or_404(Category, id=category_id, restaurant=restaurant, is_active=True)


@router.post("/{slug}/products")
def create_product(request, slug: str, payload: ProductIn):
    restaurant = panel(request, slug, MANAGE, write=True)
    check_image_url(payload.image_url)
    data = payload.model_dump()
    check_product(data)
    if not sees_money(request, restaurant):
        data.pop("cost_price", None)
    category = category_of(restaurant, data.pop("category_id"))
    product = Product.objects.create(restaurant=restaurant, category=category, **data)
    return {"success": True, "id": product.id}


@router.patch("/products/{product_id}")
def update_product(request, product_id: int, payload: ProductPatch):
    product = item(request, Product, product_id, MANAGE, write=True)
    data = payload.model_dump(exclude_unset=True)
    check_image_url(data.get("image_url"))
    check_product(data)
    if not sees_money(request, product.restaurant):
        data.pop("cost_price", None)
    if data.get("category_id"):
        product.category = category_of(product.restaurant, data["category_id"])
    data.pop("category_id", None)
    before = float(product.price)
    for key, value in data.items():
        if value is not None:
            setattr(product, key, value)
    product.save()
    if float(product.price) != before:
        note(request, product.restaurant_id, "local_price", f"{product.name}: {reports.kz(before)} → {reports.kz(float(product.price))}")
    return {"success": True}


@router.delete("/products/{product_id}")
def delete_product(request, product_id: int):
    product = item(request, Product, product_id, MANAGE, write=True)
    product.is_active = False
    product.save(update_fields=["is_active"])
    note(request, product.restaurant_id, "local_removed", product.name)
    return {"success": True}


@router.get("/{slug}/categories")
def list_categories(request, slug: str):
    restaurant = panel(request, slug, MANAGE)
    return [
        {"id": c.id, "name": c.name, "sort_order": c.sort_order}
        for c in restaurant.categories.filter(is_active=True)
    ]


@router.post("/{slug}/categories")
def create_category(request, slug: str, payload: CategoryIn):
    restaurant = panel(request, slug, MANAGE, write=True)
    c = Category.objects.create(restaurant=restaurant, **payload.model_dump())
    return {"success": True, "id": c.id}


@router.patch("/categories/{cat_id}")
def update_category(request, cat_id: int, payload: CategoryIn):
    c = item(request, Category, cat_id, MANAGE, write=True)
    c.name, c.sort_order = payload.name, payload.sort_order
    c.save()
    return {"success": True}


@router.delete("/categories/{cat_id}")
def delete_category(request, cat_id: int):
    c = item(request, Category, cat_id, MANAGE, write=True)
    c.is_active = False
    c.save(update_fields=["is_active"])
    for name in c.products.filter(is_active=True).values_list("name", flat=True):
        note(request, c.restaurant_id, "local_removed", name)
    c.products.update(is_active=False)
    return {"success": True}


@router.patch("/{slug}/branding")
def update_branding(request, slug: str, payload: BrandingIn):
    restaurant = panel(request, slug, MANAGE, write=True)
    data = payload.model_dump(exclude_unset=True)
    for key, value in data.items():
        if key.endswith("_color") and value and not HEX.match(value):
            raise HttpError(400, "Cor inválida.")
    logo = data.get("logo_url")
    if logo:
        check_image_url(logo)
    merged = {**merge_branding(restaurant), **{k: v for k, v in data.items() if v is not None}}
    restaurant.branding = merged
    restaurant.save(update_fields=["branding"])
    return {"success": True, "branding": restaurant.branding}


@router.post("/{slug}/upload-image")
def upload_image(request, slug: str, file: UploadedFile = File(...)):
    restaurant = panel(request, slug, MANAGE, write=True)
    if restaurant.is_demo:
        raise HttpError(403, "A demo não aceita ficheiros.")
    if file.size > MAX_IMAGE:
        raise HttpError(413, "Imagem acima de 4 MB.")
    # a imagem é desenhada de novo: saem os metadados (GPS) e qualquer conteúdo escondido
    try:
        source = Image.open(file)
        kind = source.format
        ext = FORMATS[kind]
        if source.width * source.height > MAX_PIXELS:
            raise ValueError
        image = ImageOps.exif_transpose(source)
        image.thumbnail((1600, 1600))
        if kind == "JPEG":
            image = image.convert("RGB")
        name = f"{restaurant.id}-{uuid.uuid4().hex}{ext}"
        path = os.path.join(settings.MEDIA_ROOT, "products", name)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        image.save(path, kind, quality=85)
    except Exception:
        raise HttpError(400, "Só JPG, PNG ou WebP.")
    return {"url": f"{settings.MEDIA_URL}products/{name}"}
