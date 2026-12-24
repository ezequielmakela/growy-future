import uuid

from django.conf import settings
from django.db import models


class Restaurant(models.Model):
    name = models.CharField(max_length=255)
    slug = models.SlugField(unique=True)
    prefix = models.CharField(max_length=5, default="GRW")
    branding = models.JSONField(default=dict, blank=True)
    is_demo = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)  # False = suspenso
    approved = models.BooleanField(default=True)  # registo próprio: espera o pagamento
    contact = models.CharField(max_length=20, blank=True)  # WhatsApp do dono
    loyalty_goal = models.PositiveSmallIntegerField(default=4)  # visitas por mês
    loyalty_reward = models.CharField(max_length=80, default="Um miminho por nossa conta")
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


class Membership(models.Model):
    """Quem pode entrar em que restaurante, e com que papel."""

    class Role(models.TextChoices):
        OWNER = "owner", "Dono"
        MANAGER = "manager", "Gerente"
        KITCHEN = "kitchen", "Cozinha"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="memberships"
    )
    restaurant = models.ForeignKey(
        Restaurant, on_delete=models.CASCADE, related_name="memberships"
    )
    role = models.CharField(max_length=10, choices=Role.choices)

    class Meta:
        unique_together = ("user", "restaurant")

    def __str__(self):
        return f"{self.user} · {self.restaurant} · {self.role}"


class Category(models.Model):
    restaurant = models.ForeignKey(
        Restaurant, on_delete=models.CASCADE, related_name="categories"
    )
    name = models.CharField(max_length=255)
    sort_order = models.IntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["sort_order"]

    def __str__(self):
        return f"{self.name} ({self.restaurant.name})"


class Product(models.Model):
    restaurant = models.ForeignKey(Restaurant, on_delete=models.CASCADE)
    category = models.ForeignKey(
        Category, on_delete=models.CASCADE, related_name="products"
    )
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    price = models.DecimalField(max_digits=12, decimal_places=2)
    cost_price = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    image_url = models.CharField(max_length=500, blank=True, null=True)
    is_star = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)  # "apagar" não destrói o histórico

    def __str__(self):
        return self.name


class Customer(models.Model):
    restaurant = models.ForeignKey(Restaurant, on_delete=models.CASCADE)
    name = models.CharField(max_length=255, blank=True, null=True)
    whatsapp = models.CharField(max_length=20)
    consent_at = models.DateTimeField(null=True, blank=True)
    # chave secreta do cartão; nasce no código (null evita colisões na migração)
    card_token = models.UUIDField(null=True, blank=True, unique=True, editable=False)
    total_visits = models.IntegerField(default=0)
    total_spent = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    last_visit_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        unique_together = ("restaurant", "whatsapp")

    def __str__(self):
        return f"{self.name or 'Cliente'} - {self.whatsapp}"


class Order(models.Model):
    STATUS_CHOICES = [
        ("received", "Recebido"),
        ("preparing", "Em Preparação"),
        ("delivered", "Entregue"),
        ("cancelled", "Cancelado"),
    ]
    PAYMENT_STATUS = [
        ("pending", "Aguardando Pagamento"),
        ("paid", "Pago"),
        ("refunded", "Reembolsado"),
    ]

    restaurant = models.ForeignKey(Restaurant, on_delete=models.CASCADE)
    customer = models.ForeignKey(
        Customer, on_delete=models.SET_NULL, null=True, blank=True
    )
    order_code = models.CharField(max_length=50, unique=True, blank=True)
    table_number = models.CharField(max_length=10)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="received")
    payment_status = models.CharField(
        max_length=20, choices=PAYMENT_STATUS, default="pending"
    )
    total_amount = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    paid_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        indexes = [models.Index(fields=["restaurant", "created_at"])]

    def save(self, *args, **kwargs):
        if not self.order_code:
            self.order_code = f"{self.restaurant.prefix}-{uuid.uuid4().hex[:8].upper()}"
        super().save(*args, **kwargs)

    def __str__(self):
        return self.order_code


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    quantity = models.PositiveIntegerField()
    unit_price = models.DecimalField(max_digits=12, decimal_places=2)
    unit_cost = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    notes = models.CharField(max_length=200, blank=True, null=True)

    def __str__(self):
        return f"{self.quantity}x {self.product.name}"


class Expense(models.Model):
    restaurant = models.ForeignKey(
        Restaurant, on_delete=models.CASCADE, related_name="expenses"
    )
    description = models.CharField(max_length=255)
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    date = models.DateField()
    category = models.CharField(max_length=100, blank=True)

    def __str__(self):
        return f"{self.description} - {self.amount}"


class Redemption(models.Model):
    """Um prémio entregue. A unicidade impede entregar duas vezes."""

    customer = models.ForeignKey(Customer, on_delete=models.CASCADE, related_name="redemptions")
    kind = models.CharField(max_length=10, choices=[("welcome", "Café"), ("monthly", "Prémio do mês")])
    period = models.CharField(max_length=7)  # "once" ou "2026-12"
    redeemed_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("customer", "kind", "period")


class ActivationCode(models.Model):
    """Link de uso único: o dono escolhe a própria palavra-passe."""

    # só guardamos o hash: quem ler a base de dados não consegue usar o link
    code_hash = models.CharField(max_length=64, unique=True)
    restaurant = models.ForeignKey(Restaurant, on_delete=models.CASCADE)
    user = models.ForeignKey(  # preenchido = nova palavra-passe para esta conta
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.CASCADE, related_name="+"
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL, related_name="+"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()
    used_at = models.DateTimeField(null=True, blank=True)
