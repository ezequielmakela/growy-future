from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand


class Command(BaseCommand):
    help = "Cria ou atualiza um utilizador da equipa Growy (acesso ao Growy Control)."

    def add_arguments(self, parser):
        parser.add_argument("username")
        parser.add_argument("password")
        parser.add_argument("--superuser", action="store_true")

    def handle(self, *args, **options):
        User = get_user_model()
        username = options["username"].strip()
        user, created = User.objects.get_or_create(username=username)
        user.set_password(options["password"])
        user.is_staff = True
        if options["superuser"]:
            user.is_superuser = True
        user.save()
        self.stdout.write(
            self.style.SUCCESS(f"{'Criado' if created else 'Atualizado'}: {username} (is_staff=True)")
        )
