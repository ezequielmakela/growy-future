from datetime import timedelta

from django.db import transaction
from django.db.models import Q
from django.utils import timezone
from ninja import Router
from ninja.errors import HttpError
from ninja.security import django_auth

from .. import services
from ..access import item, panel
from ..models import ControlAudit, Membership, Order
from ..schemas import PaymentIn, StatusIn
from ..security import ANY_STAFF, MANAGE

router = Router(auth=django_auth)


def record(request, action, order):
    """Fica escrito quem mexeu no dinheiro."""
    ControlAudit.objects.create(
        actor=request.user, action=action, restaurant_id=order.restaurant_id,
        amount=order.total_amount, notes=f"pedido {order.pk}",
    )

VALID_TRANSITIONS = {
    "received": {"preparing", "delivered", "cancelled"},
    "preparing": {"delivered", "cancelled"},
    "delivered": {"cancelled"},
    "cancelled": set(),
}


@router.get("/{slug}/orders")
def list_orders(request, slug: str):
    restaurant = panel(request, slug, ANY_STAFF)
    # a cozinha vê pratos e mesas, não vê dinheiro
    hide_money = Membership.objects.filter(
        user=request.auth, restaurant=restaurant, role=Membership.Role.KITCHEN
    ).exists()
    # a cozinha vê a fila (novo, em preparo, pronto) e o que foi pago há pouco: nada de histórico do dia
    yesterday = services.day_start() - timedelta(days=1)
    kitchen_queue = (
        Q(status__in=["received", "preparing"], created_at__gte=yesterday)
        | Q(status="delivered", payment_status="pending", created_at__gte=yesterday)
        | Q(status="delivered", payment_status="paid", paid_at__gte=timezone.now() - timedelta(minutes=45))
    )
    orders = (
        Order.objects.filter(restaurant=restaurant)
        .filter(
            kitchen_queue
            if hide_money
            else (
                Q(payment_status="pending", status__in=["received", "preparing"])
                # entregue e por cobrar não pode desaparecer ao fim de umas horas
                | Q(payment_status="pending", status="delivered", created_at__gte=services.day_start() - timedelta(days=1))
                | Q(status="delivered", created_at__gte=timezone.now() - timedelta(hours=6))
                | Q(payment_status="paid", created_at__gte=services.day_start())
            )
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
            "total_amount": None if hide_money else float(o.total_amount),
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
    # cancelar apaga uma venda: só dono e gerente
    roles = MANAGE if payload.status == "cancelled" else ANY_STAFF
    item(request, Order, order_id, roles)
    with transaction.atomic():
        order = Order.objects.select_for_update().get(pk=order_id)
        if payload.status not in VALID_TRANSITIONS.get(order.status, set()):
            raise HttpError(400, "Transição de estado inválida.")
        if payload.status == "cancelled" and order.payment_status == "paid":
            raise HttpError(409, "Este pedido está pago. Usa reembolsar.")
        order.status = payload.status
        order.save(update_fields=["status"])
        if payload.status == "cancelled":
            record(request, "order_cancelled", order)
    return {"success": True, "status": order.status}


@router.patch("/orders/{order_id}/payment")
def set_paid(request, order_id: int, payload: PaymentIn):
    # quem entrega na mesa confirma o pagamento; fica registado quem foi. Devolver continua a ser de quem gere
    before = item(request, Order, order_id, ANY_STAFF)
    # marcar pago fecha o pedido: a cozinha só o faz depois de pronto, para nenhum saltar a fila
    if before.status != "delivered" and Membership.objects.filter(
        user=request.auth, restaurant_id=before.restaurant_id, role=Membership.Role.KITCHEN
    ).exists():
        raise HttpError(409, "Marca primeiro como pronto.")
    already = before.payment_status == "paid"
    order = services.mark_paid(order_id)
    if not already and order.payment_status == "paid":
        record(request, "order_paid", order)
    return {"success": True, "payment_status": order.payment_status, "status": order.status}


@router.patch("/orders/{order_id}/refund")
def refund_order(request, order_id: int):
    order = item(request, Order, order_id, MANAGE)
    if order.payment_status != "paid":
        raise HttpError(409, "Só pedidos pagos podem ser reembolsados.")
    services.refund(order_id)
    record(request, "order_refunded", order)
    return {"success": True}
