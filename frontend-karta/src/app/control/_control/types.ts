export interface Overview {
  arrecadado_total: number;
  arrecadado_mes: number;
  ativos: number;
  a_expirar: number;
  expirados: number;
  suspensos: number;
  pendentes: number;
  em_tolerancia?: number;
}

export interface Client {
  slug: string;
  name: string;
  owner: string;
  whatsapp: string;
  contract_status: string;
  contract_ends_at: string | null;
  last_payment_at: string | null;
  last_payment_amount: number | null;
}

export interface PaymentEntry {
  id: number | string;
  restaurant_slug: string;
  restaurant_name: string;
  amount: number;
  method: string;
  reference: string;
  received_at: string | null;
  notes: string;
}

export interface AuditEvent {
  who: string;
  action: string;
  restaurant_slug: string;
  amount: number | null;
  when: string;
  notes: string;
}

export interface Profile {
  username: string;
  photo_url: string;
}

export type Tab =
  | "overview"
  | "clients"
  | "payments"
  | "activity"
  | "settings";

export type ContractAction =
  | "activate"
  | "suspend"
  | "reactivate";
