import secrets
from django.shortcuts import get_object_or_404
from django.utils import timezone
from ninja import Router, Schema
from ninja.security import django_auth

from ..models import Customer, Redemption
from ..security import MANAGE, restaurant_for

router = Router(auth=django_auth)


class RedeemIn(Schema):
    customer_id: int


@router.get("/{slug}/customers")
def list_customers(request, slug: str):
    restaurant = restaurant_for(request, slug, MANAGE)
    qs = Customer.objects.filter(restaurant=restaurant).order_by("-total_spent", "-total_visits")
    return [
        {
            "id": c.id,
            "name": c.name,
            "whatsapp": c.whatsapp,
            "total_visits": c.total_visits,
            "total_spent": float(c.total_spent),
            "last_visit_at": c.last_visit_at.isoformat() if c.last_visit_at else None,
            "card_token": c.card_token or "",
            "reward_ready": c.total_visits >= restaurant.loyalty_goal,
        }
        for c in qs
    ]


@router.post("/{slug}/redemptions")
def redeem_reward(request, slug: str, payload: RedeemIn):
    restaurant = restaurant_for(request, slug, MANAGE)
    customer = get_object_or_404(Customer, id=payload.customer_id, restaurant=restaurant)
    if customer.total_visits < restaurant.loyalty_goal:
        return {"success": False, "error": "Ainda não atingiu a meta."}
    customer.total_visits = 0
    customer.save(update_fields=["total_visits"])
    Redemption.objects.create(restaurant=restaurant, customer=customer, reward=restaurant.loyalty_reward, redeemed_at=timezone.now())
    return {"success": True}
