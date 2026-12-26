from datetime import datetime
from typing import List, Optional

from ninja import Schema


class LoginIn(Schema):
    username: str
    password: str


class RegisterIn(Schema):
    restaurant: str
    whatsapp: str
    username: str
    password: str


class RedeemIn(Schema):
    code: str
    username: str
    password: str


class OrderItemIn(Schema):
    product_id: int
    quantity: int
    notes: Optional[str] = None


class OrderIn(Schema):
    table_number: str
    items: List[OrderItemIn]
    whatsapp: Optional[str] = None
    customer_name: Optional[str] = None
    consent: bool = False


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


class TopProduct(Schema):
    name: str
    count: int


class DashboardStatsOut(Schema):
    total_orders_today: int
    revenue_today: float
    top_products: List[TopProduct]
    chart_data: List[dict]


class ExpenseIn(Schema):
    description: str
    amount: float
    date: str
    category: str = ""


# ----- Growy Control -----

class ControlPaymentIn(Schema):
    restaurant_slug: str
    amount: float
    method: str
    reference: str = ""
    received_at: Optional[datetime] = None
    extends_days: int = 90
    notes: str = ""


class ControlActivateIn(Schema):
    extends_days: int = 90
