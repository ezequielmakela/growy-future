"""A equipa: o dono cria os acessos de gerente e cozinha, sem tocar em código."""

from django.db import transaction
from django.shortcuts import get_object_or_404
from ninja import Router
from ninja.errors import HttpError
from ninja.security import django_auth

from ..models import Membership
from ..onboarding import _new_user, _set_password
from ..schemas import MemberIn, PasswordIn
from ..security import require, restaurant_for

router = Router(auth=django_auth)

OWNER = ("owner",)
MAX_TEAM = 15


def team_of(restaurant):
    # a conta da Growy (staff) não aparece nem pode ser mexida pelo dono
    return Membership.objects.filter(
        restaurant=restaurant, role__in=("manager", "kitchen"), user__is_staff=False
    ).select_related("user", "restaurant")


def member_for(request, member_id):
    member = get_object_or_404(
        Membership.objects.select_related("user", "restaurant"),
        pk=member_id, role__in=("manager", "kitchen"), user__is_staff=False,
    )
    require(request, member.restaurant, OWNER)
    return member


@router.get("/{slug}")
def list_team(request, slug: str):
    restaurant = restaurant_for(request, slug, OWNER)
    return {
        "restaurant": restaurant.name,
        "members": [
            {"id": m.id, "username": m.user.username, "role": m.role}
            for m in team_of(restaurant).order_by("role", "user__username")
        ],
    }


@router.post("/{slug}")
@transaction.atomic
def add_member(request, slug: str, payload: MemberIn):
    restaurant = restaurant_for(request, slug, OWNER)
    if restaurant.is_demo:
        raise HttpError(403, "A demo não cria acessos.")
    if team_of(restaurant).count() >= MAX_TEAM:
        raise HttpError(400, f"Máximo de {MAX_TEAM} acessos.")
    # sempre uma conta nova: o dono nunca "puxa" a conta de outra pessoa
    if payload.role not in ("manager", "kitchen"):
        raise HttpError(400, "Papel inválido.")
    user = _new_user(payload.username, payload.password)
    member = Membership.objects.create(user=user, restaurant=restaurant, role=payload.role)
    return {"success": True, "id": member.id}


@router.post("/member/{member_id}/password")
def reset_password(request, member_id: int, payload: PasswordIn):
    member = member_for(request, member_id)
    if member.user.memberships.exclude(pk=member.pk).exists():
        raise HttpError(403, "Esta conta trabalha noutro restaurante. Fala com a Growy.")
    _set_password(member.user, payload.password)  # termina as sessões abertas
    return {"success": True}


@router.delete("/member/{member_id}")
@transaction.atomic
def remove_member(request, member_id: int):
    member = member_for(request, member_id)
    user = member.user
    member.delete()
    if not user.memberships.exists():
        user.delete()
    return {"success": True}
