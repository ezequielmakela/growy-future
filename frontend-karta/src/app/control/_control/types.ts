export type Status = "active" | "expiring" | "grace" | "expired" | "suspended" | "pending";
export type Period = "today" | "month" | "30d" | "year" | "all";
export type ContractAction = "pilot" | "activate" | "suspend" | "reactivate";

export interface Client {
  slug: string;
  name: string;
  owner: string;
  whatsapp: string;
  city: string;
  created_at: string;
  contract_status: Status;
  contract_ends_at: string | null;
  access_status: string;
  last_payment_at: string | null;
  last_payment_amount: number | null;
  total_paid: number;
  payments_count: number;
  orders_30d: number;
  last_order_at: string | null;
  owner_login_at: string | null;
  dishes_without_cost: number;
  expenses_this_month: boolean;
}
export interface Payment {
  id: number;
  restaurant_slug: string;
  restaurant_name: string;
  amount: number;
  method: string;
  reference: string;
  received_at: string;
  extends_days: number;
  notes: string;
  by: string;
}
export interface AuditEvent {
  id: number;
  who: string;
  action: string;
  restaurant_slug: string;
  restaurant_name: string;
  amount: number | null;
  when: string;
  notes: string;
}
export interface ClientDetail extends Client {
  grace_until: string | null;
  products: number;
  payments: Payment[];
  history: AuditEvent[];
  team: { username: string; role: string; last_login: string | null }[];
}
export interface Metric {
  value: number;
  change: number | null;
}
export interface Point {
  date: string;
  value: number;
  previous: number | null;
  count: number;
  names: string[];
  future: boolean;
}
export interface Metrics {
  period: Period;
  granularity: "day" | "month";
  revenue: Metric;
  payments: Metric;
  new: Metric;
  renewals: Metric;
  mrr: number;
  churn: number;
  series: Point[];
}
export interface Reports {
  months: { date: string; value: number; count: number; new: number; renewals: number }[];
  methods: { method: string; value: number; count: number }[];
  statuses: Record<Status, number>;
  funnel: { registered: number; paid: number; access: number };
  total: number;
  ticket: number;
}
export interface Page<T> {
  items: T[];
  count: number;
  amount?: number;
  page: number;
  pages: number;
}
export interface Profile {
  username: string;
  photo_url: string;
}
