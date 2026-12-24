from django.contrib.auth import authenticate, get_user_model, login, logout
from django.middleware.csrf import get_token
from ninja import Router
from ninja.errors import HttpError
from ninja.security import django_auth
from ninja.throttling import AnonRateThrottle

from ..models import Membership
from ..onboarding import find_code, redeem, register
from ..schemas import CodeIn, LoginIn, RedeemCodeIn, RegisterIn

router = Router()


def session_payload(request, user):
    memberships = Membership.objects.filter(user=user).select_related("restaurant")
    return {
        "csrf": get_token(request),
        "is_ops": user.is_superuser,
        "restaurants": [
            {"slug": m.restaurant.slug, "name": m.restaurant.name, "role": m.role, "is_demo": m.restaurant.is_demo,
             "approved": m.restaurant.approved, "active": m.restaurant.is_active}
            for m in memberships
        ],
    }


@router.get("/csrf")
def csrf(request):
    return {"csrf": get_token(request)}


@router.post("/login", throttle=[AnonRateThrottle("5/m")])
def sign_in(request, payload: LoginIn):
    user = authenticate(request, username=payload.username, password=payload.password)
    if user is None:
        raise HttpError(401, "Utilizador ou palavra-passe errados.")
    login(request, user)
    return session_payload(request, user)


@router.post("/demo", throttle=[AnonRateThrottle("10/m")])
def demo(request):
    """Entra no restaurante fictício sem palavra-passe no frontend."""
    user = get_user_model().objects.filter(username="demo", is_staff=False).first()
    if user is None or user.memberships.exclude(restaurant__is_demo=True).exists():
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


@router.post("/activation/check", throttle=[AnonRateThrottle("10/m")])
def check_code(request, payload: CodeIn):
    code = find_code(payload.code)
    return {"restaurant": code.restaurant.name, "username": code.user.username if code.user else None}


@router.post("/activation/redeem", throttle=[AnonRateThrottle("10/m")])
def redeem_code(request, payload: RedeemCodeIn):
    user = redeem(payload.code, payload.username, payload.password)
    login(request, user, backend="django.contrib.auth.backends.ModelBackend")
    return session_payload(request, user)


@router.post("/register", throttle=[AnonRateThrottle("5/h")])
def sign_up(request, payload: RegisterIn):
    user = register(payload.restaurant, payload.whatsapp, payload.username, payload.password)
    login(request, user, backend="django.contrib.auth.backends.ModelBackend")
    return session_payload(request, user)
