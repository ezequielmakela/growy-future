import os
import uuid
from datetime import timedelta

from django.conf import settings
from django.db.models import Sum
from django.shortcuts import get_object_or_404
from django.utils import timezone
from ninja import File, Router
from ninja.errors import HttpError
from ninja.files import UploadedFile
from ninja.security import django_auth
from PIL import Image

from ..models import Category, Order, OrderItem, Product
from ..schemas import BrandingIn, CategoryIn, DashboardStatsOut, ProductIn, ProductPatch
from ..security import owned, restaurant_for
from ..services import day_range, day_start, merge_branding

router = Router(auth=django_auth)

MAX_IMAGE = 4 * 1024 * 1024
FORMATS = {"JPEG": ".jpg", "PNG": ".png", "WEBP": ".webp"}


def check_image_url(url):
    if url and not (url.startswith(f"{settings.MEDIA_URL}products/") or url.startswith("https://")):
        raise HttpError(400, "Endereço de imagem inválido.")


@router.get("/{slug}/restaurant")
def get_restaurant(request, slug: str):
    r = restaurant_for(request, slug)
    return {"name": r.name, "slug": r.slug, "branding": merge_branding(r)}


@router.get("/{slug}/setup")
def setup_progress(request, slug: str):
    """O que falta para o restaurante começar a vender."""
    r = restaurant_for(request, slug)
    return {
        "name": r.name,
        "logo": bool((r.branding or {}).get("logo_url")),
        "dishes": Product.objects.filter(restaurant=r, is_active=True, category__is_active=True).count(),
        "demo": r.is_demo,
    }


@router.get("/{slug}/dashboard", response=DashboardStatsOut)
def dashboard(request, slug: str):
    restaurant = restaurant_for(request, slug)
    orders_today = (
        Order.objects.filter(restaurant=restaurant, created_at__gte=day_start())
        .exclude(status="cancelled")
        .exclude(payment_status="refunded")
    )

    def total(qs):
        return float(qs.aggregate(t=Sum("total_amount"))["t"] or 0)

    top = (
        OrderItem.objects.filter(order__in=orders_today)
        .values("product__name")
        .annotate(count=Sum("quantity"))
        .order_by("-count")[:3]
    )

    chart = []
    today = timezone.localdate()
    for i in range(6, -1, -1):
        day = today - timedelta(days=i)
        start, end = day_range(day)
        paid = Order.objects.filter(
            restaurant=restaurant, payment_status="paid",
            created_at__gte=start, created_at__lt=end,
        )
        chart.append({"name": day.strftime("%d/%m"), "vendas": total(paid)})

    return {
        "total_orders_today": orders_today.count(),
        "revenue_today": total(orders_today.filter(payment_status="paid")),
        "top_products": [{"name": t["product__name"], "count": t["count"]} for t in top],
        "chart_data": chart,
    }


@router.get("/{slug}/products")
def list_products(request, slug: str):
    restaurant = restaurant_for(request, slug)
    qs = Product.objects.filter(restaurant=restaurant, is_active=True).select_related("category")
    return [
        {
            "id": p.id, "name": p.name, "description": p.description,
            "price": float(p.price), "cost_price": float(p.cost_price),
            "is_star": p.is_star, "image_url": p.image_url,
            "category_id": p.category_id, "category": p.category.name,
        }
        for p in qs
    ]


def category_of(restaurant, category_id):
    return get_object_or_404(Category, id=category_id, restaurant=restaurant, is_active=True)


@router.post("/{slug}/products")
def create_product(request, slug: str, payload: ProductIn):
    restaurant = restaurant_for(request, slug)
    check_image_url(payload.image_url)
    data = payload.dict()
    category = category_of(restaurant, data.pop("category_id"))
    product = Product.objects.create(restaurant=restaurant, category=category, **data)
    return {"success": True, "id": product.id}


@router.patch("/products/{product_id}")
def update_product(request, product_id: int, payload: ProductPatch):
    product = owned(request, Product, product_id)
    data = payload.dict(exclude_unset=True)
    check_image_url(data.get("image_url"))
    if data.get("category_id"):
        product.category = category_of(product.restaurant, data["category_id"])
    data.pop("category_id", None)
    for key, value in data.items():
        if value is not None:
            setattr(product, key, value)
    product.save()
    return {"success": True}


@router.delete("/products/{product_id}")
def delete_product(request, product_id: int):
    product = owned(request, Product, product_id)
    product.is_active = False  # as vendas antigas continuam no Konta
    product.save(update_fields=["is_active"])
    return {"success": True}


@router.get("/{slug}/categories")
def list_categories(request, slug: str):
    restaurant = restaurant_for(request, slug)
    return [
        {"id": c.id, "name": c.name, "sort_order": c.sort_order}
        for c in restaurant.categories.filter(is_active=True)
    ]


@router.post("/{slug}/categories")
def create_category(request, slug: str, payload: CategoryIn):
    restaurant = restaurant_for(request, slug)
    c = Category.objects.create(restaurant=restaurant, **payload.dict())
    return {"success": True, "id": c.id}


@router.patch("/categories/{cat_id}")
def update_category(request, cat_id: int, payload: CategoryIn):
    c = owned(request, Category, cat_id)
    c.name, c.sort_order = payload.name, payload.sort_order
    c.save()
    return {"success": True}


@router.delete("/categories/{cat_id}")
def delete_category(request, cat_id: int):
    c = owned(request, Category, cat_id)
    c.is_active = False
    c.save(update_fields=["is_active"])
    c.products.update(is_active=False)
    return {"success": True}


@router.patch("/{slug}/branding")
def update_branding(request, slug: str, payload: BrandingIn):
    restaurant = restaurant_for(request, slug)
    check_image_url(payload.logo_url)
    restaurant.branding = {**merge_branding(restaurant), **{k: v for k, v in payload.dict().items() if v}}
    restaurant.save(update_fields=["branding"])
    return {"success": True, "branding": restaurant.branding}


@router.post("/{slug}/upload-image")
def upload_image(request, slug: str, file: UploadedFile = File(...)):
    restaurant = restaurant_for(request, slug)
    if restaurant.is_demo:
        raise HttpError(403, "A demo não aceita ficheiros.")
    if file.size > MAX_IMAGE:
        raise HttpError(413, "Imagem acima de 4 MB.")
    # confirma o conteúdo real; o nome e o content-type podem mentir
    try:
        image = Image.open(file)
        image.verify()
        ext = FORMATS[image.format]
    except Exception:
        raise HttpError(400, "Só JPG, PNG ou WebP.")

    name = f"{restaurant.id}-{uuid.uuid4().hex}{ext}"
    path = os.path.join(settings.MEDIA_ROOT, "products", name)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    file.seek(0)
    with open(path, "wb") as out:
        for chunk in file.chunks():
            out.write(chunk)
    return {"url": f"{settings.MEDIA_URL}products/{name}"}
