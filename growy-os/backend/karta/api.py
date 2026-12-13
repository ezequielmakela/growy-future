from ninja import NinjaAPI, Schema
from typing import List, Optional
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.db import transaction
from django.db.models import Sum
from datetime import datetime, date
from .models import Restaurant, Product, Order, OrderItem, Customer, Category, Expense

api = NinjaAPI()

# --- SCHEMAS ---
class ProductOut(Schema):
    id: int
    name: str
    description: str
    price: float
    image_url: Optional[str] = None
    is_star: bool

class CategoryOut(Schema):
    id: int
    name: str
    products: List[ProductOut]

class RestaurantOut(Schema):
    name: str
    slug: str
    branding: dict
    categories: List[CategoryOut]

class OrderItemIn(Schema):
    product_id: int
    quantity: int
    notes: Optional[str] = None

class OrderIn(Schema):
    table_number: str
    items: List[OrderItemIn]
    whatsapp: Optional[str] = None
    customer_name: Optional[str] = None

class OrderCheckoutOut(Schema):
    order_code: str
    total_amount: float
    status: str

# KDS
class OrderKDSOut(Schema):
    id: int
    order_code: str
    table_number: str
    status: str
    payment_status: str
    total_amount: float
    created_at: datetime
    items: List[dict]

# --- ENDPOINTS KARTA ---
@api.get("/karta/{slug}", response=RestaurantOut)
def get_karta(request, slug: str):
    restaurant = get_object_or_404(Restaurant, slug=slug)
    return Restaurant.objects.prefetch_related('categories__products').get(slug=slug)

@api.post("/karta/{slug}/order", response=OrderCheckoutOut)
def create_order(request, slug: str, payload: OrderIn):
    restaurant = get_object_or_404(Restaurant, slug=slug)

    with transaction.atomic():
        total_amount = 0
        order_items = []
        customer = None

        if payload.whatsapp:
            customer, _ = Customer.objects.get_or_create(
                restaurant=restaurant, whatsapp=payload.whatsapp,
                defaults={'name': payload.customer_name or 'Cliente Karta'}
            )
            customer.last_visit_at = timezone.now()
            customer.save()

        order = Order.objects.create(
            restaurant=restaurant, customer=customer,
            table_number=payload.table_number, status='received', payment_status='pending'
        )

        for item in payload.items:
            product = get_object_or_404(Product, id=item.product_id, restaurant=restaurant)
            total_amount += (product.price * item.quantity)
            order_items.append(OrderItem(order=order, product=product, quantity=item.quantity, unit_price=product.price, notes=item.notes))

        OrderItem.objects.bulk_create(order_items)
        order.total_amount = total_amount
        order.save()
    return order

# --- ENDPOINTS KDS ---
@api.get("/kds/{slug}/orders", response=List[OrderKDSOut])
def get_active_orders(request, slug: str):
    restaurant = get_object_or_404(Restaurant, slug=slug)
    orders = Order.objects.filter(restaurant=restaurant, status__in=['received', 'preparing']).prefetch_related('items__product').order_by('created_at')
    return [{
        "id": o.id, "order_code": o.order_code, "table_number": o.table_number,
        "status": o.status, "payment_status": o.payment_status, "total_amount": o.total_amount,
        "created_at": o.created_at,
        "items": [{"id": i.id, "product_name": i.product.name, "quantity": i.quantity, "notes": i.notes} for i in o.items.all()]
    } for o in orders]

@api.patch("/kds/orders/{order_id}/status")
def update_order_status(request, order_id: int, payload: dict):
    order = get_object_or_404(Order, id=order_id)
    if payload.get('status') in ['preparing', 'delivered', 'cancelled']:
        order.status = payload['status']
        order.save()
    return {"success": True, "status": order.status}

@api.patch("/kds/orders/{order_id}/payment")
def update_order_payment(request, order_id: int, payload: dict):
    order = get_object_or_404(Order, id=order_id)
    if payload.get('payment_status') == 'paid' and order.payment_status != 'paid':
        with transaction.atomic():
            order.payment_status = 'paid'
            order.save()
            if order.customer:
                order.customer.total_visits += 1
                order.customer.total_spent += order.total_amount
                order.customer.save()
    return {"success": True, "payment_status": order.payment_status}
