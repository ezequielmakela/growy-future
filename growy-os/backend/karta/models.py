import uuid
from django.db import models


class Restaurant(models.Model):
    name = models.CharField(max_length=255)
    slug = models.SlugField(unique=True)
    prefix = models.CharField(max_length=5, default="GRW")
    branding = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


class Category(models.Model):
    restaurant = models.ForeignKey(
        Restaurant, on_delete=models.CASCADE, related_name="categories"
    )
    name = models.CharField(max_length=255)
    sort_order = models.IntegerField(default=0)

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
    cost_price = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    image_url = models.URLField(blank=True, null=True)
    is_star = models.BooleanField(default=False)

    def __str__(self):
        return self.name


class Customer(models.Model):
    restaurant = models.ForeignKey(Restaurant, on_delete=models.CASCADE)
    name = models.CharField(max_length=255, blank=True, null=True)
    whatsapp = models.CharField(max_length=20)
    total_visits = models.IntegerField(default=0)
    total_spent = models.DecimalField(max_digits=14, decimal_places=2, default=0.00)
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
    total_amount = models.DecimalField(max_digits=14, decimal_places=2, default=0.00)
    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        if not self.order_code:
            self.order_code = (
                f"{self.restaurant.prefix}-{str(uuid.uuid4()).split('-')[0].upper()}"
            )
        super().save(*args, **kwargs)

    def __str__(self):
        return self.order_code


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    quantity = models.IntegerField()
    unit_price = models.DecimalField(max_digits=12, decimal_places=2)
    unit_cost = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    notes = models.TextField(blank=True, null=True)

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
