from django.contrib import admin
from .models import (
    ActivationCode, Category, Customer, Expense, Membership,
    Order, OrderItem, Product, Redemption, Restaurant,
)

admin.site.register(Restaurant)
admin.site.register(Membership)
admin.site.register(ActivationCode)
admin.site.register(Category)
admin.site.register(Product)
admin.site.register(Customer)
admin.site.register(Order)
admin.site.register(OrderItem)
admin.site.register(Expense)
admin.site.register(Redemption)
