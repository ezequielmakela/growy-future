import { Ban, ChartColumn, CircleAlert, CircleCheck, Clock, Gauge, History, Hourglass, List, Plus, ReceiptText, Store, TrendingUp, Wallet, type LucideIcon } from "lucide-react";
import type { Tab } from "./types";

export interface SubItem {
  id: string;
  label: string;
  icon: LucideIcon;
}
export interface NavItem {
  id: Exclude<Tab, "settings">;
  label: string;
  icon: LucideIcon;
  children: SubItem[];
}

export const NAV: NavItem[] = [
  {
    id: "overview",
    label: "Dashboard",
    icon: ChartColumn,
    children: [
      { id: "resumo", label: "Resumo", icon: Gauge },
      { id: "evolucao", label: "Evolução mensal", icon: TrendingUp },
      { id: "atencao", label: "A precisar de ti", icon: CircleAlert },
    ],
  },
  {
    id: "clients",
    label: "Clientes",
    icon: Store,
    children: [
      { id: "all", label: "Todos", icon: List },
      { id: "active", label: "Activos", icon: CircleCheck },
      { id: "pending", label: "Pendentes", icon: Clock },
      { id: "expiring", label: "A expirar", icon: Hourglass },
      { id: "suspended", label: "Suspensos", icon: Ban },
    ],
  },
  {
    id: "payments",
    label: "Pagamentos",
    icon: Wallet,
    children: [
      { id: "history", label: "Histórico", icon: ReceiptText },
      { id: "new", label: "Registar", icon: Plus },
    ],
  },
  { id: "activity", label: "Actividade", icon: History, children: [] },
];
