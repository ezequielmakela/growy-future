import datetime
from typing import List, Literal, Optional

from ninja import Field, Schema

HEX = r"^#[0-9a-fA-F]{6}$"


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


class LoginIn(Schema):
    username: str = Field(..., min_length=1, max_length=150)
    password: str = Field(..., min_length=1, max_length=128)


class OrderItemIn(Schema):
    product_id: int
    quantity: int = Field(..., ge=1, le=50)
    notes: Optional[str] = Field(None, max_length=200)


class OrderIn(Schema):
    table_number: str = Field(..., min_length=1, max_length=10, pattern=r"^[0-9A-Za-z\- ]+$")
    items: List[OrderItemIn] = Field(..., min_length=1, max_length=30)
    whatsapp: Optional[str] = Field(None, pattern=r"^\+?[0-9 ]{9,18}$")
    customer_name: Optional[str] = Field(None, max_length=80)
    consent: bool = False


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
    name: str = Field(..., min_length=1, max_length=255)
    description: str = Field("", max_length=1000)
    price: float = Field(..., ge=0, le=100_000_000)
    cost_price: float = Field(0, ge=0, le=100_000_000)
    image_url: Optional[str] = Field(None, max_length=500)
    is_star: bool = False


class ProductPatch(Schema):
    category_id: Optional[int] = None
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=1000)
    price: Optional[float] = Field(None, ge=0, le=100_000_000)
    cost_price: Optional[float] = Field(None, ge=0, le=100_000_000)
    image_url: Optional[str] = Field(None, max_length=500)
    is_star: Optional[bool] = None


class CategoryIn(Schema):
    name: str = Field(..., min_length=1, max_length=255)
    sort_order: int = 0


class BrandingIn(Schema):
    primary_color: Optional[str] = Field(None, pattern=HEX)
    background_color: Optional[str] = Field(None, pattern=HEX)
    text_color: Optional[str] = Field(None, pattern=HEX)
    logo_url: Optional[str] = Field(None, max_length=500)


class StatusIn(Schema):
    status: Literal["received", "preparing", "delivered"]


class PaymentIn(Schema):
    payment_status: Literal["paid"]


class RedeemIn(Schema):
    kind: Literal["welcome", "monthly"]


class LoyaltyIn(Schema):
    goal: int = Field(..., ge=2, le=12)
    reward: str = Field(..., min_length=3, max_length=80)


class ExpenseIn(Schema):
    description: str = Field(..., min_length=1, max_length=255)
    amount: float = Field(..., gt=0, le=1_000_000_000)
    date: datetime.date
    category: str = Field("", max_length=100)


class CodeIn(Schema):
    code: str = Field(..., min_length=20, max_length=80)


class RedeemCodeIn(CodeIn):
    username: str = Field("", max_length=150)
    password: str = Field(..., min_length=1, max_length=128)


class RegisterIn(Schema):
    restaurant: str = Field(..., min_length=2, max_length=80)
    whatsapp: str = Field(..., pattern=r"^\+?[0-9 ]{9,18}$")
    username: str = Field(..., min_length=3, max_length=150)
    password: str = Field(..., min_length=1, max_length=128)


class NewRestaurantIn(Schema):
    name: str = Field(..., min_length=2, max_length=80)


class ActiveIn(Schema):
    active: bool
