"""python manage.py seed_demo  (repõe a demo; agenda uma vez por noite)"""

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from karta.models import Category, Membership, Product, Restaurant

MENU = {
    "Hambúrgueres": [("Burger da Casa", 6500, 2300, True), ("Burger Duplo", 8500, 3400, False)],
    "Bebidas": [("Sumo de múcua", 1500, 500, False), ("Gasosa", 800, 350, False)],
    "Sobremesas": [("Brownie", 2500, 900, False)],
}


class Command(BaseCommand):
    @transaction.atomic
    def handle(self, *args, **options):
        existing = Restaurant.objects.filter(slug="demo-growy").first()
        if existing and not existing.is_demo:
            raise CommandError("demo-growy existe e não está marcado como demo. Não apago nada.")
        if existing:
            existing.delete()
        r = Restaurant.objects.create(name="Demo Bistrô", slug="demo-growy", prefix="DEMO", is_demo=True)
        for order, (name, products) in enumerate(MENU.items(), start=1):
            cat = Category.objects.create(restaurant=r, name=name, sort_order=order)
            for pname, price, cost, star in products:
                Product.objects.create(
                    restaurant=r, category=cat, name=pname, price=price, cost_price=cost, is_star=star
                )
        user, _ = get_user_model().objects.get_or_create(username="demo")
        user.set_unusable_password()
        user.is_staff = user.is_superuser = False
        user.save()
        Membership.objects.create(user=user, restaurant=r, role="manager")
        self.stdout.write(self.style.SUCCESS("Demo pronta."))
