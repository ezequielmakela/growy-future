export interface SuggestedPair {
  id: number;
  name: string;
  price: number;
  image_url: string | null;
}

export interface Branding {
  primary_color?: string;
  background_color?: string;
  text_color?: string;
}

export interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  cost_price?: number;
  image_url: string | null;
  is_star: boolean;
  category_id?: number;
  category?: string;
  suggested_pair?: SuggestedPair | null;
}

export interface Category {
  id: number;
  name: string;
  products: Product[];
}

export interface Restaurant {
  id?: number;
  name: string;
  slug: string;
  branding?: Branding;
  categories: Category[];
}

export interface CartItem extends Product {
  quantity: number;
}

export interface CategorySimple {
  id: number;
  name: string;
  sort_order?: number;
}

export interface TopProduct {
  name: string;
  count: number;
}

export interface ChartPoint {
  name: string;
  vendas: number;
}

export interface AdminStats {
  total_orders_today: number;
  revenue_today: number;
  top_products: TopProduct[];
  chart_data: ChartPoint[];
}

export interface OrderItem {
  id: number;
  product_name: string;
  quantity: number;
  notes: string | null;
}

export interface Order {
  id: number;
  order_code: string;
  table_number: string;
  status: "received" | "preparing" | "delivered" | "cancelled" | string;
  payment_status: "pending" | "paid" | "refunded" | string;
  total_amount: number;
  created_at: string;
  items: OrderItem[];
}
