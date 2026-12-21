from ninja import NinjaAPI, Schema, File
from ninja.files import UploadedFile
from typing import List, Optional
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.db import transaction
from django.db.models import Sum, Q, F
from django.conf import settings
from datetime import timedelta
import os

from .models import Restaurant, Product, Order, OrderItem, Customer, Category, Expense

api = NinjaAPI()


class SuggestedPairOut(Schema):
    id: int
    name: str
    price: float
    image_url: Optional[str] = None


class ProductOut(Schema):
    id: int
    name: str
    description: str
    price: float
    image_url: Optional[str] = None
    is_star: bool
    suggested_pair: Optional[SuggestedPairOut] = None


class CategoryOut(Schema):
    id: int
    name: str
    products: List[ProductOut]


class RestaurantOut(Schema):
    name: str
    slug: str
    branding: dict
    categories: List[CategoryOut]


class RestaurantListOut(Schema):
    name: str
    slug: str
    branding: dict


class OrderItemIn(Schema):
    product_id: int
    quantity: int
    notes: Optional[str] = None


class OrderIn(Schema):
    table_number: str
    items: List[OrderItemIn]
    whatsapp: Optional[str] = None
    customer_name: Optional[str] = None


class TopProduct(Schema):
    name: str
    count: int


class DashboardStatsOut(Schema):
    total_orders_today: int
    revenue_today: float
    top_products: List[TopProduct]
    chart_data: List[dict]


class ProductIn(Schema):
    category_id: int
    name: str
    description: str = ""
    price: float
    cost_price: float = 0.0
    image_url: Optional[str] = None
    is_star: bool = False


class ProductPatch(Schema):
    name: Optional[str] = None
    description: Optional[str] = None
    price: Optional[float] = None
    cost_price: Optional[float] = None
    image_url: Optional[str] = None
    is_star: Optional[bool] = None
    category_id: Optional[int] = None


class CategoryIn(Schema):
    name: str
    sort_order: int = 0


class BrandingIn(Schema):
    primary_color: Optional[str] = None
    background_color: Optional[str] = None
    text_color: Optional[str] = None


class StatusIn(Schema):
    status: str


class PaymentIn(Schema):
    payment_status: str


PAIR_RULES = [
    (("pizza", "pizzas"), ["bebida", "bebidas", "sumo", "suco", "refrigerante"]),
    (
        ("hambur", "hambúrguer", "burger", "burgers"),
        ["bebida", "bebidas", "gasosa", "refrigerante"],
    ),
    (
        ("doce", "doces", "sobremesa", "sobremesas", "cinnabon", "bolo", "brownie"),
        ["café", "cafe", "cappuccino", "espresso"],
    ),
]


def suggest_pair(product, all_products):
    haystack = f"{(product.name or '').lower()} {(product.category.name or '').lower()}"
    for triggers, targets in PAIR_RULES:
        if any(t in haystack for t in triggers):
            for p in all_products:
                if p.id == product.id:
                    continue
                ph = f"{(p.name or '').lower()} {(p.category.name or '').lower()}"
                if any(t in ph for t in targets):
                    return p
    return None


def merge_branding(restaurant):
    branding = {
        "primary_color": "#b89a62",
        "background_color": "#f3f1eb",
        "text_color": "#101b30",
    }
    branding.update(restaurant.branding or {})
    return branding


@api.get("/restaurants", response=List[RestaurantListOut])
def list_restaurants(request):
    return [
        {"name": r.name, "slug": r.slug, "branding": merge_branding(r)}
        for r in Restaurant.objects.all().order_by("name")
    ]


@api.get("/karta/{slug}", response=RestaurantOut)
def get_karta(request, slug: str):
    restaurant = get_object_or_404(Restaurant, slug=slug)
    products = list(
        Product.objects.filter(restaurant=restaurant).select_related("category")
    )
    by_cat = {}
    for p in products:
        by_cat.setdefault(p.category_id, []).append(p)

    categories_out = []
    for cat in Category.objects.filter(restaurant=restaurant).order_by("sort_order"):
        items_out = []
        for p in by_cat.get(cat.id, []):
            pair = suggest_pair(p, products)
            items_out.append(
                {
                    "id": p.id,
                    "name": p.name,
                    "description": p.description,
                    "price": float(p.price),
                    "image_url": p.image_url,
                    "is_star": p.is_star,
                    "suggested_pair": (
                        {
                            "id": pair.id,
                            "name": pair.name,
                            "price": float(pair.price),
                            "image_url": pair.image_url,
                        }
                        if pair
                        else None
                    ),
                }
            )
        categories_out.append(
            {"id": cat.id, "name": cat.name, "products": items_out}
        )

    return {
        "name": restaurant.name,
        "slug": restaurant.slug,
        "branding": merge_branding(restaurant),
        "categories": categories_out,
    }


@api.post("/karta/{slug}/order")
def create_order(request, slug: str, payload: OrderIn):
    restaurant = get_object_or_404(Restaurant, slug=slug)
    if not payload.items:
        return {"error": "Pedido vazio."}

    with transaction.atomic():
        total_amount = 0
        customer = None
        if payload.whatsapp:
            customer, created = Customer.objects.get_or_create(
                restaurant=restaurant,
                whatsapp=payload.whatsapp,
                defaults={"name": payload.customer_name or "Cliente"},
            )
            if payload.customer_name:
                customer.name = payload.customer_name
            customer.last_visit_at = timezone.now()
            customer.save()

        order = Order.objects.create(
            restaurant=restaurant,
            customer=customer,
            table_number=payload.table_number,
            status="received",
        )

        for item in payload.items:
            product = get_object_or_404(
                Product, id=item.product_id, restaurant=restaurant
            )
            total_amount += product.price * item.quantity
            OrderItem.objects.create(
                order=order,
                product=product,
                quantity=item.quantity,
                unit_price=product.price,
                unit_cost=product.cost_price,
                notes=item.notes,
            )

        order.total_amount = total_amount
        order.save()

    return {"order_code": order.order_code}


@api.get("/kds/{slug}/orders")
def get_kds_orders(request, slug: str):
    restaurant = get_object_or_404(Restaurant, slug=slug)
    today = timezone.now().date()
    cutoff = timezone.now() - timedelta(hours=6)

    orders = (
        Order.objects.filter(restaurant=restaurant)
        .filter(
            Q(status__in=["received", "preparing"])
            | Q(status="delivered", created_at__gte=cutoff)
            | Q(payment_status="paid", created_at__date=today)
        )
        .exclude(status="cancelled")
        .exclude(payment_status="refunded")
        .prefetch_related("items__product")
        .order_by("created_at")
    )

    return [
        {
            "id": o.id,
            "order_code": o.order_code,
            "table_number": o.table_number,
            "status": o.status,
            "payment_status": o.payment_status,
            "total_amount": float(o.total_amount),
            "created_at": o.created_at.isoformat(),
            "items": [
                {
                    "id": i.id,
                    "product_name": i.product.name,
                    "quantity": i.quantity,
                    "notes": i.notes,
                }
                for i in o.items.all()
            ],
        }
        for o in orders
    ]


@api.patch("/kds/orders/{order_id}/status")
def update_order_status(request, order_id: int, payload: StatusIn):
    order = get_object_or_404(Order, id=order_id)
    if payload.status in ["received", "preparing", "delivered"]:
        order.status = payload.status
        order.save()
    return {"success": True, "status": order.status}


@api.patch("/kds/orders/{order_id}/payment")
def update_order_payment(request, order_id: int, payload: PaymentIn):
    order = get_object_or_404(Order, id=order_id)
    if payload.payment_status == "paid" and order.payment_status != "paid":
        with transaction.atomic():
            order.payment_status = "paid"
            if order.status in ["received", "preparing"]:
                order.status = "delivered"
            order.save()

            if order.customer:
                order.customer.total_visits += 1
                order.customer.total_spent += order.total_amount
                order.customer.save()

    return {
        "success": True,
        "payment_status": order.payment_status,
        "status": order.status,
    }


@api.patch("/kds/orders/{order_id}/refund")
def refund_order(request, order_id: int):
    order = get_object_or_404(Order, id=order_id)
    with transaction.atomic():
        if order.payment_status == "paid" and order.customer:
            c = order.customer
            c.total_visits = max(0, c.total_visits - 1)
            c.total_spent = max(0, c.total_spent - order.total_amount)
            c.save()
        order.payment_status = "refunded"
        order.status = "cancelled"
        order.save()
    return {"success": True}


@api.get("/admin/{slug}/restaurant")
def get_admin_restaurant(request, slug: str):
    r = get_object_or_404(Restaurant, slug=slug)
    return {"name": r.name, "slug": r.slug, "branding": merge_branding(r)}


@api.get("/admin/{slug}/dashboard", response=DashboardStatsOut)
def get_admin_dashboard(request, slug: str):
    restaurant = get_object_or_404(Restaurant, slug=slug)
    today = timezone.now().date()

    orders_today = (
        Order.objects.filter(restaurant=restaurant, created_at__date=today)
        .exclude(status="cancelled")
        .exclude(payment_status="refunded")
    )

    revenue_today = (
        orders_today.filter(payment_status="paid").aggregate(
            Sum("total_amount")
        )["total_amount__sum"]
        or 0
    )

    top_items = (
        OrderItem.objects.filter(order__in=orders_today)
        .values("product__name")
        .annotate(count=Sum("quantity"))
        .order_by("-count")[:3]
    )
    top_products = [
        {"name": i["product__name"], "count": i["count"]} for i in top_items
    ]

    chart_data = []
    for i in range(6, -1, -1):
        day = today - timedelta(days=i)
        rev = (
            Order.objects.filter(
                restaurant=restaurant,
                created_at__date=day,
                payment_status="paid",
            )
            .exclude(status="cancelled")
            .aggregate(Sum("total_amount"))["total_amount__sum"]
            or 0
        )
        chart_data.append({"name": day.strftime("%a"), "vendas": float(rev)})

    return {
        "total_orders_today": orders_today.count(),
        "revenue_today": float(revenue_today),
        "top_products": top_products,
        "chart_data": chart_data,
    }


@api.get("/admin/{slug}/products")
def list_admin_products(request, slug: str):
    restaurant = get_object_or_404(Restaurant, slug=slug)
    return [
        {
            "id": p.id,
            "name": p.name,
            "description": p.description,
            "price": float(p.price),
            "cost_price": float(p.cost_price),
            "is_star": p.is_star,
            "image_url": p.image_url,
            "category_id": p.category_id,
            "category": p.category.name,
        }
        for p in Product.objects.filter(restaurant=restaurant).select_related(
            "category"
        )
    ]


@api.post("/admin/{slug}/products")
def create_admin_product(request, slug: str, payload: ProductIn):
    restaurant = get_object_or_404(Restaurant, slug=slug)
    category = get_object_or_404(
        Category, id=payload.category_id, restaurant=restaurant
    )
    product = Product.objects.create(
        restaurant=restaurant,
        category=category,
        name=payload.name,
        description=payload.description,
        price=payload.price,
        cost_price=payload.cost_price,
        is_star=payload.is_star,
        image_url=payload.image_url,
    )
    return {"success": True, "id": product.id}


@api.patch("/admin/products/{product_id}")
def update_admin_product(request, product_id: int, payload: ProductPatch):
    product = get_object_or_404(Product, id=product_id)
    data = (
        payload.model_dump(exclude_unset=True)
        if hasattr(payload, "model_dump")
        else payload.dict(exclude_unset=True)
    )

    if "category_id" in data and data["category_id"]:
        cat = get_object_or_404(
            Category, id=data["category_id"], restaurant=product.restaurant
        )
        product.category = cat
        data.pop("category_id")

    for k, v in data.items():
        if v is not None:
            setattr(product, k, v)

    product.save()
    return {"success": True}


@api.delete("/admin/products/{product_id}")
def delete_admin_product(request, product_id: int):
    product = get_object_or_404(Product, id=product_id)
    product.delete()
    return {"success": True}


@api.get("/admin/{slug}/categories")
def list_admin_categories(request, slug: str):
    restaurant = get_object_or_404(Restaurant, slug=slug)
    return [
        {"id": c.id, "name": c.name, "sort_order": c.sort_order}
        for c in restaurant.categories.all()
    ]


@api.post("/admin/{slug}/categories")
def create_admin_category(request, slug: str, payload: CategoryIn):
    restaurant = get_object_or_404(Restaurant, slug=slug)
    c = Category.objects.create(
        restaurant=restaurant, name=payload.name, sort_order=payload.sort_order
    )
    return {"success": True, "id": c.id}


@api.patch("/admin/categories/{cat_id}")
def update_admin_category(request, cat_id: int, payload: CategoryIn):
    c = get_object_or_404(Category, id=cat_id)
    c.name = payload.name
    c.sort_order = payload.sort_order
    c.save()
    return {"success": True}


@api.delete("/admin/categories/{cat_id}")
def delete_admin_category(request, cat_id: int):
    c = get_object_or_404(Category, id=cat_id)
    c.delete()
    return {"success": True}


@api.patch("/admin/{slug}/branding")
def update_branding(request, slug: str, payload: BrandingIn):
    restaurant = get_object_or_404(Restaurant, slug=slug)
    branding = merge_branding(restaurant)
    if payload.primary_color:
        branding["primary_color"] = payload.primary_color
    if payload.background_color:
        branding["background_color"] = payload.background_color
    if payload.text_color:
        branding["text_color"] = payload.text_color
    restaurant.branding = branding
    restaurant.save()
    return {"success": True, "branding": branding}


@api.post("/admin/{slug}/upload-image")
def upload_image(request, slug: str, file: UploadedFile = File(...)):
    restaurant = get_object_or_404(Restaurant, slug=slug)
    if not (file.content_type or "").startswith("image/"):
        return {"error": "Só imagens são permitidas."}

    ext = os.path.splitext(file.name or "")[1].lower() or ".jpg"
    filename = f"{slug}-{restaurant.id}-{int(timezone.now().timestamp())}{ext}"
    media_path = os.path.join(settings.MEDIA_ROOT, "products", filename)
    os.makedirs(os.path.dirname(media_path), exist_ok=True)

    with open(media_path, "wb+") as f:
        for chunk in file.chunks():
            f.write(chunk)

    return {"url": f"{settings.MEDIA_URL}products/{filename}"}


@api.get("/konta/{slug}/profit")
def get_profit(request, slug: str):
    restaurant = get_object_or_404(Restaurant, slug=slug)
    paid_orders = Order.objects.filter(
        restaurant=restaurant, payment_status="paid"
    ).exclude(status="cancelled")

    revenue = (
        paid_orders.aggregate(Sum("total_amount"))["total_amount__sum"] or 0
    )
    cmv = (
        OrderItem.objects.filter(order__in=paid_orders).aggregate(
            cmv=Sum(F("quantity") * F("unit_cost"))
        )["cmv"]
        or 0
    )
    expenses = (
        Expense.objects.filter(restaurant=restaurant).aggregate(Sum("amount"))[
            "amount__sum"
        ]
        or 0
    )

    profit = float(revenue) - float(cmv) - float(expenses)
    margin = (profit / float(revenue) * 100) if revenue > 0 else 0

    return {
        "revenue": float(revenue),
        "cmv": float(cmv),
        "expenses": float(expenses),
        "profit": profit,
        "margin": round(margin, 1),
    }
