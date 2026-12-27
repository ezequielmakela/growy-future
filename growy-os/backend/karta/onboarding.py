"""Entrada de um restaurante: a Growy cria, o dono escolhe a palavra-passe."""

import secrets
from datetime import timedelta

from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.validators import RegexValidator
from django.db import transaction
from django.utils import timezone
from django.utils.text import slugify
from ninja.errors import HttpError

from .models import ActivationCode, ControlAudit, Membership, Restaurant

VALID_DAYS = 7
MAX_PENDING = 50
username_format = RegexValidator(r"^[\w.@+-]{3,150}$")


def _new_slug(name: str) -> str:
    base = slugify(name)[:40] or "restaurante"
    slug, n = base, 2
    while slug == "demo-growy" or Restaurant.objects.filter(slug=slug).exists():
        slug = f"{base}-{n}"
        n += 1
    return slug


def _new_prefix(slug: str) -> str:
    return "".join(c for c in slug.upper() if c.isalnum())[:3] or "GRW"


def _set_password(user, password: str):
    try:
        validate_password(password, user)
    except ValidationError as e:
        raise HttpError(400, " ".join(e.messages))
    user.set_password(password)
    user.save()


def _new_user(username: str, password: str):
    User = get_user_model()
    username = username.strip()
    try:
        username_format(username)
    except ValidationError:
        raise HttpError(400, "Utilizador: 3 ou mais letras ou números, sem espaços.")
    if User.objects.filter(username__iexact=username).exists():
        raise HttpError(400, "Esse utilizador já existe. Escolhe outro.")
    user = User(username=username)
    _set_password(user, password)
    return user


@transaction.atomic
def create_restaurant(name: str, staff):
    """Growy cria o restaurante; staff fica como manager."""
    slug = _new_slug(name)
    now = timezone.now()
    restaurant = Restaurant.objects.create(
        name=name.strip(),
        slug=slug,
        prefix=_new_prefix(slug),
        access_status="active",
        is_active=True,
        contract_started_at=now,
        contract_ends_at=now + timedelta(days=90),
    )
    Membership.objects.create(user=staff, restaurant=restaurant, role=Membership.Role.MANAGER)
    ControlAudit.objects.create(actor=staff, action="restaurant_created", restaurant=restaurant)
    return restaurant


@transaction.atomic
def register(name: str, whatsapp: str, username: str, password: str):
    """Dono cria a conta sozinho. Só entra depois de Growy ativar."""
    if Restaurant.objects.filter(access_status="pending").count() >= MAX_PENDING:
        raise HttpError(503, "Registos em pausa. Fala connosco no WhatsApp.")
    user = _new_user(username, password)
    slug = _new_slug(name)
    restaurant = Restaurant.objects.create(
        name=name.strip(),
        slug=slug,
        prefix=_new_prefix(slug),
        whatsapp=whatsapp.strip(),
        access_status="pending",
        is_active=False,
        owner_user=user,
    )
    Membership.objects.create(user=user, restaurant=restaurant, role=Membership.Role.OWNER)
    return user


@transaction.atomic
def approve(restaurant, staff):
    from . import services

    if restaurant.access_status != "pending":
        return restaurant
    services.activate_contract(restaurant, actor=staff)
    Membership.objects.get_or_create(
        user=staff, restaurant=restaurant, defaults={"role": Membership.Role.MANAGER}
    )
    return restaurant


@transaction.atomic
def reject(restaurant):
    if restaurant.access_status != "pending":
        raise HttpError(409, "Já foi ativado. Usa suspender.")
    users = [m.user for m in restaurant.memberships.select_related("user")]
    restaurant.delete()
    for user in users:
        if not user.is_staff and not user.memberships.exists():
            user.delete()


@transaction.atomic
def new_link(restaurant, staff):
    """Primeiro acesso ou nova palavra-passe. Anula links anteriores."""
    if restaurant.is_demo:
        raise HttpError(400, "A demo não tem dono.")
    ActivationCode.objects.filter(restaurant=restaurant, used_at__isnull=True).delete()
    code = secrets.token_urlsafe(24)
    ActivationCode.objects.create(
        code=code,
        restaurant=restaurant,
        role=Membership.Role.OWNER,
        expires_at=timezone.now() + timedelta(days=VALID_DAYS),
    )
    ControlAudit.objects.create(
        actor=staff if getattr(staff, "is_authenticated", False) else None,
        action="activation_link_created",
        restaurant=restaurant,
        notes="link emitido",
    )
    return code


def find_code(code: str, lock: bool = False) -> ActivationCode:
    qs = ActivationCode.objects.select_related("restaurant")
    if lock:
        qs = qs.select_for_update()
    found = qs.filter(code=code, used_at__isnull=True, expires_at__gt=timezone.now()).first()
    if found is None:
        raise HttpError(404, "Este link já não é válido. Pede um novo à Growy.")
    return found


@transaction.atomic
def redeem(code: str, username: str, password: str):
    invite = find_code(code, lock=True)
    User = get_user_model()
    username = username.strip()
    user = User.objects.filter(username__iexact=username).first()
    if user:
        # um link só muda a palavra-passe de quem já tem este papel neste restaurante
        mine = Membership.objects.filter(user=user, restaurant=invite.restaurant, role=invite.role).exists()
        unused = not user.has_usable_password() and not Membership.objects.filter(user=user).exclude(restaurant=invite.restaurant).exists()
        if user.is_staff or user.is_superuser or not (mine or unused):
            raise HttpError(400, "Esse utilizador já existe. Escolhe outro.")
        _set_password(user, password)
    else:
        user = _new_user(username, password)
    Membership.objects.get_or_create(
        user=user,
        restaurant=invite.restaurant,
        defaults={"role": invite.role},
    )
    invite.used_at = timezone.now()
    invite.save(update_fields=["used_at"])
    if invite.role == Membership.Role.OWNER and invite.restaurant.owner_user_id is None:
        invite.restaurant.owner_user = user
        invite.restaurant.save(update_fields=["owner_user"])
    return user
