from ninja import Router
from ninja.errors import HttpError
from ninja.throttling import AnonRateThrottle

from .. import services
from ..models import Category, Product, Restaurant
from ..schemas import OrderIn
from ..services import merge_branding, place_order, suggest_pair

router = Router()


@router.get("/{slug}")
def get_karta(request, slug: str):
    restaurant = Restaurant.objects.filter(slug=slug, is_active=True).first()
    if not restaurant:
        raise HttpError(404, "Menu indisponível.")
    if not restaurant.is_demo:
        st = services.contract_status(restaurant)
        if st not in ("active", "expiring", "grace"):
            raise HttpError(404, "Menu indisponível.")

    products = list(
        Product.objects.filter(
            restaurant=restaurant, is_active=True, category__is_active=True
        ).select_related("category")
    )

    def public(p):
        return {"id": p.id, "name": p.name, "price": float(p.price), "image_url": p.image_url}

    categories = []
    for cat in Category.objects.filter(restaurant=restaurant, is_active=True):
        items = []
        for p in products:
            if p.category_id != cat.id:
                continue
            pair = suggest_pair(p, products)
            items.append({
                **public(p),
                "description": p.description,
                "is_star": p.is_star,
                "suggested_pair": public(pair) if pair else None,
            })
        categories.append({"id": cat.id, "name": cat.name, "products": items})

    return {
        "name": restaurant.name,
        "slug": restaurant.slug,
        "branding": merge_branding(restaurant),
        "categories": categories,
    }


@router.post("/{slug}/order", throttle=[AnonRateThrottle("60/m")])
def create_order(request, slug: str, payload: OrderIn):
    restaurant = Restaurant.objects.filter(slug=slug, is_active=True).first()
    if not restaurant:
        raise HttpError(404, "Restaurante indisponível.")
    if not restaurant.is_demo:
        st = services.contract_status(restaurant)
        if st not in ("active", "expiring", "grace"):
            raise HttpError(404, "Restaurante indisponível.")
    order = place_order(restaurant, payload)
    return {"order_code": order.order_code}
