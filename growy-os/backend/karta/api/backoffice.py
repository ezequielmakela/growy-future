import os
import re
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
from PIL import Image, ImageOps

from ..access import item, panel
from ..models import Category, Order, OrderItem, Product
from ..schemas import BrandingIn, CategoryIn, DashboardStatsOut, ProductIn, ProductPatch
from ..security import MANAGE
from ..services import day_range, day_start, merge_branding

router = Router(auth=django_auth)

MAX_IMAGE = 4 * 1024 * 1024
MAX_PIXELS = 24_000_000
HEX = re.compile(r"^#[0-9a-fA-F]{6}$")
FORMATS = {"JPEG": ".jpg", "PNG": ".png", "WEBP": ".webp"}


def check_image_url(url):
    if url and not (url.startswith(f"{settings.MEDIA_URL}products/") or url.startswith("https://")):
        raise HttpError(400, "Endereço de imagem inválido.")


def check_product(data):
    if "name" in data and data["name"] is not None:
        data["name"] = data["name"].strip()
        if not data["name"]:
            raise HttpError(400, "O prato precisa de um nome.")
    if data.get("price") is not None and data["price"] <= 0:
        raise HttpError(400, "O preço tem de ser superior a zero.")
    if data.get("cost_price") is not None and data["cost_price"] < 0:
        raise HttpError(400, "O custo não pode ser negativo.")


@router.get("/{slug}/restaurant")
def get_restaurant(request, slug: str):
    r = panel(request, slug, MANAGE)
    return {"name": r.name, "slug": r.slug, "branding": merge_branding(r)}


@router.get("/{slug}/setup")
def setup_progress(request, slug: str):
    r = panel(request, slug, MANAGE)
    return {
        "name": r.name,
        "logo": bool((r.branding or {}).get("logo_url")),
        "dishes": Product.objects.filter(restaurant=r, is_active=True, category__is_active=True).count(),
        "demo": r.is_demo,
    }


@router.get("/{slug}/dashboard", response=DashboardStatsOut)
def dashboard(request, slug: str):
    restaurant = panel(request, slug, MANAGE)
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
    restaurant = panel(request, slug, MANAGE)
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
    restaurant = panel(request, slug, MANAGE, write=True)
    check_image_url(payload.image_url)
    data = payload.model_dump()
    check_product(data)
    category = category_of(restaurant, data.pop("category_id"))
    product = Product.objects.create(restaurant=restaurant, category=category, **data)
    return {"success": True, "id": product.id}


@router.patch("/products/{product_id}")
def update_product(request, product_id: int, payload: ProductPatch):
    product = item(request, Product, product_id, MANAGE, write=True)
    data = payload.model_dump(exclude_unset=True)
    check_image_url(data.get("image_url"))
    check_product(data)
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
    product = item(request, Product, product_id, MANAGE, write=True)
    product.is_active = False
    product.save(update_fields=["is_active"])
    return {"success": True}


@router.get("/{slug}/categories")
def list_categories(request, slug: str):
    restaurant = panel(request, slug, MANAGE)
    return [
        {"id": c.id, "name": c.name, "sort_order": c.sort_order}
        for c in restaurant.categories.filter(is_active=True)
    ]


@router.post("/{slug}/categories")
def create_category(request, slug: str, payload: CategoryIn):
    restaurant = panel(request, slug, MANAGE, write=True)
    c = Category.objects.create(restaurant=restaurant, **payload.model_dump())
    return {"success": True, "id": c.id}


@router.patch("/categories/{cat_id}")
def update_category(request, cat_id: int, payload: CategoryIn):
    c = item(request, Category, cat_id, MANAGE, write=True)
    c.name, c.sort_order = payload.name, payload.sort_order
    c.save()
    return {"success": True}


@router.delete("/categories/{cat_id}")
def delete_category(request, cat_id: int):
    c = item(request, Category, cat_id, MANAGE, write=True)
    c.is_active = False
    c.save(update_fields=["is_active"])
    c.products.update(is_active=False)
    return {"success": True}


@router.patch("/{slug}/branding")
def update_branding(request, slug: str, payload: BrandingIn):
    restaurant = panel(request, slug, MANAGE, write=True)
    data = payload.model_dump(exclude_unset=True)
    for key, value in data.items():
        if key.endswith("_color") and value and not HEX.match(value):
            raise HttpError(400, "Cor inválida.")
    logo = data.get("logo_url")
    if logo:
        check_image_url(logo)
    merged = {**merge_branding(restaurant), **{k: v for k, v in data.items() if v is not None}}
    restaurant.branding = merged
    restaurant.save(update_fields=["branding"])
    return {"success": True, "branding": restaurant.branding}


@router.post("/{slug}/upload-image")
def upload_image(request, slug: str, file: UploadedFile = File(...)):
    restaurant = panel(request, slug, MANAGE, write=True)
    if restaurant.is_demo:
        raise HttpError(403, "A demo não aceita ficheiros.")
    if file.size > MAX_IMAGE:
        raise HttpError(413, "Imagem acima de 4 MB.")
    # a imagem é desenhada de novo: saem os metadados (GPS) e qualquer conteúdo escondido
    try:
        source = Image.open(file)
        kind = source.format
        ext = FORMATS[kind]
        if source.width * source.height > MAX_PIXELS:
            raise ValueError
        image = ImageOps.exif_transpose(source)
        image.thumbnail((1600, 1600))
        if kind == "JPEG":
            image = image.convert("RGB")
        name = f"{restaurant.id}-{uuid.uuid4().hex}{ext}"
        path = os.path.join(settings.MEDIA_ROOT, "products", name)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        image.save(path, kind, quality=85)
    except Exception:
        raise HttpError(400, "Só JPG, PNG ou WebP.")
    return {"url": f"{settings.MEDIA_URL}products/{name}"}
