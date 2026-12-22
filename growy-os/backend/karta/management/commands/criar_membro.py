"""python manage.py criar_membro <slug> <utilizador> <owner|manager|kitchen>"""

from getpass import getpass

from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.management.base import BaseCommand, CommandError

from karta.models import Membership, Restaurant


class Command(BaseCommand):
    def add_arguments(self, parser):
        parser.add_argument("slug")
        parser.add_argument("username")
        parser.add_argument("role", choices=["owner", "manager", "kitchen"])

    def handle(self, *args, slug, username, role, **options):
        restaurant = Restaurant.objects.filter(slug=slug).first()
        if restaurant is None:
            raise CommandError("Restaurante não encontrado.")
        User = get_user_model()
        user = User.objects.filter(username=username).first()
        if user is None:
            password = getpass("Palavra-passe: ")
            user = User(username=username)
            validate_password(password, user)
            user.set_password(password)
            user.save()
        Membership.objects.update_or_create(user=user, restaurant=restaurant, defaults={"role": role})
        self.stdout.write(self.style.SUCCESS("Acesso criado."))
