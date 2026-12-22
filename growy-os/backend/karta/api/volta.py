# growy-os/backend/karta/api/volta.py
from ninja import Router
from ninja.security import django_auth

from ..models import Customer
from ..security import MANAGE, restaurant_for

router = Router(auth=django_auth)


@router.get("/{slug}/customers")
def list_customers(request, slug: str):
    restaurant = restaurant_for(request, slug, MANAGE)
    qs = Customer.objects.filter(restaurant=restaurant).order_by(
        "-total_spent", "-total_visits"
    )
    return [
        {
            "id": c.id,
            "name": c.name,
            "whatsapp": c.whatsapp,
            "total_visits": c.total_visits,
            "total_spent": float(c.total_spent),
            "last_visit_at": c.last_visit_at.isoformat() if c.last_visit_at else None,
        }
        for c in qs
    ]
