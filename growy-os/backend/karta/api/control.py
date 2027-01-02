"""Growy Control: a API interna da equipa Growy. Tudo aqui exige uma conta is_staff."""

import secrets
from collections import Counter, defaultdict
from datetime import date, datetime, timedelta
from decimal import Decimal
from pathlib import Path

from django.conf import settings
from django.contrib.auth import login, logout, update_session_auth_hash
from django.contrib.auth.password_validation import validate_password
from django.core.cache import cache
from django.core.exceptions import ValidationError
from django.core.paginator import Paginator
from django.db import transaction
from django.db.models import Count, Max, Q, Sum
from django.middleware.csrf import get_token
from django.utils import timezone
from ninja import File, Router, Schema
from ninja.errors import HttpError
from ninja.files import UploadedFile
from ninja.security import django_auth
from ninja.throttling import AnonRateThrottle
from PIL import Image, ImageOps, UnidentifiedImageError

from .. import reports as money, services
from ..models import ControlAudit, Expense, Membership, Order, Payment, Product, Restaurant
from ..schemas import LoginIn
from . import auth as accounts

router = Router(auth=django_auth)

PAYMENT_METHODS = frozenset(dict(Payment.METHOD_CHOICES))
PERIODS = frozenset({"today", "month", "30d", "year", "all"})
WITH_ACCESS = frozenset({"active", "expiring", "grace"})
STATUSES = ("active", "expiring", "grace", "expired", "suspended", "pending")
PAGE_SIZE = 25
MAX_AMOUNT = Decimal("100000000")
MAX_EXTENDS_DAYS = 366
MAX_PHOTO_BYTES = 3 * 1024 * 1024
MAX_PHOTO_PIXELS = 24_000_000
PASSWORD_ATTEMPTS = 5
DOUBLE_CLICK_SECONDS = 60


class PaymentIn(Schema):
    restaurant_slug: str
    amount: Decimal
    method: str
    reference: str = ""
    received_at: datetime | None = None
    extends_days: int = 90
    notes: str = ""


class ActivateIn(Schema):
    extends_days: int = 90


class NoteIn(Schema):
    text: str


class PasswordIn(Schema):
    current_password: str
    new_password: str


# ---------------------------------------------------------------- sessão do Control (cookie próprio)


@router.get("/auth/csrf", auth=None)
def control_csrf(request):
    return {"csrf": get_token(request)}


@router.post("/auth/login", auth=None, throttle=[AnonRateThrottle("10/m")])
def control_login(request, payload: LoginIn):
    user = accounts.check_credentials(request, payload)
    if not user.is_staff:
        raise HttpError(403, "Esta conta não tem acesso ao Growy Control.")
    login(request, user)
    return accounts.session_payload(request, user)


@router.get("/auth/me")
def control_me(request):
    _require_staff(request)
    return accounts.session_payload(request, request.auth)


@router.post("/auth/logout")
def control_logout(request):
    logout(request)
    return {"success": True}


# ---------------------------------------------------------------- utilitários


def _require_staff(request):
    user = request.auth
    if not (user and user.is_authenticated and user.is_staff):
        raise HttpError(403, "Só a equipa Growy entra aqui.")


def _real_restaurants():
    return Restaurant.objects.filter(is_demo=False)


def _real_payments():
    return Payment.objects.filter(restaurant__is_demo=False)


def _restaurant(slug: str, lock: bool = False):
    query = _real_restaurants()
    if lock:
        query = query.select_for_update()
    restaurant = query.filter(slug=slug).first()
    if restaurant is None:
        raise HttpError(404, "Restaurante não encontrado.")
    return restaurant


def _status(restaurant) -> str:
    status = services.contract_status(restaurant)
    return status if status in STATUSES else "pending"


def _extends_days(value: int) -> int:
    if not 1 <= value <= MAX_EXTENDS_DAYS:
        raise HttpError(400, f"A extensão tem de estar entre 1 e {MAX_EXTENDS_DAYS} dias.")
    return value


def _iso(value):
    return value.isoformat() if value else None


def _local_day(value) -> date:
    return timezone.localtime(value).date()


def _change(now, before):
    return round((float(now) - float(before)) / float(before) * 100, 1) if before else None


def _monthly_value(payment) -> float:
    """Quanto um pagamento vale por mês: 90 dias de contrato são 3 meses."""
    return float(payment["amount"]) / max(payment["extends_days"] / 30, 1)


def _latest_payments():
    """O último pagamento de cada restaurante, numa só consulta."""
    latest = {}
    for row in _real_payments().order_by("received_at", "pk").values("restaurant_id", "amount", "extends_days", "received_at"):
        latest[row["restaurant_id"]] = row
    return latest


def _payment_row(payment):
    return {
        "id": payment.pk,
        "restaurant_slug": payment.restaurant.slug,
        "restaurant_name": payment.restaurant.name,
        "amount": float(payment.amount),
        "method": payment.method,
        "reference": payment.reference,
        "received_at": _iso(payment.received_at),
        "extends_days": payment.extends_days,
        "notes": payment.notes,
        "by": payment.confirmed_by.get_username() if payment.confirmed_by else "",
    }


def _audit_row(event):
    return {
        "id": event.pk,
        "who": event.actor.get_username() if event.actor else "",
        "action": event.action,
        "restaurant_slug": event.restaurant.slug if event.restaurant else "",
        "restaurant_name": event.restaurant.name if event.restaurant else "",
        "amount": float(event.amount) if event.amount is not None else None,
        "when": _iso(event.when),
        "notes": event.notes or "",
    }


def _client_rows(restaurants):
    ids = [r.pk for r in restaurants]
    since = timezone.now() - timedelta(days=30)
    totals = {
        row["restaurant_id"]: row
        for row in Payment.objects.filter(restaurant_id__in=ids)
        .values("restaurant_id")
        .annotate(total=Sum("amount"), count=Count("id"))
        .order_by()
    }
    orders = {
        row["restaurant_id"]: row
        for row in Order.objects.filter(restaurant_id__in=ids)
        .values("restaurant_id")
        .annotate(recent=Count("id", filter=Q(created_at__gte=since)), last=Max("created_at"))
        .order_by()
    }
    latest = _latest_payments()
    # sinais de quem está a deixar de usar
    logins = dict(
        Membership.objects.filter(restaurant_id__in=ids, role=Membership.Role.OWNER)
        .values_list("restaurant_id").annotate(last=Max("user__last_login")).order_by()
    )
    uncosted = dict(
        Product.objects.filter(restaurant_id__in=ids, is_active=True, cost_price__lte=0)
        .values_list("restaurant_id").annotate(n=Count("id")).order_by()
    )
    spent = set(
        Expense.objects.filter(restaurant_id__in=ids, date__gte=timezone.localdate().replace(day=1)).values_list("restaurant_id", flat=True)
    )

    rows = []
    for r in restaurants:
        payment = latest.get(r.pk)
        total = totals.get(r.pk, {})
        use = orders.get(r.pk, {})
        rows.append(
            {
                "slug": r.slug,
                "name": r.name,
                "owner": r.owner_user.get_username() if r.owner_user else "",
                "whatsapp": r.whatsapp,
                "city": r.city,
                "created_at": _iso(r.created_at),
                "contract_status": _status(r),
                "contract_ends_at": _iso(r.contract_ends_at),
                "access_status": r.access_status,
                "last_payment_at": _iso(payment["received_at"]) if payment else None,
                "last_payment_amount": float(payment["amount"]) if payment else None,
                "total_paid": float(total.get("total") or 0),
                "payments_count": total.get("count", 0),
                "orders_30d": use.get("recent", 0),
                "last_order_at": _iso(use.get("last")),
                "owner_login_at": _iso(logins.get(r.pk)),
                "dishes_without_cost": uncosted.get(r.pk, 0),
                "expenses_this_month": r.pk in spent,
            }
        )
    return rows


# ---------------------------------------------------------------- períodos


def _ranges(period: str, today: date, first: date):
    """(início, fim do eixo, início anterior, fim anterior comparável). Datas inclusivas."""
    if period == "today":
        return today, today, today - timedelta(days=1), today - timedelta(days=1)
    if period == "month":
        start = today.replace(day=1)
        end = (start + timedelta(days=32)).replace(day=1) - timedelta(days=1)
        previous_end = start - timedelta(days=1)
        previous = previous_end.replace(day=1)
        same_day = min(previous + timedelta(days=today.day - 1), previous_end)
        return start, end, previous, same_day
    if period == "30d":
        start = today - timedelta(days=29)
        return start, today, start - timedelta(days=30), start - timedelta(days=1)
    if period == "year":
        start = today.replace(month=1, day=1)
        previous = start.replace(year=start.year - 1)
        day = 28 if (today.month, today.day) == (2, 29) else today.day
        return start, today.replace(month=12, day=31), previous, today.replace(year=today.year - 1, day=day)
    return first, today, None, None


def _next_month(day: date) -> date:
    return (day.replace(day=1) + timedelta(days=32)).replace(day=1)


def _buckets(start: date, end: date, monthly: bool):
    day = start.replace(day=1) if monthly else start
    while day <= end:
        yield day
        day = _next_month(day) if monthly else day + timedelta(days=1)


def _all_payments():
    """Pagamentos em data local, com a marca de "primeiro pagamento deste restaurante"."""
    seen = set()
    rows = []
    query = _real_payments().order_by("received_at", "pk").values(
        "restaurant_id", "restaurant__name", "amount", "received_at", "method"
    )
    for row in query:
        row["day"] = _local_day(row["received_at"])
        row["is_new"] = row["restaurant_id"] not in seen
        seen.add(row["restaurant_id"])
        rows.append(row)
    return rows


@router.get("/metrics")
def metrics(request, period: str = "month"):
    _require_staff(request)
    if period not in PERIODS:
        raise HttpError(400, "Período inválido.")

    today = timezone.localdate()
    payments = _all_payments()
    first = min((p["day"] for p in payments), default=today)
    start, end, previous_start, previous_end = _ranges(period, today, first)

    current = [p for p in payments if start <= p["day"] <= today]
    before = [p for p in payments if previous_start and previous_start <= p["day"] <= previous_end]

    def total(rows):
        return float(sum((p["amount"] for p in rows), Decimal("0")))

    def fresh(rows):
        return sum(1 for p in rows if p["is_new"])

    def card(now, then):
        return {"value": now, "change": _change(now, then) if previous_start else None}

    # "Hoje" mostra os últimos 14 dias, para o dia ter contexto
    chart_start = today - timedelta(days=13) if period == "today" else start
    monthly = (end - chart_start).days > 92

    def key(day):
        return day.replace(day=1) if monthly else day

    grouped = defaultdict(list)
    for p in payments:
        if chart_start <= p["day"] <= today:
            grouped[key(p["day"])].append(p)

    # a mesma posição no período anterior, para a comparação lado a lado
    earlier = defaultdict(float)
    previous_axis = []
    if previous_start and period != "today":
        last = previous_start.replace(month=12, day=31) if period == "year" else start - timedelta(days=1)
        previous_axis = list(_buckets(previous_start, last, monthly))
        for p in payments:
            if previous_start <= p["day"] <= last:
                earlier[key(p["day"])] += float(p["amount"])

    series = []
    for index, bucket in enumerate(_buckets(chart_start, end, monthly)):
        rows = grouped.get(bucket, [])
        previous = None
        if period == "today":
            day_before = bucket - timedelta(days=1)
            previous = total([p for p in payments if p["day"] == day_before])
        elif index < len(previous_axis):
            previous = earlier.get(previous_axis[index], 0.0)
        series.append(
            {
                "date": bucket.isoformat(),
                "value": total(rows),
                "previous": previous,
                "count": len(rows),
                "names": list(dict.fromkeys(p["restaurant__name"] for p in rows))[:3],
                "future": bucket > today,
            }
        )

    restaurants = list(_real_restaurants().only("id", "is_demo", "is_active", "access_status", "contract_ends_at"))
    latest = _latest_payments()
    states = {r.pk: _status(r) for r in restaurants}
    mrr = sum(_monthly_value(latest[r.pk]) for r in restaurants if states[r.pk] in WITH_ACCESS and r.pk in latest)
    had_contract = [r for r in restaurants if r.contract_ends_at]
    lost = sum(1 for r in had_contract if states[r.pk] in ("expired", "suspended"))

    return {
        "period": period,
        "granularity": "month" if monthly else "day",
        "revenue": card(total(current), total(before)),
        "payments": card(len(current), len(before)),
        "new": card(fresh(current), fresh(before)),
        "renewals": card(len(current) - fresh(current), len(before) - fresh(before)),
        "mrr": round(mrr),
        "churn": round(lost / len(had_contract) * 100) if had_contract else 0,
        "series": series,
    }


@router.get("/reports")
def reports(request):
    _require_staff(request)
    today = timezone.localdate()
    payments = _all_payments()

    start = today.replace(day=1)
    for _ in range(11):
        start = (start - timedelta(days=1)).replace(day=1)

    months = {
        m: {"date": m.isoformat(), "value": 0.0, "count": 0, "new": 0, "renewals": 0}
        for m in _buckets(start, today, True)
    }
    methods = defaultdict(lambda: {"value": 0.0, "count": 0})
    for p in payments:
        methods[p["method"]]["value"] += float(p["amount"])
        methods[p["method"]]["count"] += 1
        month = months.get(p["day"].replace(day=1))
        if month:
            month["value"] += float(p["amount"])
            month["count"] += 1
            month["new" if p["is_new"] else "renewals"] += 1

    restaurants = list(_real_restaurants().only("id", "is_demo", "is_active", "access_status", "contract_ends_at"))
    states = Counter(_status(r) for r in restaurants)
    total = sum(float(p["amount"]) for p in payments)

    return {
        "months": list(months.values()),
        "methods": sorted(
            ({"method": k, **v} for k, v in methods.items()), key=lambda row: row["value"], reverse=True
        ),
        "statuses": {s: states[s] for s in STATUSES},
        "funnel": {
            "registered": len(restaurants),
            "paid": len({p["restaurant_id"] for p in payments}),
            "access": sum(states[s] for s in WITH_ACCESS),
        },
        "total": total,
        "ticket": round(total / len(payments)) if payments else 0,
    }


@router.get("/overview")
def overview(request):
    _require_staff(request)
    now = timezone.localtime()
    real = _real_payments()
    month_start = services.day_start() - timedelta(days=now.day - 1)
    states = Counter(_status(r) for r in _real_restaurants())
    return {
        "arrecadado_total": float(real.aggregate(t=Sum("amount"))["t"] or 0),
        "arrecadado_mes": float(real.filter(received_at__gte=month_start).aggregate(t=Sum("amount"))["t"] or 0),
        "ativos": states["active"],
        "a_expirar": states["expiring"],
        "em_tolerancia": states["grace"],
        "expirados": states["expired"],
        "suspensos": states["suspended"],
        "pendentes": states["pending"],
    }


# ---------------------------------------------------------------- clientes


@router.get("/clients")
def clients(request):
    _require_staff(request)
    return _client_rows(list(_real_restaurants().select_related("owner_user").order_by("-created_at", "-pk")))


@router.get("/restaurants/{slug}")
def restaurant_detail(request, slug: str):
    _require_staff(request)
    restaurant = _restaurant(slug)
    payments = (
        Payment.objects.filter(restaurant=restaurant)
        .select_related("restaurant", "confirmed_by")
        .order_by("-received_at", "-pk")[:50]
    )
    history = (
        ControlAudit.objects.filter(restaurant=restaurant).exclude(action__startswith="order_").exclude(action__startswith="local_")
        .select_related("actor", "restaurant")
        .order_by("-when", "-pk")[:50]
    )
    team = Membership.objects.filter(restaurant=restaurant).select_related("user").order_by("pk")
    return {
        **_client_rows([restaurant])[0],
        "grace_until": _iso(services.contract_grace_until(restaurant)),
        "products": Product.objects.filter(restaurant=restaurant, is_active=True).count(),
        "payments": [_payment_row(p) for p in payments],
        "history": [_audit_row(e) for e in history],
        "team": [
            {"username": m.user.get_username(), "role": m.role, "last_login": _iso(m.user.last_login)}
            for m in team
        ],
    }


@router.get("/restaurants/{slug}/summary")
def day_summary(request, slug: str, day: str = "today"):
    _require_staff(request)
    if day not in ("today", "yesterday"):
        raise HttpError(400, "Dia inválido.")
    return money.summary(_restaurant(slug), timezone.localdate() - timedelta(days=day == "yesterday"))


@router.post("/restaurants/{slug}/notes")
def add_note(request, slug: str, payload: NoteIn):
    _require_staff(request)
    text = payload.text.strip()[:500]
    if not text:
        raise HttpError(400, "Escreve a nota.")
    ControlAudit.objects.create(actor=request.auth, action="note", restaurant=_restaurant(slug), notes=text)
    return {"success": True}


@router.post("/restaurants/{slug}/activate")
def activate(request, slug: str, payload: ActivateIn):
    _require_staff(request)
    days = _extends_days(payload.extends_days)
    with transaction.atomic():
        restaurant = _restaurant(slug, lock=True)
        if _status(restaurant) in ("active", "expiring", "suspended"):
            raise HttpError(409, "Este contrato não pode ser activado neste estado.")
        services.activate_contract(restaurant, extends_days=days, actor=request.auth)
    return {"success": True, "contract_ends_at": _iso(restaurant.contract_ends_at)}


@router.post("/restaurants/{slug}/pilot")
def pilot(request, slug: str):
    _require_staff(request)
    with transaction.atomic():
        restaurant = _restaurant(slug, lock=True)
        if restaurant.access_status == "suspended":
            raise HttpError(409, "Este restaurante está suspenso.")
        services.start_pilot(restaurant, actor=request.auth)
    return {"success": True, "contract_ends_at": _iso(restaurant.contract_ends_at)}


@router.post("/restaurants/{slug}/suspend")
def suspend(request, slug: str):
    _require_staff(request)
    with transaction.atomic():
        restaurant = _restaurant(slug, lock=True)
        if restaurant.access_status != "active":
            raise HttpError(409, "Este restaurante não tem acesso para suspender.")
        services.suspend_contract(restaurant, actor=request.auth)
    return {"success": True}


@router.post("/restaurants/{slug}/reactivate")
def reactivate(request, slug: str):
    _require_staff(request)
    with transaction.atomic():
        restaurant = _restaurant(slug, lock=True)
        if restaurant.access_status != "suspended":
            raise HttpError(409, "Este restaurante não está suspenso.")
        if not restaurant.contract_ends_at:
            raise HttpError(409, "Nunca teve contrato. Activa ou regista um pagamento.")
        services.reactivate_contract(restaurant, actor=request.auth)
    return {"success": True}


# ---------------------------------------------------------------- pagamentos e actividade


@router.get("/payments")
def payments(request, page: int = 1, q: str = "", method: str = ""):
    _require_staff(request)
    query = _real_payments().select_related("restaurant", "confirmed_by").order_by("-received_at", "-pk")
    needle = q.strip()[:80]
    if needle:
        query = query.filter(Q(restaurant__name__icontains=needle) | Q(reference__icontains=needle))
    if method in PAYMENT_METHODS:
        query = query.filter(method=method)
    total = query.aggregate(t=Sum("amount"))["t"] or 0
    paginator = Paginator(query, PAGE_SIZE)
    current = paginator.get_page(page)
    return {
        "items": [_payment_row(p) for p in current],
        "count": paginator.count,
        "amount": float(total),
        "page": current.number,
        "pages": paginator.num_pages,
    }


@router.post("/payments")
def create_payment(request, payload: PaymentIn):
    _require_staff(request)

    amount = payload.amount
    if not amount.is_finite() or amount <= 0:
        raise HttpError(400, "Indica um valor válido e superior a zero.")
    if amount != amount.to_integral_value():
        raise HttpError(400, "O valor deve ser em kwanzas inteiros.")
    if amount > MAX_AMOUNT:
        raise HttpError(400, "Valor demasiado alto.")

    method = payload.method.strip().lower()
    if method not in PAYMENT_METHODS:
        raise HttpError(400, "Método não suportado.")

    days = _extends_days(payload.extends_days)
    slug = payload.restaurant_slug.strip()
    if not slug:
        raise HttpError(400, "Selecciona um restaurante.")
    reference = payload.reference.strip()[:80]

    received_at = payload.received_at
    if received_at is not None and timezone.is_naive(received_at):
        received_at = timezone.make_aware(received_at)
    if received_at and received_at > timezone.now() + timedelta(minutes=5):
        raise HttpError(400, "Data de pagamento no futuro.")

    with transaction.atomic():
        restaurant = _restaurant(slug, lock=True)
        if reference and Payment.objects.filter(method=method, reference__iexact=reference).exists():
            raise HttpError(409, "Já existe um pagamento com esta referência.")
        recent = timezone.now() - timedelta(seconds=DOUBLE_CLICK_SECONDS)
        if Payment.objects.filter(
            restaurant=restaurant, amount=amount, method=method, reference=reference, created_at__gte=recent
        ).exists():
            raise HttpError(409, "Este pagamento acabou de ser registado.")
        payment = services.record_payment(
            restaurant,
            amount=amount,
            method=method,
            received_at=received_at,
            reference=reference,
            extends_days=days,
            actor=request.auth,
            notes=payload.notes.strip()[:500],
        )

    return {"success": True, "id": payment.pk, "contract_ends_at": _iso(restaurant.contract_ends_at)}


@router.get("/audit")
def audit(request, page: int = 1):
    _require_staff(request)
    query = (
        ControlAudit.objects.select_related("actor", "restaurant").exclude(action__startswith="order_").exclude(action__startswith="local_")
        .filter(Q(restaurant__isnull=True) | Q(restaurant__is_demo=False))
        .order_by("-when", "-pk")
    )
    paginator = Paginator(query, PAGE_SIZE)
    current = paginator.get_page(page)
    return {
        "items": [_audit_row(e) for e in current],
        "count": paginator.count,
        "page": current.number,
        "pages": paginator.num_pages,
    }


# ---------------------------------------------------------------- a minha conta


def _avatar_dir() -> Path:
    return Path(settings.MEDIA_ROOT) / "avatars"


def _photo_url(user) -> str:
    photo = next(iter(sorted(_avatar_dir().glob(f"{user.pk}-*.webp"))), None)
    return f"{settings.MEDIA_URL}avatars/{photo.name}" if photo else ""


@router.get("/me")
def me(request):
    _require_staff(request)
    return {"username": request.auth.get_username(), "photo_url": _photo_url(request.auth)}


@router.post("/me/password")
def change_password(request, payload: PasswordIn):
    _require_staff(request)
    user = request.auth
    key = f"control:password:{user.pk}"
    attempts = cache.get(key, 0)
    if attempts >= PASSWORD_ATTEMPTS:
        raise HttpError(429, "Muitas tentativas. Espera 15 minutos.")
    if not user.check_password(payload.current_password):
        cache.set(key, attempts + 1, 15 * 60)
        raise HttpError(400, "A palavra-passe actual está errada.")
    if len(payload.new_password) < 10:
        raise HttpError(400, "A nova palavra-passe precisa de 10+ caracteres.")
    try:
        validate_password(payload.new_password, user)
    except ValidationError as error:
        raise HttpError(400, " ".join(error.messages))

    user.set_password(payload.new_password)
    user.save(update_fields=["password"])
    update_session_auth_hash(request, user)
    cache.delete(key)
    return {"success": True, "csrf": get_token(request)}


@router.post("/me/photo")
def change_photo(request, file: UploadedFile = File(...)):
    _require_staff(request)
    if file.size > MAX_PHOTO_BYTES:
        raise HttpError(400, "A fotografia tem de ter menos de 3 MB.")
    try:
        source = Image.open(file)
        if source.format not in {"JPEG", "PNG", "WEBP"} or source.width * source.height > MAX_PHOTO_PIXELS:
            raise HttpError(400, "Usa JPG, PNG ou WebP.")
        photo = ImageOps.fit(ImageOps.exif_transpose(source).convert("RGB"), (256, 256))
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError):
        raise HttpError(400, "Não foi possível ler essa imagem.")

    folder = _avatar_dir()
    folder.mkdir(parents=True, exist_ok=True)
    old = list(folder.glob(f"{request.auth.pk}-*.webp"))
    photo.save(folder / f"{request.auth.pk}-{secrets.token_hex(8)}.webp", "WEBP", quality=85)
    for path in old:
        path.unlink(missing_ok=True)
    return {"photo_url": _photo_url(request.auth)}
