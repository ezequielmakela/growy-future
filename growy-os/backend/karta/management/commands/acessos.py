"""
Acessos da equipa Growy (Growy Control). Corre na pasta do backend.

  python manage.py acessos                                   ver quem existe
  python manage.py acessos ezequiel marco gabriel            criar ou dar nova palavra-passe
  python manage.py acessos ezequiel marco gabriel --desactivar-outros
                                                             e fechar a porta ao resto da equipa

As palavras-passe são geradas aqui e mostradas uma única vez.
Desactivar não apaga: o histórico de pagamentos e actividade fica.
"""

import secrets

from django.contrib.auth import get_user_model
from django.contrib.sessions.models import Session
from django.core.cache import cache
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

# sem 0/O, 1/l/I: fáceis de ditar e copiar
ALPHABET = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789"


def new_password() -> str:
    return "-".join("".join(secrets.choice(ALPHABET) for _ in range(5)) for _ in range(3))


class Command(BaseCommand):
    help = "Lista, cria e repõe os acessos da equipa Growy."

    def add_arguments(self, parser):
        parser.add_argument("nomes", nargs="*")
        parser.add_argument("--desactivar-outros", action="store_true")

    def handle(self, *args, **options):
        User = get_user_model()
        names = [n.strip() for n in options["nomes"] if n.strip()]
        if not names:
            if options["desactivar_outros"]:
                raise CommandError("Diz primeiro quem fica. Ex.: acessos ezequiel marco --desactivar-outros")
            return self.show(User)

        with transaction.atomic():
            keep, created = [], []
            for name in names:
                user = User.objects.filter(username__iexact=name).first()
                if user and user.memberships.filter(role="owner").exists() and not user.is_staff:
                    raise CommandError(f"'{user.username}' é dono de um restaurante. Usa outro nome para a equipa.")
                is_new = user is None
                user = user or User(username=name)
                password = new_password()
                user.set_password(password)
                user.is_staff = True
                user.is_active = True
                user.save()
                keep.append(user.pk)
                created.append((user.username, password, "novo" if is_new else "reposto"))

            disabled = []
            if options["desactivar_outros"]:
                for user in User.objects.filter(is_staff=True, is_active=True).exclude(pk__in=keep):
                    user.is_active = False
                    user.is_staff = False
                    user.is_superuser = False
                    user.set_unusable_password()
                    user.save()
                    disabled.append(user.username)
                Session.objects.all().delete()

        cache.clear()
        self.stdout.write("\nGuarda agora, não voltam a aparecer:\n")
        for name, password, what in created:
            self.stdout.write(f"  {name:<20} {password}   ({what})")
        if disabled:
            self.stdout.write("\nDesactivados: " + ", ".join(disabled))
            self.stdout.write("Todas as sessões abertas foram terminadas.")
        self.stdout.write("")

    def show(self, User):
        self.stdout.write("")
        for user in User.objects.order_by("-is_staff", "username").prefetch_related("memberships__restaurant"):
            kind = "equipa Growy" if user.is_staff else ", ".join(f"{m.role} de {m.restaurant.slug}" for m in user.memberships.all()) or "sem restaurante"
            state = "activo" if user.is_active else "DESACTIVADO"
            self.stdout.write(f"  {user.username:<20} {state:<12} {kind}")
        self.stdout.write("\nO Growy Control só aceita contas 'equipa Growy' activas.\n")
