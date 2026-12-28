    from ninja.errors import HttpError

    from . import services
    from .models import Membership, Restaurant

    OWNER = {Membership.Role.OWNER}
    MANAGE = {Membership.Role.OWNER, Membership.Role.MANAGER}
    ANY_STAFF = {Membership.Role.OWNER, Membership.Role.MANAGER, Membership.Role.KITCHEN}


    def _status_message(st: str) -> str:
        return {
            "pending": "Conta pendente de ativação Growy.",
            "suspended": "Conta suspensa. Contacta a Growy.",
            "expired": "Contrato terminou. Contacta a Growy.",
        }.get(st, "Sem acesso.")


    def require(request, restaurant, roles):
        st = services.contract_status(restaurant)
        if st not in ("active", "expiring", "grace"):
            raise HttpError(403, _status_message(st))
        membership = (
            Membership.objects.filter(user=request.auth, restaurant=restaurant)
            .only("role")
            .first()
        )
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


    def require_staff(request):
        if not (request.auth and request.auth.is_authenticated and request.auth.is_staff):
            raise HttpError(403, "Só a equipa Growy entra aqui.")
