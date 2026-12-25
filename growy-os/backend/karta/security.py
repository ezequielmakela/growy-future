from ninja.errors import HttpError
from . import services
from .models import Membership, Restaurant

OWNER = {Membership.Role.OWNER}
MANAGE = {Membership.Role.OWNER, Membership.Role.MANAGER}
ANY_STAFF = {Membership.Role.OWNER, Membership.Role.MANAGER, Membership.Role.KITCHEN}


def require(request, restaurant, roles):
    st = services.contract_status(restaurant)
    if st not in ("active", "expiring", "grace"):
        raise HttpError(403, "Conta pendente de ativação Growy.")
    membership = Membership.objects.filter(user=request.auth, restaurant=restaurant).first()
    if not membership or membership.role not in roles:
        raise HttpError(403, "Sem permissão para esta área.")
    return membership


def restaurant_for(request, slug: str, roles=MANAGE) -> Restaurant:
    restaurant = Restaurant.objects.filter(slug=slug).first()
    if not restaurant:
        raise HttpError(404, "Restaurante não encontrado.")
    if not request.auth or not request.auth.is_authenticated:
        raise HttpError(401, "Sessão necessária.")
    require(request, restaurant, roles)
    return restaurant


def owned(request, model, pk: int, roles=MANAGE):
    obj = model.objects.filter(pk=pk).first()
    if not obj:
        raise HttpError(404, "Não encontrado.")
    restaurant_for(request, obj.restaurant.slug, roles)
    return obj
