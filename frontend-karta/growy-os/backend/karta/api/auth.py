import hashlib

from django.contrib.auth import authenticate, get_user_model, login, logout
from django.core.cache import cache
from django.middleware.csrf import get_token
from ninja import Router
from ninja.errors import HttpError
from ninja.security import django_auth
from ninja.throttling import AnonRateThrottle

from .. import onboarding, services
from ..models import Membership
from ..schemas import LoginIn, RedeemIn, RegisterIn

router = Router()

RESERVED = {"demo", "admin", "root", "growy", "staff", "support"}
MAX_FAILURES = 10
LOCK_SECONDS = 15 * 60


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


def check_credentials(request, payload: LoginIn):
    username = payload.username.strip()
    # trava tentativas repetidas contra a mesma conta
    key = "login:" + hashlib.sha256(f"{username.lower()}|{request.META.get('REMOTE_ADDR', '')}".encode()).hexdigest()
    failures = cache.get(key, 0)
    if failures >= MAX_FAILURES:
        raise HttpError(429, "Muitas tentativas. Espera 15 minutos.")
    user = authenticate(request, username=username, password=payload.password)
    if user is None:
        cache.set(key, failures + 1, LOCK_SECONDS)
        raise HttpError(401, "Utilizador ou palavra-passe errados.")
    cache.delete(key)
    return user


@router.post("/login", throttle=[AnonRateThrottle("10/m")])
def sign_in(request, payload: LoginIn):
    user = check_credentials(request, payload)

    if not user.is_staff:
        statuses = [
            services.contract_status(m.restaurant)
            for m in Membership.objects.filter(user=user).select_related("restaurant")
        ]
        if not any(s in ("active", "expiring", "grace") for s in statuses):
            if "pending" in statuses:
                raise HttpError(403, "Acesso pendente. Conclui o pagamento com a Growy para ativar a conta.")
            raise HttpError(403, "Sem acesso activo. Fala com a Growy.")

    login(request, user)
    return session_payload(request, user)


@router.post("/register", throttle=[AnonRateThrottle("5/m")])
def register(request, payload: RegisterIn):
    name = payload.restaurant.strip()
    whatsapp = "".join(c for c in payload.whatsapp if c.isdigit() or c == "+")
    if not 2 <= len(name) <= 120:
        raise HttpError(400, "Escreve o nome do restaurante.")
    if not 9 <= len(whatsapp) <= 16:
        raise HttpError(400, "Confirma o número de WhatsApp.")
    if payload.username.strip().lower() in RESERVED:
        raise HttpError(400, "Utilizador reservado.")
    user = onboarding.register(name, whatsapp, payload.username, payload.password)
    return {"success": True, "pending": True, "slug": user.owned_restaurants.get().slug}


@router.post("/redeem", throttle=[AnonRateThrottle("10/m")])
def redeem(request, payload: RedeemIn):
    # o link não activa contratos: isso é só no Growy Control, depois do pagamento
    user = onboarding.redeem(payload.code.strip(), payload.username, payload.password)
    login(request, user, backend="django.contrib.auth.backends.ModelBackend")
    return session_payload(request, user)


@router.post("/demo", throttle=[AnonRateThrottle("15/m")])
def demo(request):
    User = get_user_model()
    user = User.objects.filter(username="demo", is_staff=False).first()
    if (
        not user
        or not user.memberships.filter(restaurant__is_demo=True).exists()
        or user.memberships.exclude(restaurant__is_demo=True).exists()
    ):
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
