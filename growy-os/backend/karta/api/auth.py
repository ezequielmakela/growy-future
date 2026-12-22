from django.contrib.auth import authenticate, get_user_model, login, logout
from django.middleware.csrf import get_token
from ninja import Router
from ninja.errors import HttpError
from ninja.security import django_auth
from ninja.throttling import AnonRateThrottle

from ..models import Membership
from ..schemas import LoginIn

router = Router()


def session_payload(request, user):
    memberships = Membership.objects.filter(user=user).select_related("restaurant")
    return {
        "csrf": get_token(request),
        "restaurants": [
            {"slug": m.restaurant.slug, "name": m.restaurant.name, "role": m.role}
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
