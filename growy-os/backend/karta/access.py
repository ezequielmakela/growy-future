"""
Porta única dos painéis: papel certo (security.py) + contrato activo.
O ecrã só esconde botões; quem decide é isto.
"""

from ninja.errors import HttpError

from . import services
from .security import owned, restaurant_for

OPEN = frozenset({"active", "expiring", "grace"})


def _ensure_open(request, restaurant, write):
    user = request.auth
    if user.is_staff:
        return
    if restaurant.is_demo:
        # a demo é pública: ver sim, mexer no menu e na marca não
        if write:
            raise HttpError(403, "A demo é só para ver.")
    elif services.contract_status(restaurant) not in OPEN:
        raise HttpError(403, "O contrato deste restaurante não está activo.")


def panel(request, slug, roles, write=False):
    restaurant = restaurant_for(request, slug, roles)
    _ensure_open(request, restaurant, write)
    return restaurant


def item(request, model, pk, roles, write=False):
    obj = owned(request, model, pk, roles)
    _ensure_open(request, obj.restaurant, write)
    return obj
