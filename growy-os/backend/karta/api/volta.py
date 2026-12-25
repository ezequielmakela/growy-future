from datetime import date, timedelta
from uuid import UUID

from django.shortcuts import get_object_or_404
from django.utils import timezone
from ninja import Router
from ninja.security import django_auth
from ninja.throttling import AnonRateThrottle

from .. import loyalty
from ..models import Customer
from ..schemas import LoyaltyIn, RedeemIn
from ..security import ANY_STAFF, MANAGE, owned, restaurant_for

router = Router()


def month_end():
    today = timezone.localdate()
    return date(today.year + today.month // 12, today.month % 12 + 1, 1) - timedelta(days=1)


# público: só quem tem a chave do cartão (UUID aleatório) o consegue ver
@router.get("/card/{token}", throttle=[AnonRateThrottle("60/m")])
def card(request, token: UUID):
    c = get_object_or_404(Customer.objects.select_related("restaurant"), card_token=token)
    return {
        **loyalty.status_of(c),
        "restaurant": c.restaurant.name,
        "slug": c.restaurant.slug,
        "name": (c.name or "Cliente").split()[0],  # nunca o número
        "reward": c.restaurant.loyalty_reward,
        "welcome_reward": loyalty.WELCOME,
        "valid_until": month_end().strftime("%d/%m"),
    }


@router.get("/{slug}/customers", auth=django_auth)
def customers(request, slug: str):
    restaurant = restaurant_for(request, slug, MANAGE)  # a lista de números é só da gerência
    people = list(
        Customer.objects.filter(restaurant=restaurant)
        .prefetch_related("redemptions")
        .order_by("-last_visit_at", "-id")[:200]
    )
    days = loyalty.visit_days(restaurant, people)
    rows = []
    for c in people:
        c.restaurant = restaurant
        redeemed = {(r.kind, r.period) for r in c.redemptions.all()}
        rows.append({
            "id": c.id, "name": c.name or "Cliente", "whatsapp": c.whatsapp,
            "token": loyalty.ensure_token(c), "spent": float(c.total_spent),
            "last_visit": c.last_visit_at.isoformat() if c.last_visit_at else None,
            **loyalty.status(c, days[c.id], redeemed),
        })
    return {
        "restaurant": restaurant.name, "goal": restaurant.loyalty_goal,
        "reward": restaurant.loyalty_reward, "customers": rows,
    }


# a cozinha/caixa pode ler um cartão (QR) e entregar o prémio
@router.get("/{slug}/lookup/{token}", auth=django_auth)
def lookup(request, slug: str, token: UUID):
    restaurant = restaurant_for(request, slug, ANY_STAFF)
    c = get_object_or_404(Customer, card_token=token, restaurant=restaurant)
    c.restaurant = restaurant
    return {"id": c.id, "name": c.name or "Cliente", "reward": restaurant.loyalty_reward, **loyalty.status_of(c)}


@router.post("/customers/{customer_id}/redeem", auth=django_auth)
def redeem(request, customer_id: int, payload: RedeemIn):
    c = owned(request, Customer, customer_id, ANY_STAFF)
    loyalty.redeem(c, payload.kind, request.auth)
    return {"success": True}


@router.delete("/customers/{customer_id}", auth=django_auth)
def forget(request, customer_id: int):
    """O cliente pediu para sair: apagamos os dados dele; as vendas ficam anónimas."""
    owned(request, Customer, customer_id, MANAGE).delete()
    return {"success": True}


@router.patch("/{slug}/settings", auth=django_auth)
def update_settings(request, slug: str, payload: LoyaltyIn):
    restaurant = restaurant_for(request, slug, ("owner",))
    restaurant.loyalty_goal, restaurant.loyalty_reward = payload.goal, payload.reward.strip()
    restaurant.save(update_fields=["loyalty_goal", "loyalty_reward"])
    return {"success": True}
