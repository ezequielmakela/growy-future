from django.shortcuts import get_object_or_404
from ninja.errors import HttpError
from .models import Membership, Restaurant

OWNER = {Membership.Role.OWNER}
MANAGE = {Membership.Role.OWNER, Membership.Role.MANAGER}
ANY_STAFF = {Membership.Role.OWNER, Membership.Role.MANAGER, Membership.Role.KITCHEN}


def restaurant_for(request, slug: str, roles=MANAGE, require_active=True) -> Restaurant:
    restaurant = Restaurant.objects.filter(slug=slug).first()
    if not restaurant:
        raise HttpError(404, "Restaurante não encontrado.")
    if not request.auth or not request.auth.is_authenticated:
        raise HttpError(401, "Sessão necessária.")
    membership = Membership.objects.filter(user=request.auth, restaurant=restaurant).only("role").first()
    if not membership or membership.role not in roles:
        raise HttpError(403, "Sem permissão para esta área.")
    if require_active and not restaurant.is_active and not restaurant.is_demo and not request.auth.is_staff:
        raise HttpError(403, "Conta em ativação. Aguarda confirmação Growy.")
    return restaurant


def owned(request, model, pk: int, roles=MANAGE):
    obj = get_object_or_404(model, pk=pk)
    restaurant_for(request, obj.restaurant.slug, roles, require_active=False)
    return obj
