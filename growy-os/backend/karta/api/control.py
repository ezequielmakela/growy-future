import secrets
from collections import Counter
from datetime import datetime, timedelta
from decimal import Decimal
from pathlib import Path

from django.conf import settings
from django.contrib.auth import update_session_auth_hash
from django.contrib.auth.password_validation import validate_password
from django.core.cache import cache
from django.core.exceptions import ValidationError
from django.db import transaction
from django.db.models import Prefetch, Q, Sum
from django.middleware.csrf import get_token
from django.utils import timezone
from ninja import File, Router, Schema
from ninja.errors import HttpError
from ninja.files import UploadedFile
from ninja.security import django_auth
from PIL import Image, ImageOps, UnidentifiedImageError

from .. import services
from ..models import ControlAudit, Payment, Restaurant


router = Router(auth=django_auth)


PAYMENT_METHODS = frozenset({"wipay", "kursinha", "transfer", "cash"})
MAX_PAYMENT_LIST_LIMIT = 500
MAX_AUDIT_LIMIT = 200
MAX_AMOUNT = Decimal("100000000")
MAX_EXTENDS_DAYS = 366
MAX_PHOTO_BYTES = 3 * 1024 * 1024
MAX_PHOTO_PIXELS = 24_000_000
PASSWORD_ATTEMPTS = 5


def _require_staff(request):
    """Allow only authenticated Growy staff/operations accounts."""
    user = request.auth
    is_authenticated = bool(user and getattr(user, "is_authenticated", False))
    has_staff_access = bool(
        user
        and (
            getattr(user, "is_staff", False)
            or getattr(user, "is_ops", False)
        )
    )

    if not (is_authenticated and has_staff_access):
        raise HttpError(403, "Só a equipa Growy entra aqui.")


def _restaurant_for_update(slug: str):
    """Lock the target row while a contract/payment mutation is in progress."""
    restaurant = (
        Restaurant.objects.select_for_update()
        .filter(slug=slug, is_demo=False)
        .first()
    )
    if restaurant is None:
        raise HttpError(404, "Restaurante não encontrado.")
    return restaurant


def _validate_extends_days(value: int) -> int:
    if value < 1:
        raise HttpError(400, "A extensão do contrato tem de ser superior a zero dias.")
    if value > MAX_EXTENDS_DAYS:
        raise HttpError(400, f"A extensão máxima é de {MAX_EXTENDS_DAYS} dias.")
    return value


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


@router.get("/overview")
def overview(request):
    _require_staff(request)

    now = timezone.localtime(timezone.now())
    real_payments = Payment.objects.filter(restaurant__is_demo=False)

    total = real_payments.aggregate(total=Sum("amount"))["total"] or Decimal("0")
    month = real_payments.filter(
        received_at__year=now.year,
        received_at__month=now.month,
    ).aggregate(total=Sum("amount"))["total"] or Decimal("0")

    counts = Counter()
    restaurants = Restaurant.objects.filter(is_demo=False).iterator(chunk_size=500)
    for restaurant in restaurants:
        status = services.contract_status(restaurant)
        if status not in {"active", "expiring", "grace", "expired", "suspended"}:
            status = "pending"
        counts[status] += 1

    return {
        "arrecadado_total": float(total),
        "arrecadado_mes": float(month),
        "ativos": counts["active"],
        "a_expirar": counts["expiring"],
        "em_tolerancia": counts["grace"],
        "expirados": counts["expired"],
        "suspensos": counts["suspended"],
        "pendentes": counts["pending"],
    }


@router.get("/clients")
def clients(request):
    _require_staff(request)

    latest_payments = Payment.objects.order_by("-received_at", "-pk")[:1]
    restaurants = (
        Restaurant.objects.filter(is_demo=False)
        .select_related("owner_user")
        .prefetch_related(
            Prefetch(
                "payments",
                queryset=latest_payments,
                to_attr="control_latest_payments",
            )
        )
        .order_by("-created_at", "-pk")
    )

    result = []
    for restaurant in restaurants:
        restaurant_payments = restaurant.control_latest_payments
        latest = restaurant_payments[0] if restaurant_payments else None

        result.append(
            {
                "slug": restaurant.slug,
                "name": restaurant.name,
                "owner": restaurant.owner_user.username if restaurant.owner_user else "",
                "whatsapp": restaurant.whatsapp,
                "contract_status": services.contract_status(restaurant),
                "contract_ends_at": (
                    restaurant.contract_ends_at.isoformat()
                    if restaurant.contract_ends_at
                    else None
                ),
                "last_payment_at": (
                    latest.received_at.isoformat()
                    if latest and latest.received_at
                    else None
                ),
                "last_payment_amount": float(latest.amount) if latest else None,
            }
        )

    return result


@router.get("/payments")
def payments(request, limit: int = 100):
    """Return the financial ledger directly; do not infer payments from audit events."""
    _require_staff(request)
    bounded_limit = max(1, min(limit, MAX_PAYMENT_LIST_LIMIT))

    queryset = (
        Payment.objects.filter(restaurant__is_demo=False)
        .select_related("restaurant")
        .order_by("-received_at", "-pk")[:bounded_limit]
    )

    return [
        {
            "id": payment.pk,
            "restaurant_slug": payment.restaurant.slug if payment.restaurant else "",
            "restaurant_name": payment.restaurant.name if payment.restaurant else "",
            "amount": float(payment.amount),
            "method": getattr(payment, "method", "") or "",
            "reference": getattr(payment, "reference", "") or "",
            "received_at": payment.received_at.isoformat() if payment.received_at else None,
            "notes": getattr(payment, "notes", "") or "",
        }
        for payment in queryset
    ]


@router.post("/payments")
def create_payment(request, payload: PaymentIn):
    _require_staff(request)

    amount = payload.amount
    if not amount.is_finite() or amount <= 0:
        raise HttpError(400, "Indica um valor válido e superior a zero.")
    if amount != amount.to_integral_value():
        raise HttpError(400, "O valor do pagamento deve ser indicado em kwanzas inteiros.")
    if amount > MAX_AMOUNT:
        raise HttpError(400, "Valor demasiado alto. Confirma os zeros.")

    method = payload.method.strip().lower()
    if method not in PAYMENT_METHODS:
        raise HttpError(400, "Método de pagamento não suportado.")

    extends_days = _validate_extends_days(payload.extends_days)

    restaurant_slug = payload.restaurant_slug.strip()
    if not restaurant_slug:
        raise HttpError(400, "Selecciona um restaurante válido.")

    reference = payload.reference.strip()
    notes = payload.notes.strip()
    if len(reference) > 80 or len(notes) > 500:
        raise HttpError(400, "Referência ou notas demasiado longas.")

    received_at = payload.received_at
    if received_at is not None and timezone.is_naive(received_at):
        received_at = timezone.make_aware(received_at, timezone.get_current_timezone())
    if received_at is not None and received_at > timezone.now() + timedelta(minutes=5):
        raise HttpError(400, "A data do pagamento não pode ser no futuro.")

    with transaction.atomic():
        restaurant = _restaurant_for_update(restaurant_slug)
        # a mesma transacção não dá 90 dias duas vezes (duplo clique ou comprovativo repetido)
        if reference and Payment.objects.filter(method=method, reference__iexact=reference).exists():
            raise HttpError(409, "Já existe um pagamento com esta referência.")
        payment = services.record_payment(
            restaurant,
            amount=amount,
            method=method,
            received_at=received_at,
            reference=reference,
            extends_days=extends_days,
            actor=request.auth,
            notes=notes,
        )
        restaurant.refresh_from_db(fields=["contract_ends_at"])

    return {
        "success": True,
        "id": payment.pk,
        "contract_ends_at": (
            restaurant.contract_ends_at.isoformat()
            if restaurant.contract_ends_at
            else None
        ),
    }


@router.post("/restaurants/{slug}/activate")
def activate(request, slug: str, payload: ActivateIn):
    _require_staff(request)
    extends_days = _validate_extends_days(payload.extends_days)

    with transaction.atomic():
        restaurant = _restaurant_for_update(slug)
        services.activate_contract(
            restaurant,
            extends_days=extends_days,
            actor=request.auth,
        )
        restaurant.refresh_from_db(fields=["contract_ends_at"])

    return {
        "success": True,
        "contract_ends_at": (
            restaurant.contract_ends_at.isoformat()
            if restaurant.contract_ends_at
            else None
        ),
    }


@router.post("/restaurants/{slug}/suspend")
def suspend(request, slug: str):
    _require_staff(request)

    with transaction.atomic():
        restaurant = _restaurant_for_update(slug)
        services.suspend_contract(restaurant, actor=request.auth)

    return {"success": True}


@router.post("/restaurants/{slug}/reactivate")
def reactivate(request, slug: str):
    _require_staff(request)

    with transaction.atomic():
        restaurant = _restaurant_for_update(slug)
        services.reactivate_contract(restaurant, actor=request.auth)

    return {"success": True}


@router.get("/audit")
def audit(request, limit: int = 50):
    _require_staff(request)
    bounded_limit = max(1, min(limit, MAX_AUDIT_LIMIT))

    queryset = (
        ControlAudit.objects.select_related("actor", "restaurant")
        .filter(Q(restaurant__isnull=True) | Q(restaurant__is_demo=False))
        .order_by("-when", "-pk")[:bounded_limit]
    )

    return [
        {
            "who": event.actor.username if event.actor else "—",
            "action": event.action,
            "restaurant_slug": event.restaurant.slug if event.restaurant else "",
            "amount": float(event.amount) if event.amount is not None else None,
            "when": event.when.isoformat(),
            "notes": event.notes,
        }
        for event in queryset
    ]


# Definições da conta da equipa. A fotografia fica em MEDIA_ROOT/avatars, sem migrações.

class PasswordIn(Schema):
    current_password: str
    new_password: str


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
        raise HttpError(400, "A nova palavra-passe precisa de pelo menos 10 caracteres.")
    try:
        validate_password(payload.new_password, user)
    except ValidationError as error:
        raise HttpError(400, " ".join(error.messages))

    user.set_password(payload.new_password)
    user.save(update_fields=["password"])
    update_session_auth_hash(request, user)  # mantém esta sessão, termina as outras
    cache.delete(key)
    return {"success": True, "csrf": get_token(request)}


@router.post("/me/photo")
def change_photo(request, file: UploadedFile = File(...)):
    _require_staff(request)
    if file.size > MAX_PHOTO_BYTES:
        raise HttpError(400, "A fotografia tem de ter menos de 3 MB.")

    # volta a gravar a imagem: descarta metadados e tudo o que não seja imagem
    try:
        source = Image.open(file)
        if source.format not in {"JPEG", "PNG", "WEBP"} or source.width * source.height > MAX_PHOTO_PIXELS:
            raise HttpError(400, "Usa uma fotografia JPG, PNG ou WebP.")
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
