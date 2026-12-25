from datetime import datetime

from django.db.models import Sum
from django.utils import timezone
from ninja import Router, Schema
from ninja.errors import HttpError
from ninja.security import django_auth

from .. import services
from ..models import ControlAudit, Payment, Restaurant

router = Router(auth=django_auth)


def _require_staff(request):
    if not (request.auth and request.auth.is_staff):
        raise HttpError(403, "Só a equipa Growy entra aqui.")


class PaymentIn(Schema):
    restaurant_slug: str
    amount: float
    method: str
    reference: str = ""
    received_at: datetime | None = None
    extends_days: int = 90
    notes: str = ""


class ActivateIn(Schema):
    extends_days: int = 90


@router.get("/overview")
def overview(request):
    _require_staff(request)
    now = timezone.now()
    total = Payment.objects.aggregate(t=Sum("amount"))["t"] or 0
    month = Payment.objects.filter(received_at__year=now.year, received_at__month=now.month).aggregate(t=Sum("amount"))["t"] or 0

    active = expiring = expired = suspended = pending = 0
    for r in Restaurant.objects.filter(is_demo=False):
        st = services.contract_status(r)
        if st == "active":
            active += 1
        elif st == "expiring":
            expiring += 1
        elif st in ("grace", "expired"):
            expired += 1
        elif st == "suspended":
            suspended += 1
        else:
            pending += 1

    return {
        "arrecadado_total": float(total),
        "arrecadado_mes": float(month),
        "ativos": active,
        "a_expirar": expiring,
        "expirados": expired,
        "suspensos": suspended,
        "pendentes": pending,
    }


@router.get("/clients")
def clients(request):
    _require_staff(request)
    out = []
    for r in Restaurant.objects.filter(is_demo=False).order_by("-created_at"):
        last = r.payments.first()
        out.append(
            {
                "slug": r.slug,
                "name": r.name,
                "owner": r.owner_user.username if r.owner_user else "",
                "whatsapp": r.whatsapp,
                "contract_status": services.contract_status(r),
                "contract_ends_at": r.contract_ends_at.isoformat() if r.contract_ends_at else None,
                "last_payment_at": last.received_at.isoformat() if last else None,
                "last_payment_amount": float(last.amount) if last else None,
            }
        )
    return out


@router.post("/payments")
def create_payment(request, payload: PaymentIn):
    _require_staff(request)
    r = Restaurant.objects.filter(slug=payload.restaurant_slug).first()
    if not r:
        raise HttpError(404, "Restaurante não encontrado.")
    p = services.record_payment(r, amount=payload.amount, method=payload.method, received_at=payload.received_at, reference=payload.reference, extends_days=payload.extends_days, actor=request.auth, notes=payload.notes)
    return {"success": True, "id": p.id, "contract_ends_at": r.contract_ends_at}


@router.post("/restaurants/{slug}/activate")
def activate(request, slug: str, payload: ActivateIn):
    _require_staff(request)
    r = Restaurant.objects.filter(slug=slug).first()
    if not r:
        raise HttpError(404, "Restaurante não encontrado.")
    services.activate_contract(r, extends_days=payload.extends_days, actor=request.auth)
    return {"success": True, "contract_ends_at": r.contract_ends_at}


@router.post("/restaurants/{slug}/suspend")
def suspend(request, slug: str):
    _require_staff(request)
    r = Restaurant.objects.filter(slug=slug).first()
    if not r:
        raise HttpError(404, "Restaurante não encontrado.")
    services.suspend_contract(r, actor=request.auth)
    return {"success": True}


@router.post("/restaurants/{slug}/reactivate")
def reactivate(request, slug: str):
    _require_staff(request)
    r = Restaurant.objects.filter(slug=slug).first()
    if not r:
        raise HttpError(404, "Restaurante não encontrado.")
    services.reactivate_contract(r, actor=request.auth)
    return {"success": True}


@router.get("/audit")
def audit(request, limit: int = 50):
    _require_staff(request)
    qs = ControlAudit.objects.select_related("actor", "restaurant")[: max(1, min(limit, 200))]
    return [
        {
            "who": a.actor.username if a.actor else "—",
            "action": a.action,
            "restaurant_slug": a.restaurant.slug if a.restaurant else "",
            "amount": float(a.amount) if a.amount is not None else None,
            "when": a.when.isoformat(),
            "notes": a.notes,
        }
        for a in qs
    ]
