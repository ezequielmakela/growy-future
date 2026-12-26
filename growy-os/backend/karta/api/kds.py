from datetime import timedelta

from django.db.models import Q
from django.utils import timezone
from ninja import Router
from ninja.errors import HttpError
from ninja.security import django_auth

from .. import services
from ..models import Order
from ..schemas import PaymentIn, StatusIn
from ..security import ANY_STAFF, MANAGE, owned, restaurant_for

router = Router(auth=django_auth)

VALID_TRANSITIONS = {
    "received": {"preparing", "delivered", "cancelled"},
    "preparing": {"delivered", "cancelled"},
    "delivered": {"cancelled"},
    "cancelled": set(),
}


@router.get("/{slug}/orders")
def list_orders(request, slug: str):
    restaurant = restaurant_for(request, slug, ANY_STAFF)
    orders = (
        Order.objects.filter(restaurant=restaurant)
        .filter(
            Q(payment_status="pending", status__in=["received", "preparing"])
            | Q(status="delivered", created_at__gte=timezone.now() - timedelta(hours=6))
            | Q(payment_status="paid", created_at__gte=services.day_start())
        )
        .exclude(status="cancelled")
        .exclude(payment_status="refunded")
        .prefetch_related("items__product")
        .order_by("created_at")
    )
    return [
        {
            "id": o.id,
            "order_code": o.order_code,
            "table_number": o.table_number,
            "status": o.status,
            "payment_status": o.payment_status,
            "total_amount": float(o.total_amount),
            "created_at": o.created_at.isoformat(),
            "items": [
                {"id": i.id, "product_name": i.product.name, "quantity": i.quantity, "notes": i.notes}
                for i in o.items.all()
            ],
        }
        for o in orders
    ]


@router.patch("/orders/{order_id}/status")
def set_status(request, order_id: int, payload: StatusIn):
    order = owned(request, Order, order_id, ANY_STAFF)
    if payload.status not in VALID_TRANSITIONS.get(order.status, set()):
        raise HttpError(400, "Transição de estado inválida.")
    order.status = payload.status
    order.save(update_fields=["status"])
    return {"success": True, "status": order.status}


@router.patch("/orders/{order_id}/payment")
def set_paid(request, order_id: int, payload: PaymentIn):
    owned(request, Order, order_id, ANY_STAFF)
    order = services.mark_paid(order_id)
    return {"success": True, "payment_status": order.payment_status, "status": order.status}


@router.patch("/orders/{order_id}/refund")
def refund_order(request, order_id: int):
    owned(request, Order, order_id, MANAGE)
    services.refund(order_id)
    return {"success": True}
