"""As únicas rotas abertas: ver o menu e fazer um pedido."""

from django.shortcuts import get_object_or_404
from ninja import Router
from ninja.throttling import AnonRateThrottle

from ..loyalty import ensure_token
from ..models import Category, Product, Restaurant
from ..schemas import OrderIn, RestaurantOut
from ..services import merge_branding, place_order, suggest_pair

router = Router()


@router.get("/{slug}", response=RestaurantOut)
def get_karta(request, slug: str):
    restaurant = get_object_or_404(Restaurant, slug=slug, is_active=True, approved=True)
    products = list(
        Product.objects.filter(
            restaurant=restaurant, is_active=True, category__is_active=True
        ).select_related("category")
    )

    def public(p):
        # o custo (CMV) nunca sai daqui
        return {"id": p.id, "name": p.name, "price": float(p.price), "image_url": p.image_url}

    categories = []
    for cat in Category.objects.filter(restaurant=restaurant, is_active=True):
        items = []
        for p in products:
            if p.category_id != cat.id:
                continue
            pair = suggest_pair(p, products)
            items.append(
                {
                    **public(p),
                    "description": p.description,
                    "is_star": p.is_star,
                    "suggested_pair": public(pair) if pair else None,
                }
            )
        categories.append({"id": cat.id, "name": cat.name, "products": items})

    return {
        "name": restaurant.name,
        "slug": restaurant.slug,
        "branding": merge_branding(restaurant),
        "categories": categories,
    }


# o Wi-Fi do restaurante partilha um IP, por isso o limite é folgado
@router.post("/{slug}/order", throttle=[AnonRateThrottle("30/m")])
def create_order(request, slug: str, payload: OrderIn):
    restaurant = get_object_or_404(Restaurant, slug=slug, is_active=True, approved=True)
    order = place_order(restaurant, payload)
    # só um cliente novo recebe o cartão: saber o número de alguém não dá acesso ao dele
    card = ensure_token(order.new_customer) if order.new_customer else None
    return {"order_code": order.order_code, "card": card}
