import uuid

from django.conf import settings
from django.db import models
from django.utils import timezone


class Restaurant(models.Model):
    name = models.CharField(max_length=255)
    slug = models.SlugField(unique=True)
    prefix = models.CharField(max_length=5, default="GRW")
    branding = models.JSONField(default=dict, blank=True)
    whatsapp = models.CharField(max_length=30, blank=True)
    city = models.CharField(max_length=80, blank=True)

    is_demo = models.BooleanField(default=False, db_index=True)
    is_active = models.BooleanField(default=True)

    contract_started_at = models.DateTimeField(null=True, blank=True)
    contract_ends_at = models.DateTimeField(null=True, blank=True, db_index=True)
    access_status = models.CharField(
        max_length=20,
        default="pending",
        choices=[("pending", "Pendente"), ("active", "Ativo"), ("suspended", "Suspenso")],
        db_index=True,
    )
    owner_user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="owned_restaurants",
    )

    loyalty_goal = models.PositiveIntegerField(default=4)
    loyalty_reward = models.CharField(max_length=160, default="Café ou brinde na próxima visita")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class Membership(models.Model):
    class Role(models.TextChoices):
        OWNER = "owner", "Dono"
        MANAGER = "manager", "Gerente"
        KITCHEN = "kitchen", "Cozinha"

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="memberships")
    restaurant = models.ForeignKey(Restaurant, on_delete=models.CASCADE, related_name="memberships")
    role = models.CharField(max_length=10, choices=Role.choices)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["user", "restaurant"], name="uniq_user_restaurant")]

    def __str__(self):
        return f"{self.user} · {self.restaurant.slug} · {self.role}"


class ActivationCode(models.Model):
    restaurant = models.ForeignKey(Restaurant, on_delete=models.CASCADE, related_name="activation_codes")
    role = models.CharField(max_length=10, choices=Membership.Role.choices, default=Membership.Role.OWNER)
    code = models.CharField(max_length=80, unique=True)
    expires_at = models.DateTimeField()
    used_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)


class Payment(models.Model):
    METHOD_CHOICES = [
        ("wipay", "WiPay"),
        ("kursinha", "Kursinha"),
        ("transfer", "Transferência"),
        ("cash", "Numerário"),
    ]
    restaurant = models.ForeignKey(Restaurant, on_delete=models.CASCADE, related_name="payments")
    amount = models.DecimalField(max_digits=14, decimal_places=2)
    method = models.CharField(max_length=20, choices=METHOD_CHOICES)
    reference = models.CharField(max_length=120, blank=True)
    received_at = models.DateTimeField(db_index=True)
    extends_days = models.PositiveIntegerField(default=90)
    confirmed_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name="+")
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-received_at"]


class ControlAudit(models.Model):
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    action = models.CharField(max_length=40, db_index=True)
    restaurant = models.ForeignKey(Restaurant, on_delete=models.SET_NULL, null=True, related_name="audit_events")
    amount = models.DecimalField(max_digits=14, decimal_places=2, null=True, blank=True)
    when = models.DateTimeField(auto_now_add=True, db_index=True)
    notes = models.TextField(blank=True)

    class Meta:
        ordering = ["-when"]


class Category(models.Model):
    restaurant = models.ForeignKey(Restaurant, on_delete=models.CASCADE, related_name="categories")
    name = models.CharField(max_length=255)
    sort_order = models.IntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["sort_order"]


class Product(models.Model):
    restaurant = models.ForeignKey(Restaurant, on_delete=models.CASCADE)
    category = models.ForeignKey(Category, on_delete=models.CASCADE, related_name="products")
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    price = models.DecimalField(max_digits=12, decimal_places=2)
    cost_price = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    image_url = models.CharField(max_length=500, blank=True, null=True)
    is_star = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return self.name


class Customer(models.Model):
    restaurant = models.ForeignKey(Restaurant, on_delete=models.CASCADE)
    name = models.CharField(max_length=255, blank=True, null=True)
    whatsapp = models.CharField(max_length=20)
    consent_at = models.DateTimeField(null=True, blank=True)
    card_token = models.CharField(max_length=40, blank=True, null=True, unique=True)
    total_visits = models.IntegerField(default=0)
    total_spent = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    last_visit_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["restaurant", "whatsapp"], name="uniq_restaurant_whatsapp")]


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
    customer = models.ForeignKey(Customer, on_delete=models.SET_NULL, null=True, blank=True)
    order_code = models.CharField(max_length=50, unique=True, blank=True)
    table_number = models.CharField(max_length=10)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="received")
    payment_status = models.CharField(max_length=20, choices=PAYMENT_STATUS, default="pending", db_index=True)
    total_amount = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    paid_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        indexes = [models.Index(fields=["restaurant", "created_at"])]

    def save(self, *args, **kwargs):
        if not self.order_code:
            self.order_code = f"{self.restaurant.prefix}-{uuid.uuid4().hex[:8].upper()}"
        super().save(*args, **kwargs)


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    quantity = models.PositiveIntegerField()
    unit_price = models.DecimalField(max_digits=12, decimal_places=2)
    unit_cost = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    notes = models.CharField(max_length=200, blank=True, null=True)


class Expense(models.Model):
    restaurant = models.ForeignKey(Restaurant, on_delete=models.CASCADE, related_name="expenses")
    description = models.CharField(max_length=255)
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    date = models.DateField()
    category = models.CharField(max_length=100, blank=True)


class Redemption(models.Model):
    restaurant = models.ForeignKey(Restaurant, on_delete=models.CASCADE, related_name="redemptions")
    customer = models.ForeignKey(Customer, on_delete=models.CASCADE, related_name="redemptions")
    reward = models.CharField(max_length=160)
    created_at = models.DateTimeField(auto_now_add=True)
    redeemed_at = models.DateTimeField(null=True, blank=True)
