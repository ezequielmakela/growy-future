"""Entrada de um restaurante: a Growy cria, o dono escolhe a palavra-passe."""

import hashlib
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

from .models import ActivationCode, Membership, Restaurant

VALID_DAYS = 7
username_format = RegexValidator(r"^[\w.@+-]{3,150}$")


def _hash(code):
    return hashlib.sha256(code.encode()).hexdigest()


MAX_PENDING = 50  # trava registos em massa


def _new_restaurant(name, **extra):
    base = slugify(name)[:40] or "restaurante"
    slug, n = base, 2
    while slug == "demo-growy" or Restaurant.objects.filter(slug=slug).exists():
        slug, n = f"{base}-{n}", n + 1
    prefix = "".join(c for c in slug.upper() if c.isalnum())[:3] or "GRW"
    return Restaurant.objects.create(name=name.strip(), slug=slug, prefix=prefix, **extra)


def _new_user(username, password):
    """Valida e cria a conta. Só o hash da palavra-passe é guardado."""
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


def _set_password(user, password):
    try:
        validate_password(password, user)
    except ValidationError as e:
        raise HttpError(400, " ".join(e.messages))
    user.set_password(password)
    user.save()


@transaction.atomic
def create_restaurant(name, staff):
    restaurant = _new_restaurant(name)
    # a Growy configura como gerente: menu e cozinha, sem acesso ao lucro
    Membership.objects.create(user=staff, restaurant=restaurant, role="manager")
    return restaurant


@transaction.atomic
def register(name, whatsapp, username, password):
    """O dono cria a conta sozinho. Só funciona depois de a Growy activar."""
    if Restaurant.objects.filter(approved=False).count() >= MAX_PENDING:
        raise HttpError(503, "Registos em pausa. Fala connosco no WhatsApp.")
    user = _new_user(username, password)
    restaurant = _new_restaurant(name, approved=False, contact=whatsapp.replace(" ", ""))
    Membership.objects.create(user=user, restaurant=restaurant, role="owner")
    return user


@transaction.atomic
def approve(restaurant, staff):
    restaurant.approved = True
    restaurant.save(update_fields=["approved"])
    Membership.objects.get_or_create(user=staff, restaurant=restaurant, defaults={"role": "manager"})


@transaction.atomic
def reject(restaurant):
    """Apaga um registo por activar (e a conta, se não tiver mais nada)."""
    if restaurant.approved:
        raise HttpError(409, "Já foi activado. Usa suspender.")
    users = [m.user for m in restaurant.memberships.select_related("user")]
    restaurant.delete()
    for user in users:
        if not user.is_staff and not user.memberships.exists():
            user.delete()


@transaction.atomic
def new_link(restaurant, staff):
    """Primeiro acesso ou nova palavra-passe. Anula os links anteriores."""
    if restaurant.is_demo:
        raise HttpError(400, "A demo não tem dono.")
    owner = Membership.objects.filter(
        restaurant=restaurant, role="owner", user__is_staff=False
    ).first()
    ActivationCode.objects.filter(restaurant=restaurant, used_at=None).delete()
    code = secrets.token_urlsafe(24)
    ActivationCode.objects.create(
        code_hash=_hash(code), restaurant=restaurant, user=owner.user if owner else None,
        created_by=staff, expires_at=timezone.now() + timedelta(days=VALID_DAYS),
    )
    return code


def find_code(code, lock=False):
    query = ActivationCode.objects.select_related("restaurant")
    if lock:
        query = query.select_for_update()
    found = query.filter(
        code_hash=_hash(code), used_at=None, expires_at__gt=timezone.now(),
        restaurant__is_active=True,
    ).first()
    if found is None:
        raise HttpError(404, "Este link já não é válido. Pede um novo à Growy.")
    return found


@transaction.atomic
def redeem(code, username, password):
    invite = find_code(code, lock=True)
    if invite.user is None:
        user = _new_user(username, password)
    else:
        user = invite.user
        _set_password(user, password)
    Membership.objects.update_or_create(
        user=user, restaurant=invite.restaurant, defaults={"role": "owner"}
    )
    invite.used_at = timezone.now()
    invite.save(update_fields=["used_at"])
    return user
