import { CalendarClock, ChartColumn, History, House, Lock, Plus, ReceiptText, Settings, Store, UserRound, Wallet, List, type LucideIcon } from "lucide-react";

export interface Leaf {
  href: string;
  label: string;
  icon: LucideIcon;
}
export interface Group {
  label: string;
  icon: LucideIcon;
  /* ou abre uma página, ou abre um submenu: nunca as duas coisas */
  href?: string;
  children?: Leaf[];
}

export const NAV: Group[] = [
  {
    label: "Início",
    icon: House,
    children: [
      { href: "/control", label: "Visão geral", icon: ChartColumn },
      { href: "/control/relatorios", label: "Relatórios", icon: ReceiptText },
    ],
  },
  {
    label: "Clientes",
    icon: Store,
    children: [
      { href: "/control/clientes", label: "Todos", icon: List },
      { href: "/control/clientes/renovacoes", label: "Renovações", icon: CalendarClock },
    ],
  },
  {
    label: "Pagamentos",
    icon: Wallet,
    children: [
      { href: "/control/pagamentos", label: "Histórico", icon: ReceiptText },
      { href: "/control/pagamentos/novo", label: "Registar", icon: Plus },
    ],
  },
  { label: "Actividade", icon: History, href: "/control/actividade" },
];

export const SETTINGS: Group = {
  label: "Definições",
  icon: Settings,
  children: [
    { href: "/control/definicoes", label: "Perfil", icon: UserRound },
    { href: "/control/definicoes/seguranca", label: "Segurança", icon: Lock },
  ],
};

/* o detalhe de um cliente pertence a "Todos" */
export function activeHref(pathname: string) {
  const all = [...NAV, SETTINGS].flatMap((g) => g.children ?? [{ href: g.href! }]).map((l) => l.href);
  if (all.includes(pathname)) return pathname;
  return pathname.startsWith("/control/clientes/") ? "/control/clientes" : pathname;
}
