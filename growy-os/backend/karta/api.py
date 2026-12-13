from ninja import NinjaAPI, Schema
from typing import List, Optional
from django.shortcuts import get_object_or_404
from django.utils import timezone
from .models import Restaurant, Product, Order, OrderItem, Customer

# csrf=False porque o Next.js vai comunicar via API sem cookies do Django
api = NinjaAPI()

# --- SCHEMAS (O Contrato de Dados) ---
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
    whatsapp: Optional[str] = None  # A isca do Volta (CRM)
    customer_name: Optional[str] = None

class OrderOut(Schema):
    order_code: str
    total_amount: float
    status: str

# --- ENDPOINTS ---

# 1. GET: O Frontend Next.js pede o menu
@api.get("/karta/{slug}", response=RestaurantOut)
def get_karta(request, slug: str):
    restaurant = get_object_or_404(Restaurant, slug=slug)
    # prefetch_related otimiza a query (evita 100 queries ao banco)
    return Restaurant.objects.prefetch_related('categories__products').get(slug=slug)

# 2. POST: O Frontend Next.js envia o pedido
@api.post("/karta/{slug}/order", response=OrderOut)
def create_order(request, slug: str, payload: OrderIn):
    restaurant = get_object_or_404(Restaurant, slug=slug)

    # Sénior: Nunca confiar no preço do frontend. Calculamos no backend.
    total_amount = 0
    order_items_to_create = []

    # Procura ou cria o cliente no Volta (CRM) se ele deixou o número
    customer = None
    if payload.whatsapp:
        customer, created = Customer.objects.get_or_create(
            restaurant=restaurant,
            whatsapp=payload.whatsapp,
            defaults={'name': payload.customer_name or 'Cliente Karta'}
        )
        customer.total_visits += 1
        customer.last_visit_at = timezone.now()
        customer.save()

    # Cria o Pedido em branco primeiro
    order = Order.objects.create(
        restaurant=restaurant,
        customer=customer,
        table_number=payload.table_number,
        status='received'
    )

    # Processa os itens
    for item in payload.items:
        product = get_object_or_404(Product, id=item.product_id, restaurant=restaurant)
        item_total = product.price * item.quantity
        total_amount += item_total

        order_items_to_create.append(
            OrderItem(
                order=order,
                product=product,
                quantity=item.quantity,
                unit_price=product.price,
                notes=item.notes
            )
        )

    # Bulk create é mais rápido que salvar um a um
    OrderItem.objects.bulk_create(order_items_to_create)

    # Atualiza o total do pedido
    order.total_amount = total_amount
    order.save()

    # Atualiza os gastos do cliente (LTV)
    if customer:
        customer.total_spent += total_amount
        customer.save()

    return order
