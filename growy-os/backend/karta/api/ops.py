import secrets
from datetime import timedelta

from django.contrib.auth import get_user_model
from django.utils import timezone
from ninja import Router, Schema
from ninja.errors import HttpError
from ninja.security import django_auth

from ..models import ActivationCode, Membership, Restaurant

router = Router(auth=django_auth)


def _require_staff(request):
    if not (request.auth and request.auth.is_staff):
        raise HttpError(403, "Só a equipa Growy entra aqui.")


class CreateRestaurantIn(Schema):
    name: str
    slug: str
    whatsapp: str = ""
    create_owner: bool = False
    username: str = ""


class ActiveIn(Schema):
    is_active: bool


@router.get("/restaurants")
def list_restaurants(request):
    _require_staff(request)
    return [
        {
            "slug": r.slug,
            "name": r.name,
            "is_active": r.is_active,
            "is_demo": r.is_demo,
            "paid_at": r.paid_at.isoformat() if r.paid_at else None,
            "created_at": r.created_at.isoformat(),
        }
        for r in Restaurant.objects.all().order_by("-created_at")
    ]


@router.post("/restaurants")
def create_restaurant(request, payload: CreateRestaurantIn):
    _require_staff(request)
    slug = payload.slug.strip().lower()
    if Restaurant.objects.filter(slug=slug).exists():
        raise HttpError(400, "Slug já existe.")
    r = Restaurant.objects.create(
        name=payload.name.strip(),
        slug=slug,
        whatsapp=payload.whatsapp.strip(),
        is_active=False,
    )
    return {"slug": r.slug, "name": r.name}


@router.patch("/restaurants/{slug}/active")
def set_active(request, slug: str, payload: ActiveIn):
    _require_staff(request)
    r = Restaurant.objects.filter(slug=slug).first()
    if not r:
        raise HttpError(404, "Restaurante não encontrado.")
    r.is_active = payload.is_active
    if payload.is_active and not r.paid_at:
        r.paid_at = timezone.now()
    r.save()
    return {"slug": r.slug, "is_active": r.is_active}


@router.post("/restaurants/{slug}/activation")
def generate_activation(request, slug: str):
    _require_staff(request)
    r = Restaurant.objects.filter(slug=slug).first()
    if not r:
        raise HttpError(404, "Restaurante não encontrado.")
    code = secrets.token_urlsafe(24)
    ActivationCode.objects.create(
        restaurant=r,
        role=Membership.Role.OWNER,
        code=code,
        expires_at=timezone.now() + timedelta(days=7),
    )
    return {"code": code}
