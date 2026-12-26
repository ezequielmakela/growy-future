from django.contrib.auth import authenticate, get_user_model, login, logout
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.db import transaction
from django.middleware.csrf import get_token
from django.utils import timezone
from django.utils.text import slugify
from ninja import Router
from ninja.errors import HttpError
from ninja.security import django_auth
from ninja.throttling import AnonRateThrottle

from .. import services
from ..models import ActivationCode, Membership, Restaurant
from ..schemas import LoginIn, RedeemIn, RegisterIn

router = Router()

RESERVED = {"demo", "admin", "root", "growy", "staff", "support"}


def session_payload(request, user):
    memberships = Membership.objects.filter(user=user).select_related("restaurant").order_by("restaurant__name")
    return {
        "csrf": get_token(request),
        "is_ops": bool(user.is_staff),
        "username": user.username,
        "restaurants": [
            {
                "slug": m.restaurant.slug,
                "name": m.restaurant.name,
                "role": m.role,
                "is_demo": m.restaurant.is_demo,
                "contract_status": services.contract_status(m.restaurant),
                "contract_ends_at": m.restaurant.contract_ends_at.isoformat() if m.restaurant.contract_ends_at else None,
                "grace_until": services.contract_grace_until(m.restaurant).isoformat() if services.contract_grace_until(m.restaurant) else None,
            }
            for m in memberships
        ],
    }


@router.get("/csrf")
def csrf(request):
    return {"csrf": get_token(request)}


@router.post("/login", throttle=[AnonRateThrottle("10/m")])
def sign_in(request, payload: LoginIn):
    user = authenticate(request, username=payload.username.strip(), password=payload.password)
    if user is None:
        raise HttpError(401, "Utilizador ou palavra-passe errados.")

    if not user.is_staff:
        has_access = False
        for m in Membership.objects.filter(user=user).select_related("restaurant"):
            if services.contract_status(m.restaurant) in ("active", "expiring", "grace"):
                has_access = True
                break
        if not has_access:
            raise HttpError(403, "Acesso pendente. Conclui o pagamento com a Growy para ativar a conta.")

    login(request, user)
    return session_payload(request, user)


@router.post("/register", throttle=[AnonRateThrottle("5/m")])
def register(request, payload: RegisterIn):
    User = get_user_model()
    username = payload.username.strip()
    if len(username) < 3 or " " in username:
        raise HttpError(400, "Utilizador inválido.")
    if username.lower() in RESERVED:
        raise HttpError(400, "Utilizador reservado.")
    if User.objects.filter(username=username).exists():
        raise HttpError(400, "Utilizador já existe.")
    try:
        validate_password(payload.password)
    except ValidationError as e:
        raise HttpError(400, " ".join(e.messages))

    base_slug = slugify(payload.restaurant.strip())[:40] or "restaurante"
    slug = base_slug
    i = 1
    while Restaurant.objects.filter(slug=slug).exists():
        i += 1
        slug = f"{base_slug}-{i}"

    with transaction.atomic():
        user = User.objects.create_user(username=username, password=payload.password)
        restaurant = Restaurant.objects.create(
            name=payload.restaurant.strip(),
            slug=slug,
            whatsapp=payload.whatsapp.strip(),
            owner_user=user,
            access_status="pending",
            is_active=False,
        )
        Membership.objects.create(user=user, restaurant=restaurant, role=Membership.Role.OWNER)

    return {"success": True, "pending": True, "slug": slug}


@router.post("/redeem", throttle=[AnonRateThrottle("10/m")])
def redeem(request, payload: RedeemIn):
    code = ActivationCode.objects.filter(code=payload.code.strip(), used_at__isnull=True).select_related("restaurant").first()
    if not code or code.expires_at < timezone.now():
        raise HttpError(400, "Código inválido ou expirado.")

    User = get_user_model()
    username = payload.username.strip()
    try:
        validate_password(payload.password)
    except ValidationError as e:
        raise HttpError(400, " ".join(e.messages))

    with transaction.atomic():
        user, created = User.objects.get_or_create(username=username)
        if not created and user.has_usable_password():
            raise HttpError(400, "Utilizador já existe. Escolhe outro.")
        user.set_password(payload.password)
        user.save()
        Membership.objects.get_or_create(user=user, restaurant=code.restaurant, defaults={"role": code.role})
        code.used_at = timezone.now()
        code.save()
        if not code.restaurant.is_active:
            services.activate_contract(code.restaurant, actor=None)

    login(request, user, backend="django.contrib.auth.backends.ModelBackend")
    return session_payload(request, user)


@router.post("/demo", throttle=[AnonRateThrottle("15/m")])
def demo(request):
    User = get_user_model()
    user = User.objects.filter(username="demo", is_staff=False).first()
    if not user or not user.memberships.filter(restaurant__is_demo=True).exists():
        raise HttpError(404, "Demo indisponível.")
    login(request, user, backend="django.contrib.auth.backends.ModelBackend")
    return session_payload(request, user)


@router.get("/me", auth=django_auth)
def me(request):
    return session_payload(request, request.auth)


@router.post("/logout", auth=django_auth)
def sign_out(request):
    logout(request)
    return {"success": True}
