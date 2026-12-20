from django.contrib import admin
from .models import Restaurant, Category, Product, Customer, Order, OrderItem, Expense

admin.site.register(Restaurant)
admin.site.register(Category)
admin.site.register(Product)
admin.site.register(Customer)
admin.site.register(Order)
admin.site.register(OrderItem)
admin.site.register(Expense)
