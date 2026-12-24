from django.contrib import admin

from .models import (
    Category, Customer, Expense, Membership, Order, OrderItem, Product, Restaurant,
)


@admin.register(Restaurant)
class RestaurantAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "is_demo", "created_at")
    prepopulated_fields = {"slug": ("name",)}


@admin.register(Membership)
class MembershipAdmin(admin.ModelAdmin):
    list_display = ("user", "restaurant", "role")
    list_filter = ("restaurant", "role")


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "restaurant", "sort_order", "is_active")
    list_filter = ("restaurant", "is_active")


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ("name", "restaurant", "price", "cost_price", "is_star", "is_active")
    list_filter = ("restaurant", "is_star", "is_active")
    search_fields = ("name",)


@admin.register(Customer)
class CustomerAdmin(admin.ModelAdmin):
    list_display = ("name", "whatsapp", "restaurant", "total_visits", "total_spent")
    list_filter = ("restaurant",)


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ("order_code", "restaurant", "status", "payment_status", "total_amount", "created_at")
    list_filter = ("restaurant", "status", "payment_status")
    inlines = [OrderItemInline]


@admin.register(Expense)
class ExpenseAdmin(admin.ModelAdmin):
    list_display = ("description", "restaurant", "amount", "date")
    list_filter = ("restaurant",)


from .models import Redemption  # noqa: E402

admin.site.register(Redemption)
