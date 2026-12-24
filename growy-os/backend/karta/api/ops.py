"""Painel interno da Growy: criar restaurantes sem tocar em código."""

from django.shortcuts import get_object_or_404
from ninja import Router
from ninja.errors import HttpError
from ninja.security import django_auth

from .. import onboarding
from ..models import Membership, Restaurant
from ..schemas import ActiveIn, NewRestaurantIn

router = Router(auth=django_auth)


def growy_only(request):
    if not request.auth.is_superuser:
        raise HttpError(404, "Não encontrado.")


@router.get("/restaurants")
def restaurants(request):
    growy_only(request)
    owned = set(
        Membership.objects.filter(role="owner").values_list("restaurant_id", flat=True)
    )
    return [
        {
            "id": r.id, "name": r.name, "slug": r.slug,
            "contact": r.contact,
            "state": "por activar" if not r.approved else "suspenso" if not r.is_active
            else "activo" if r.id in owned else "pendente",
        }
        for r in Restaurant.objects.filter(is_demo=False).order_by("-created_at")
    ]


@router.post("/restaurants")
def create(request, payload: NewRestaurantIn):
    growy_only(request)
    restaurant = onboarding.create_restaurant(payload.name, request.auth)
    return {"name": restaurant.name, "code": onboarding.new_link(restaurant, request.auth)}


@router.post("/restaurants/{restaurant_id}/link")
def link(request, restaurant_id: int):
    growy_only(request)
    restaurant = get_object_or_404(Restaurant, pk=restaurant_id, is_active=True)
    return {"name": restaurant.name, "code": onboarding.new_link(restaurant, request.auth)}


@router.patch("/restaurants/{restaurant_id}")
def set_active(request, restaurant_id: int, payload: ActiveIn):
    growy_only(request)
    restaurant = get_object_or_404(Restaurant, pk=restaurant_id, is_demo=False)
    restaurant.is_active = payload.active
    restaurant.save(update_fields=["is_active"])
    return {"success": True}


@router.post("/restaurants/{restaurant_id}/approve")
def approve(request, restaurant_id: int):
    growy_only(request)
    restaurant = get_object_or_404(Restaurant, pk=restaurant_id, approved=False)
    onboarding.approve(restaurant, request.auth)
    return {"success": True}


@router.delete("/restaurants/{restaurant_id}")
def reject(request, restaurant_id: int):
    growy_only(request)
    onboarding.reject(get_object_or_404(Restaurant, pk=restaurant_id, is_demo=False))
    return {"success": True}
