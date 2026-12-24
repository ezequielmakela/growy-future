"""Regras de acesso, num único sítio."""

from django.shortcuts import get_object_or_404
from ninja.errors import HttpError

from .models import Membership, Restaurant

MANAGE = ("owner", "manager")
ANY_STAFF = ("owner", "manager", "kitchen")


def require(request, restaurant, roles):
    member = Membership.objects.filter(user=request.auth, restaurant=restaurant).first()
    if member is None:
        # 404 e não 403: não revelamos que o recurso existe
        raise HttpError(404, "Não encontrado.")
    if not restaurant.approved:
        raise HttpError(403, "Conta à espera de activação.")
    if not restaurant.is_active:
        raise HttpError(403, "Conta suspensa. Fala com a Growy.")
    if member.role not in roles:
        raise HttpError(403, "Sem permissão.")
    return member


def restaurant_for(request, slug, roles=MANAGE):
    restaurant = get_object_or_404(Restaurant, slug=slug)
    require(request, restaurant, roles)
    return restaurant


def owned(request, model, pk, roles=MANAGE):
    """Objeto procurado por id: confirma a que restaurante pertence."""
    obj = get_object_or_404(model.objects.select_related("restaurant"), pk=pk)
    require(request, obj.restaurant, roles)
    return obj


def money_roles(restaurant):
    """O lucro é só do dono. Na demo, qualquer gerente vê."""
    return MANAGE if restaurant.is_demo else ("owner",)
