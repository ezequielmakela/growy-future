"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  ArrowUpRight,
  Building2,
  CalendarDays,
  Check,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  ShieldOff,
  Sun,
  Wallet,
  X,
} from "lucide-react";

import { API } from "@/lib/api";
import { authFetch, setCsrf } from "@/lib/session";
import { cn } from "@/lib/utils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface Overview {
  arrecadado_total: number;
  arrecadado_mes: number;
  ativos: number;
  a_expirar: number;
  expirados: number;
  suspensos: number;
  pendentes: number;
}

interface Client {
  slug: string;
  name: string;
  owner: string;
  whatsapp: string;
  contract_status: string;
  contract_ends_at: string | null;
  last_payment_at: string | null;
  last_payment_amount: number | null;
}

interface AuditEvent {
  who: string;
  action: string;
  restaurant_slug: string;
  amount: number | null;
  when: string;
  notes: string;
}

type AuthState = "loading" | "login" | "ready";
type ContractAction = "suspend" | "reactivate";
type Notice = { tone: "success" | "error"; message: string } | null;
type Range = "7d" | "30d" | "90d";
type Tab = "overview" | "clients" | "payments" | "activity";

const money = new Intl.NumberFormat("pt-AO", {
  style: "currency",
  currency: "AOA",
  maximumFractionDigits: 0,
});
const compactMoney = new Intl.NumberFormat("pt-AO", {
  notation: "compact",
  maximumFractionDigits: 1,
});
const fmt = (value?: number | null) => money.format(value ?? 0);
const axisMoney = (value: number) =>
  value === 0 ? "0" : `${compactMoney.format(value)} Kz`;

const STATUS: Record<string, { label: string; emphasis: "gold" | "slate" | "ink" }> = {
  active: { label: "Activo", emphasis: "ink" },
  expiring: { label: "A expirar", emphasis: "gold" },
  grace: { label: "Em tolerância", emphasis: "gold" },
  expired: { label: "Expirado", emphasis: "slate" },
  suspended: { label: "Suspenso", emphasis: "slate" },
  pending: { label: "Pendente", emphasis: "gold" },
};

const FILTERS = [
  { value: "all", label: "Todos os estados" },
  { value: "active", label: "Activos" },
  { value: "expiring", label: "A expirar" },
  { value: "grace", label: "Em tolerância" },
  { value: "expired", label: "Expirados" },
  { value: "suspended", label: "Suspensos" },
  { value: "pending", label: "Pendentes" },
];

const TABS: { id: Tab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "overview", label: "Visão geral", icon: LayoutDashboard },
  { id: "clients", label: "Clientes", icon: Building2 },
  { id: "payments", label: "Pagamentos", icon: CreditCard },
  { id: "activity", label: "Actividade", icon: Activity },
];

function dateLabel(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("pt-AO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function dateTimeLabel(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("pt-AO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function StatusBadge({ status, dark = false }: { status: string; dark?: boolean }) {
  const item = STATUS[status] ?? STATUS.pending;
  const tone = {
    gold: dark
      ? "border-[#B89A62]/25 bg-[#B89A62]/[.10] text-[#D8C29B]"
      : "border-[#B89A62]/25 bg-[#B89A62]/[.09] text-[#806B43]",
    slate: dark
      ? "border-white/[.10] bg-white/[.045] text-[#B0B6BF]"
      : "border-[#8B9099]/20 bg-[#8B9099]/[.08] text-[#6F7580]",
    ink: dark
      ? "border-white/[.10] bg-white/[.055] text-[#E5E7E9]"
      : "border-[#080D16]/[.10] bg-[#080D16]/[.045] text-[#303846]",
  }[item.emphasis];
  const dot = item.emphasis === "gold" ? "bg-[#B89A62]" : item.emphasis === "ink" ? "bg-[#596273]" : "bg-[#8B9099]";

  return (
    <span className={cn("inline-flex h-[25px] items-center gap-2 rounded-full border px-2.5 text-[12px] font-medium", tone)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", dot)} />
      {item.label}
    </span>
  );
}

function GlassPanel({
  children,
  className,
  dark = false,
}: {
  children: ReactNode;
  className?: string;
  dark?: boolean;
}) {
  return (
    <section
      className={cn(
        "growy-glass-panel relative isolate overflow-hidden rounded-[24px] border backdrop-blur-2xl",
        dark
          ? "border-white/[.09] bg-[linear-gradient(145deg,rgba(21,30,43,.82),rgba(13,20,30,.76))] shadow-[0_1px_0_rgba(255,255,255,.055)_inset,0_2px_8px_rgba(0,0,0,.08),0_22px_48px_rgba(0,0,0,.14)]"
          : "border-white/90 bg-[linear-gradient(145deg,rgba(255,255,255,.78),rgba(255,255,255,.58))] shadow-[0_1px_0_rgba(255,255,255,.96)_inset,0_2px_8px_rgba(8,13,22,.018),0_20px_44px_rgba(8,13,22,.038)]",
        className,
      )}
    >
      {children}
    </section>
  );
}

function MetricTile({
  label,
  value,
  note,
  dark = false,
}: {
  label: string;
  value: string;
  note: string;
  dark?: boolean;
}) {
  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ duration: 0.18, ease: "easeOut" }}
      className={cn(
        "growy-metric-card min-h-[142px] rounded-[20px] border p-4 transition-[transform,background-color,border-color,box-shadow] duration-300 sm:p-5",
        dark
          ? "border-white/[.09] bg-[linear-gradient(145deg,rgba(255,255,255,.055),rgba(255,255,255,.022))] shadow-[0_1px_0_rgba(255,255,255,.045)_inset,0_12px_30px_rgba(0,0,0,.12)] hover:border-white/[.14] hover:bg-white/[.06]"
          : "border-white bg-[linear-gradient(145deg,rgba(255,255,255,.92),rgba(255,255,255,.66))] shadow-[0_1px_0_rgba(255,255,255,.98)_inset,0_2px_6px_rgba(8,13,22,.018),0_12px_30px_rgba(8,13,22,.032)] hover:border-white hover:shadow-[0_1px_1px_rgba(8,13,22,.025),0_18px_36px_rgba(8,13,22,.052)]",
      )}
    >
      <p className={cn("text-[13px] font-medium", dark ? "text-[#A6AFBA]" : "text-[#777E88]")}>{label}</p>
      <p className={cn("mt-6 text-[30px] font-semibold leading-none tracking-[-.06em] tabular-nums", dark ? "text-[#F3F1EB]" : "text-[#080D16]")}>{value}</p>
      <p className={cn("mt-2.5 text-[12px]", dark ? "text-[#788391]" : "text-[#969BA3]")}>{note}</p>
    </motion.div>
  );
}

function ChartTooltip({ active, payload, label, dark }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div
      className={cn(
        "min-w-[154px] rounded-[14px] border px-3.5 py-3 shadow-[0_14px_40px_rgba(8,13,22,.16)] backdrop-blur-2xl",
        dark ? "border-white/10 bg-[#111923]/90" : "border-white/90 bg-white/[.91]",
      )}
    >
      <p className={cn("text-[12px]", dark ? "text-[#A6AFBA]" : "text-[#858B95]")}>{label}</p>
      <div className="mt-1.5 flex items-center gap-2">
        <span className="h-1.5 w-1.5 rounded-full bg-[#B89A62]" />
        <p className={cn("text-[14px] font-semibold tracking-[-.025em] tabular-nums", dark ? "text-[#F3F1EB]" : "text-[#080D16]")}>{fmt(Number(payload[0].value))}</p>
      </div>
    </div>
  );
}

function EmptyState({
  title,
  description,
  dark = false,
  action,
}: {
  title: string;
  description: string;
  dark?: boolean;
  action?: ReactNode;
}) {
  return (
    <div className="flex min-h-[190px] flex-col items-center justify-center px-6 py-10 text-center">
      <div className={cn("flex h-11 w-11 items-center justify-center rounded-2xl border", dark ? "border-white/10 bg-white/[.045] text-[#AEB6C0]" : "border-[#8B9099]/15 bg-[#8B9099]/[.07] text-[#858C96]")}>
        <Activity className="h-[18px] w-[18px]" strokeWidth={1.7} />
      </div>
      <p className={cn("mt-4 text-[13px] font-semibold", dark ? "text-[#F3F1EB]" : "text-[#080D16]")}>{title}</p>
      <p className={cn("mt-1.5 max-w-[300px] text-[12px] leading-5", dark ? "text-[#8993A0]" : "text-[#8B9099]")}>{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export default function ControlPage() {
  const reduceMotion = useReducedMotion();
  const [authState, setAuthState] = useState<AuthState>("loading");
  const [meUsername, setMeUsername] = useState("");
  const [notStaff, setNotStaff] = useState(false);
  const [loginForm, setLoginForm] = useState({ username: "", password: "" });
  const [loginError, setLoginError] = useState("");
  const [loginBusy, setLoginBusy] = useState(false);

  const [overview, setOverview] = useState<Overview | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [audit, setAudit] = useState<AuditEvent[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [pageError, setPageError] = useState("");
  const [notice, setNotice] = useState<Notice>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [range, setRange] = useState<Range>("30d");
  const [tab, setTab] = useState<Tab>("overview");
  const [dark, setDark] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [paymentOpen, setPaymentOpen] = useState(false);
  const [payFor, setPayFor] = useState<Client | null>(null);
  const [paymentClientSlug, setPaymentClientSlug] = useState("");
  const [pay, setPay] = useState({ amount: "", method: "wipay", reference: "" });
  const [paymentBusy, setPaymentBusy] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  const [contractAction, setContractAction] = useState<{ client: Client; action: ContractAction } | null>(null);
  const [contractBusy, setContractBusy] = useState(false);

  const load = useCallback(async () => {
    setRefreshing(true);
    setPageError("");
    try {
      const [overviewRes, clientsRes, auditRes] = await Promise.all([
        authFetch("/api/control/overview"),
        authFetch("/api/control/clients"),
        authFetch("/api/control/audit?limit=200"),
      ]);

      if ([overviewRes, clientsRes, auditRes].some((response) => response.status === 401)) {
        setAuthState("login");
        throw new Error("A sessão terminou. Entra novamente para continuar.");
      }
      if (!overviewRes.ok || !clientsRes.ok || !auditRes.ok) {
        throw new Error("Não foi possível carregar todos os dados do Control.");
      }

      const [overviewData, clientsData, auditData] = await Promise.all([
        overviewRes.json() as Promise<Overview>,
        clientsRes.json() as Promise<Client[]>,
        auditRes.json() as Promise<AuditEvent[]>,
      ]);

      setOverview(overviewData);
      setClients(Array.isArray(clientsData) ? clientsData : []);
      setAudit(
        Array.isArray(auditData)
          ? [...auditData].sort((a, b) => new Date(b.when).getTime() - new Date(a.when).getTime())
          : [],
      );
      setUpdatedAt(new Date());
    } catch (error) {
      setPageError(error instanceof Error ? error.message : "Ocorreu um erro ao carregar os dados.");
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function checkSession() {
      try {
        const response = await fetch(`${API}/api/auth/me`, { credentials: "include" });
        if (!response.ok) {
          if (active) setAuthState("login");
          return;
        }
        const data = await response.json();
        if (!active) return;
        if (Boolean(data.is_ops || data.is_staff)) {
          setMeUsername(data.username || "");
          setNotStaff(false);
          setAuthState("ready");
          void load();
        } else {
          setNotStaff(true);
          setMeUsername(data.username || "");
          setAuthState("login");
        }
      } catch {
        if (active) setAuthState("login");
      }
    }

    void checkSession();
    return () => {
      active = false;
    };
  }, [load]);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(null), 5200);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const behavior = reduceMotion ? "auto" : "smooth";
    window.scrollTo({ top: 0, behavior });
  }, [tab, reduceMotion]);

  const filteredClients = useMemo(() => {
    const needle = search.trim().toLocaleLowerCase("pt-AO");
    return clients.filter((client) => {
      const matchesStatus = statusFilter === "all" || client.contract_status === statusFilter;
      const haystack = [client.name, client.slug, client.owner, client.whatsapp]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase("pt-AO");
      return matchesStatus && (!needle || haystack.includes(needle));
    });
  }, [clients, search, statusFilter]);

  // O endpoint de auditoria devolve no máximo 200 eventos; esta série é indicativa, não um livro financeiro completo.
  const chartData = useMemo(() => {
    const days = Number(range.replace("d", ""));
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - (days - 1));
    const buckets = new Map<string, number>();

    for (let index = 0; index < days; index += 1) {
      const date = new Date(start);
      date.setDate(start.getDate() + index);
      buckets.set(dateKey(date), 0);
    }

    audit.forEach((event) => {
      if (event.amount == null || !event.when) return;
      const date = new Date(event.when);
      if (Number.isNaN(date.getTime()) || date < start) return;
      const key = dateKey(date);
      if (buckets.has(key)) buckets.set(key, (buckets.get(key) ?? 0) + Number(event.amount));
    });

    return Array.from(buckets.entries()).map(([key, total]) => {
      const [year, month, day] = key.split("-").map(Number);
      return {
        date: key,
        label: new Intl.DateTimeFormat("pt-AO", { day: "2-digit", month: "short" }).format(
          new Date(year, month - 1, day),
        ),
        total,
      };
    });
  }, [audit, range]);

  const chartTotal = useMemo(
    () => chartData.reduce((sum, item) => sum + item.total, 0),
    [chartData],
  );
  const chartHasValues = chartData.some((item) => item.total > 0);
  const paymentEvents = useMemo(() => audit.filter((event) => event.amount != null), [audit]);
  const greeting = new Date().getHours() < 12 ? "Bom dia" : new Date().getHours() < 18 ? "Boa tarde" : "Boa noite";
  const formattedDate = new Intl.DateTimeFormat("pt-AO", {
    weekday: "long",
    day: "2-digit",
    month: "long",
  }).format(new Date());

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoginBusy(true);
    setLoginError("");
    try {
      const response = await fetch(`${API}/api/auth/login`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(loginForm),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.detail || "Utilizador ou palavra-passe incorrectos.");
      if (!Boolean(data.is_ops || data.is_staff)) {
        throw new Error("Esta conta não tem acesso ao Growy Control.");
      }
      setCsrf(data.csrf || "");
      setMeUsername(data.username || loginForm.username);
      setNotStaff(false);
      setAuthState("ready");
      await load();
    } catch (error) {
      setLoginError(error instanceof Error ? error.message : "Não foi possível iniciar sessão.");
    } finally {
      setLoginBusy(false);
    }
  }

  async function logout() {
    try {
      await authFetch("/api/auth/logout", { method: "POST" });
    } finally {
      setAuthState("login");
      setNotStaff(false);
      setMeUsername("");
      setLoginForm({ username: "", password: "" });
      setOverview(null);
      setClients([]);
      setAudit([]);
      setUpdatedAt(null);
      setNotice(null);
    }
  }

  function openPayment(client?: Client) {
    setPayFor(client ?? null);
    setPaymentClientSlug(client?.slug ?? "");
    setPay({ amount: "", method: "wipay", reference: "" });
    setPaymentError("");
    setPaymentOpen(true);
  }

  async function recordPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const targetClient = clients.find((client) => client.slug === paymentClientSlug);
    if (!targetClient) {
      setPaymentError("Selecciona o restaurante a que pertence este pagamento.");
      return;
    }
    const amount = Number(pay.amount);
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      setPaymentError("Indica um valor inteiro, válido e superior a zero.");
      return;
    }

    setPaymentBusy(true);
    setPaymentError("");
    try {
      const response = await authFetch("/api/control/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurant_slug: targetClient.slug,
          amount,
          method: pay.method,
          reference: pay.reference.trim(),
          extends_days: 90,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.detail || "Não foi possível registar o pagamento.");
      setPaymentOpen(false);
      setPayFor(null);
      setNotice({ tone: "success", message: `Pagamento registado para ${targetClient.name}. O contrato foi actualizado.` });
      await load();
    } catch (error) {
      setPaymentError(error instanceof Error ? error.message : "Ocorreu um erro ao registar o pagamento.");
    } finally {
      setPaymentBusy(false);
    }
  }

  async function runContractAction() {
    if (!contractAction) return;
    setContractBusy(true);
    try {
      const { client, action } = contractAction;
      const response = await authFetch(
        `/api/control/restaurants/${encodeURIComponent(client.slug)}/${action}`,
        { method: "POST" },
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.detail || "Não foi possível actualizar o contrato.");
      setContractAction(null);
      setNotice({
        tone: "success",
        message: action === "suspend" ? `Acesso de ${client.name} suspenso.` : `Acesso de ${client.name} reactivado.`,
      });
      await load();
    } catch (error) {
      setContractAction(null);
      setNotice({ tone: "error", message: error instanceof Error ? error.message : "Ocorreu um erro." });
    } finally {
      setContractBusy(false);
    }
  }

  const shell = dark ? "growy-app-shell bg-[#080D16] text-[#F3F1EB]" : "growy-app-shell bg-[#F3F1EB] text-[#080D16]";
  const muted = dark ? "text-[#8B9099]" : "text-[#858B95]";
  const line = dark ? "border-white/[.085]" : "border-[#080D16]/[.075]";
  const surface = dark ? "bg-[#111923]/90" : "bg-white/[.84]";
  const control = dark
    ? "border-white/[.10] bg-[#0C131D] text-[#F3F1EB] placeholder:text-[#737E8B]"
    : "border-[#080D16]/[.10] bg-white/[.72] text-[#080D16] placeholder:text-[#A0A5AD]";
  const buttonPrimary = dark
    ? "bg-[#B89A62] text-[#080D16] hover:bg-[#C5A875]"
    : "bg-[#080D16] text-[#F3F1EB] hover:bg-[#172131]";
  const pageTransition = reduceMotion
    ? { duration: 0 }
    : { duration: 0.22, ease: "easeOut" as const };

  if (authState === "loading") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F3F1EB] text-[13px] text-[#777E88]">
        <span className="mr-2 h-1.5 w-1.5 animate-pulse rounded-full bg-[#B89A62]" />
        A validar sessão
      </main>
    );
  }

  if (authState === "login") {
    return (
      <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#F3F1EB] px-5 py-12 text-[#080D16]">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={pageTransition}
          className="relative w-full max-w-[390px]"
        >
          <div className="mb-10 flex items-center justify-between">
            <Image src="/logo.jpg" alt="Growy" width={116} height={34} priority className="h-[27px] w-auto object-contain" />
            <span className="rounded-full border border-[#080D16]/[.08] bg-white/65 px-3 py-1.5 text-[11px] font-medium uppercase tracking-[.13em] text-[#777E88] backdrop-blur-xl">
              Espaço interno
            </span>
          </div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[.19em] text-[#9A8052]">Acesso reservado</p>
          <h1 className="text-[35px] font-semibold tracking-[-.065em]">Growy Control</h1>
          <p className="mt-2 text-[13px] leading-5 text-[#858B95]">Gestão interna de clientes, contratos e operações.</p>

          {notStaff && (
            <div className="mt-5 rounded-xl border border-[#B89A62]/25 bg-[#B89A62]/[.09] px-4 py-3 text-[12px] leading-5 text-[#77613B]">
              A sessão{meUsername ? ` de ${meUsername}` : " actual"} não tem permissões de equipa. Entra com uma conta Growy autorizada.
            </div>
          )}

          <form onSubmit={login} className="mt-7 space-y-4 rounded-[22px] border border-white/90 bg-white/[.78] p-6 shadow-[0_20px_60px_rgba(8,13,22,.07)] backdrop-blur-2xl">
            <div className="space-y-2">
              <Label htmlFor="username" className="text-[12px] font-medium text-[#626A76]">Utilizador</Label>
              <Input
                id="username"
                required
                autoCapitalize="none"
                autoComplete="username"
                value={loginForm.username}
                onChange={(event) => setLoginForm((value) => ({ ...value, username: event.target.value }))}
                className="h-11 rounded-xl border-[#080D16]/[.10] bg-white/75 text-[13px] focus-visible:ring-[#B89A62]/25"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-[12px] font-medium text-[#626A76]">Palavra-passe</Label>
              <Input
                id="password"
                required
                type="password"
                autoComplete="current-password"
                value={loginForm.password}
                onChange={(event) => setLoginForm((value) => ({ ...value, password: event.target.value }))}
                className="h-11 rounded-xl border-[#080D16]/[.10] bg-white/75 text-[13px] focus-visible:ring-[#B89A62]/25"
              />
            </div>
            {loginError && <p role="alert" className="text-[12px] leading-5 text-[#77613B]">{loginError}</p>}
            <Button type="submit" disabled={loginBusy} className="h-11 w-full rounded-xl bg-[#080D16] text-[13px] font-semibold text-[#F3F1EB] hover:bg-[#172131]">
              {loginBusy ? "A entrar…" : "Entrar no Control"}
            </Button>
          </form>
          <div className="mt-6 flex justify-between text-[11px] text-[#969BA3]">
            <Link href="/" className="transition-colors hover:text-[#080D16]">← Voltar à Growy</Link>
            <span>Ambiente privado</span>
          </div>
        </motion.div>
      </main>
    );
  }

  return (
    <main className={cn("min-h-screen transition-colors duration-300", shell)}>
      <div className="flex min-h-screen">
        {/* Sidebar: compacta por defeito; expande sobre o conteúdo, sem alterar o grid. */}
        <div className="relative sticky top-0 hidden h-screen w-[72px] shrink-0 md:block">
          <motion.aside
            initial={false}
            animate={{ width: 72 }}
            whileHover={{ width: 236 }}
            transition={{ type: "spring", stiffness: 360, damping: 36, mass: 0.72 }}
            className={cn(
              "group/sidebar absolute left-0 top-0 z-40 flex h-screen flex-col overflow-hidden border-r backdrop-blur-2xl",
              dark ? "border-white/[.08] bg-[#0B111B]/90" : "border-white/90 bg-[#F8F7F3]/90 shadow-[8px_0_30px_rgba(8,13,22,.025)]",
            )}
          >
            <div className={cn("flex h-[82px] min-w-[236px] items-center border-b", line)}>
              <div className="flex w-[72px] shrink-0 items-center justify-center">
                <Image src="/logo.jpg" alt="Growy" width={38} height={30} className="h-[28px] w-[38px] object-contain" />
              </div>
              <div className="flex min-w-0 items-center gap-3 opacity-0 transition-opacity duration-200 group-hover/sidebar:opacity-100">
                <Image src="/logo.jpg" alt="Growy" width={88} height={28} className="h-[24px] w-auto object-contain" />
                <span className={cn("whitespace-nowrap border-l pl-3 text-[11px] font-medium uppercase tracking-[.14em]", line, muted)}>Control</span>
              </div>
            </div>

            <div className="min-w-[236px] px-3 pt-7">
              <p className={cn("mb-3 pl-[13px] text-[11px] font-semibold uppercase tracking-[.17em] opacity-0 transition-opacity duration-200 group-hover/sidebar:opacity-100", muted)}>
                Workspace
              </p>
              <nav className="space-y-1" aria-label="Navegação principal">
                {TABS.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => { setTab(id); setSidebarOpen(false); }}
                    title={label}
                    aria-current={tab === id ? "page" : undefined}
                    className={cn(
                      "relative flex h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-[13px] font-medium transition-colors duration-200",
                      tab === id
                        ? dark
                          ? "bg-[#B89A62]/[.13] text-[#D7C29C]"
                          : "bg-[#B89A62]/[.12] text-[#76613E]"
                        : dark
                          ? "text-[#8B9099] hover:bg-white/[.045] hover:text-[#F3F1EB]"
                          : "text-[#7B828D] hover:bg-[#080D16]/[.04] hover:text-[#080D16]",
                    )}
                  >
                    {tab === id && <span className="absolute bottom-[10px] left-0 top-[10px] w-[2px] rounded-full bg-[#B89A62]" />}
                    <Icon className="h-[17px] w-[17px] shrink-0" strokeWidth={1.7} />
                    <span className="whitespace-nowrap opacity-0 transition-opacity duration-150 group-hover/sidebar:opacity-100">{label}</span>
                    {id === "clients" && (
                      <span className={cn("ml-auto text-[11px] opacity-0 group-hover/sidebar:opacity-100", muted)}>{clients.length}</span>
                    )}
                  </button>
                ))}
              </nav>
            </div>

            <div className={cn("mt-auto min-w-[236px] border-t p-3", line)}>
              <div className="flex h-11 items-center gap-3 rounded-xl px-2">
                <div className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold", dark ? "bg-white/[.07] text-[#D8C29B]" : "bg-[#B89A62]/[.13] text-[#806B43]")}>
                  {(meUsername || "G").slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1 opacity-0 transition-opacity duration-200 group-hover/sidebar:opacity-100">
                  <p className="truncate text-[12px] font-semibold">{meUsername || "Equipa Growy"}</p>
                  <p className={cn("text-[11px]", muted)}>Operações</p>
                </div>
                <button
                  type="button"
                  onClick={logout}
                  title="Terminar sessão"
                  className={cn("shrink-0 rounded-lg p-2 opacity-0 transition-opacity duration-200 group-hover/sidebar:opacity-100", muted, dark ? "hover:bg-white/[.07] hover:text-[#F3F1EB]" : "hover:bg-[#080D16]/[.05] hover:text-[#080D16]")}
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </motion.aside>
        </div>

        <div className="min-w-0 flex-1">
          <header
            className={cn(
              "sticky top-0 z-30 flex h-[72px] items-center justify-between border-b px-5 backdrop-blur-2xl sm:px-8 xl:px-10",
              line,
              dark ? "bg-[#080D16]/78" : "bg-[#F3F1EB]/78",
            )}
          >
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen((value) => !value)}
                className={cn("rounded-lg p-2 md:hidden", muted)}
                aria-label="Abrir navegação"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="md:hidden">
                <Image src="/logo.jpg" alt="Growy" width={78} height={22} className="h-4 w-auto object-contain" />
              </div>
              <div className="hidden h-9 w-9 items-center justify-center rounded-xl border md:flex" style={{ borderColor: dark ? "rgba(255,255,255,.09)" : "rgba(8,13,22,.08)", background: dark ? "rgba(255,255,255,.04)" : "rgba(255,255,255,.55)" }}>
                {(() => {
                  const CurrentIcon = TABS.find((item) => item.id === tab)?.icon ?? LayoutDashboard;
                  return <CurrentIcon className={cn("h-4 w-4", dark ? "text-[#B89A62]" : "text-[#7A828E")} strokeWidth={1.7} />;
                })()}
              </div>
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold tracking-[-.025em]">{TABS.find((item) => item.id === tab)?.label}</p>
                <p className={cn("mt-0.5 truncate text-[11px]", muted)}>Growy <span className="mx-1 opacity-40">/</span> Control</p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <div className={cn("hidden items-center gap-2 text-[11px] sm:flex", muted)} aria-live="polite">
                <span className={cn("h-1.5 w-1.5 rounded-full", refreshing ? "animate-pulse bg-[#B89A62]" : pageError ? "bg-[#8B9099]" : "bg-[#B89A62]")} />
                <span>{refreshing ? "A actualizar" : pageError ? "Verificar ligação" : "Sincronizado"}</span>
                {updatedAt && <span className="ml-1 opacity-60">· {new Intl.DateTimeFormat("pt-AO", { hour: "2-digit", minute: "2-digit" }).format(updatedAt)}</span>}
              </div>
              <span className={cn("hidden h-6 w-px sm:block", dark ? "bg-white/10" : "bg-[#080D16]/[.09]")} />
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setDark((value) => !value)}
                aria-label={dark ? "Mudar para tema claro" : "Mudar para tema escuro"}
                className={cn("h-9 w-9 rounded-xl", muted, dark ? "hover:bg-white/[.07] hover:text-[#F3F1EB]" : "hover:bg-white/70 hover:text-[#080D16]")}
              >
                {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </Button>
              <Button
                variant="outline"
                onClick={() => void load()}
                disabled={refreshing}
                className={cn("hidden h-9 gap-2 rounded-xl border px-3 text-[12px] shadow-none sm:flex", line, surface, muted)}
              >
                <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin")} />
                <span className="hidden sm:inline">Actualizar</span>
              </Button>
              <Button onClick={() => openPayment()} className={cn("h-9 gap-2 rounded-xl px-3.5 text-[12px] font-semibold shadow-none", buttonPrimary)}>
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Adicionar pagamento</span>
                <span className="sm:hidden">Adicionar</span>
              </Button>
            </div>
          </header>

          {/* Mobile navigation */}
          <AnimatePresence>
            {sidebarOpen && (
              <>
                <motion.button
                  type="button"
                  aria-label="Fechar navegação"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setSidebarOpen(false)}
                  className="fixed inset-0 z-40 bg-[#080D16]/25 backdrop-blur-[2px] md:hidden"
                />
                <motion.div
                  initial={{ x: -276 }}
                  animate={{ x: 0 }}
                  exit={{ x: -276 }}
                  transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 340, damping: 34 }}
                  className={cn("fixed inset-y-0 left-0 z-50 w-[276px] border-r p-5 shadow-[18px_0_50px_rgba(8,13,22,.12)] backdrop-blur-2xl md:hidden", surface, line)}
                >
                  <div className="mb-9 flex items-center justify-between">
                    <Image src="/logo.jpg" alt="Growy" width={108} height={32} className="h-6 w-auto object-contain" />
                    <button type="button" onClick={() => setSidebarOpen(false)} aria-label="Fechar menu" className={muted}><X className="h-4 w-4" /></button>
                  </div>
                  <p className={cn("mb-3 text-[11px] font-semibold uppercase tracking-[.16em]", muted)}>Workspace</p>
                  <nav className="space-y-1" aria-label="Navegação móvel">
                    {TABS.map(({ id, label, icon: Icon }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => { setTab(id); setSidebarOpen(false); }}
                        className={cn("flex h-11 w-full items-center gap-3 rounded-xl px-3 text-[13px] font-medium transition-colors", tab === id ? (dark ? "bg-[#B89A62]/[.13] text-[#D7C29C]" : "bg-[#B89A62]/[.12] text-[#76613E]") : (dark ? "text-[#9AA3AE] hover:bg-white/[.05]" : "text-[#777F8A] hover:bg-[#080D16]/[.04]"))}
                      >
                        <Icon className="h-4 w-4" strokeWidth={1.7} />{label}
                      </button>
                    ))}
                  </nav>
                  <div className={cn("absolute inset-x-5 bottom-5 border-t pt-4", line)}>
                    <p className="text-[13px] font-semibold">{meUsername || "Equipa Growy"}</p>
                    <button type="button" onClick={logout} className={cn("mt-3 flex items-center gap-2 text-[12px]", muted)}><LogOut className="h-3.5 w-3.5" />Terminar sessão</button>
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>

          <div className="mx-auto w-full max-w-[1460px] px-5 py-8 sm:px-9 sm:py-10 xl:px-12 xl:py-11">
            <AnimatePresence>
              {notice && (
                <motion.div
                  initial={reduceMotion ? false : { opacity: 0, y: -7 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -7 }}
                  transition={pageTransition}
                  className={cn(
                    "mb-6 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-[12px] backdrop-blur-xl",
                    notice.tone === "success"
                      ? dark ? "border-[#B89A62]/25 bg-[#B89A62]/[.10] text-[#D8C29B]" : "border-[#B89A62]/25 bg-[#B89A62]/[.09] text-[#76613E]"
                      : dark ? "border-white/[.12] bg-white/[.05] text-[#C2C8D0]" : "border-[#8B9099]/20 bg-white/[.7] text-[#69717D]",
                  )}
                >
                  <span className="flex items-center gap-2"><Check className="h-3.5 w-3.5" />{notice.message}</span>
                  <button type="button" onClick={() => setNotice(null)} aria-label="Fechar aviso" className="rounded-md p-1 opacity-70 transition-opacity hover:opacity-100"><X className="h-3.5 w-3.5" /></button>
                </motion.div>
              )}
            </AnimatePresence>

            {pageError && (
              <div role="alert" className={cn("mb-6 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-[12px]", dark ? "border-white/10 bg-white/[.045] text-[#C2C8D0]" : "border-[#8B9099]/20 bg-white/70 text-[#69717D]")}>
                <span>{pageError}</span>
                <button type="button" onClick={() => void load()} className="shrink-0 font-semibold underline underline-offset-2">Tentar novamente</button>
              </div>
            )}

            <AnimatePresence mode="wait">
              {tab === "overview" && (
                <motion.div
                  key="overview"
                  initial={reduceMotion ? false : { opacity: 0, y: 7 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? undefined : { opacity: 0, y: -4 }}
                  transition={pageTransition}
                >
                  <div className="mb-7 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
                    <div>
                      <p className="mb-2 text-[11px] font-semibold uppercase tracking-[.2em] text-[#9A8052]">Growy <span className="mx-1 text-[#8B9099]/60">/</span> Espaço interno</p>
                      <h1 className="text-[clamp(28px,3.2vw,38px)] font-semibold leading-[1.04] tracking-[-.065em]">{greeting}, {meUsername || "equipa"}.</h1>
                      <p className={cn("mt-2 text-[13px]", muted)}>O estado financeiro e operacional da carteira Growy.</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className={cn("flex h-9 items-center gap-2 rounded-xl border px-3 text-[11px] backdrop-blur-xl", dark ? "border-white/[.09] bg-white/[.045]" : "border-white/90 bg-white/[.64]", muted)}>
                        <CalendarDays className="h-3.5 w-3.5" />
                        <span className="capitalize">{formattedDate}</span>
                      </div>
                      <Button onClick={() => openPayment()} className={cn("h-9 gap-2 rounded-xl px-3.5 text-[12px] font-semibold", buttonPrimary)}>
                        <Plus className="h-3.5 w-3.5" />Adicionar pagamento
                      </Button>
                    </div>
                  </div>

                  <div className="mb-5 grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1.45fr)_minmax(340px,.95fr)]">
                    <motion.section
                      whileHover={reduceMotion ? undefined : { y: -2 }}
                      transition={{ duration: 0.2, ease: "easeOut" }}
                      className="growy-finance-card relative isolate flex min-h-[270px] flex-col justify-between overflow-hidden rounded-[24px] border border-white/[.12] bg-[linear-gradient(135deg,#172231_0%,#0D1520_48%,#080D16_100%)] p-6 text-[#F3F1EB] shadow-[0_1px_0_rgba(255,255,255,.10)_inset,0_22px_54px_rgba(8,13,22,.15)] sm:p-7"
                    >
                      <div className="pointer-events-none absolute inset-0 -z-10">
                        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#B89A62]/65 to-transparent" />
                        <div className="absolute inset-0 bg-[linear-gradient(112deg,rgba(255,255,255,.035),transparent_46%,rgba(184,154,98,.025))]" />
                        <div className="absolute right-[-70px] top-[-104px] h-[250px] w-[250px] rounded-full border border-white/[.055]" />
                        <div className="absolute right-[-25px] top-[-58px] h-[160px] w-[160px] rounded-full border border-white/[.045]" />
                      </div>
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2 text-[12px] font-medium text-[#C2C7CF]">
                            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/[.10] bg-white/[.055] backdrop-blur-xl">
                              <Wallet className="h-3.5 w-3.5 text-[#B89A62]" strokeWidth={1.7} />
                            </span>
                            Total recebido
                          </div>
                          <p className="mt-7 text-[clamp(31px,4.2vw,46px)] font-semibold leading-none tracking-[-.065em] tabular-nums">
                            {overview ? fmt(overview.arrecadado_total) : "—"}
                          </p>
                          <p className="mt-2 text-[11px] text-[#929AA6]">Pagamentos registados no Growy Control</p>
                        </div>
                        <span className="hidden items-center gap-2 rounded-full border border-white/[.10] bg-white/[.055] px-3 py-1.5 text-[11px] font-medium tracking-[.035em] text-[#D5D9DF] backdrop-blur-xl sm:inline-flex">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#B89A62]" />Registos confirmados
                        </span>
                      </div>
                      <div className="mt-8 flex flex-wrap items-end justify-between gap-5 border-t border-white/[.10] pt-4">
                        <div className="flex gap-8 sm:gap-11">
                          <div>
                            <p className="text-[11px] text-[#929AA6]">Recebido este mês</p>
                            <p className="mt-1.5 text-[16px] font-semibold tracking-[-.035em] tabular-nums">{overview ? fmt(overview.arrecadado_mes) : "—"}</p>
                          </div>
                          <div>
                            <p className="text-[11px] text-[#929AA6]">Clientes activos</p>
                            <p className="mt-1.5 text-[16px] font-semibold tracking-[-.035em] tabular-nums">{overview ? overview.ativos : "—"}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setTab("payments")}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/[.12] bg-white/[.055] px-3 py-2 text-[11px] font-medium text-[#E6E8EB] backdrop-blur-xl transition-colors hover:bg-white/[.10]"
                        >
                          Ver pagamentos <ArrowUpRight className="h-3 w-3" />
                        </button>
                      </div>
                    </motion.section>

                    <div className="grid grid-cols-2 gap-3">
                      <MetricTile label="A expirar" value={overview ? String(overview.a_expirar) : "—"} note="Contratos próximos do fim" dark={dark} />
                      <MetricTile label="Pendentes" value={overview ? String(overview.pendentes) : "—"} note="Aguardam activação" dark={dark} />
                      <MetricTile label="Expirados" value={overview ? String(overview.expirados) : "—"} note="Fora de validade" dark={dark} />
                      <MetricTile label="Suspensos" value={overview ? String(overview.suspensos) : "—"} note="Acesso bloqueado" dark={dark} />
                    </div>
                  </div>

                  <div className="mb-5 grid grid-cols-1 gap-3 2xl:grid-cols-[minmax(0,1.62fr)_minmax(300px,.78fr)]">
                    <GlassPanel dark={dark}>
                      <div className={cn("flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4 sm:px-6", line)}>
                        <div>
                          <p className={cn("text-[12px] font-medium", muted)}>Pagamentos registados</p>
                          <div className="mt-1.5 flex items-baseline gap-2.5">
                            <h2 className="text-[23px] font-semibold tracking-[-.055em] tabular-nums">{fmt(chartTotal)}</h2>
                            <span className={cn("text-[11px]", muted)}>no período seleccionado</span>
                          </div>
                        </div>
                        <div className={cn("flex rounded-[10px] border p-1", dark ? "border-white/[.07] bg-white/[.035]" : "border-[#080D16]/[.055] bg-[#080D16]/[.035]")}>
                          {(["7d", "30d", "90d"] as Range[]).map((item) => (
                            <button
                              key={item}
                              type="button"
                              onClick={() => setRange(item)}
                              aria-pressed={range === item}
                              className={cn(
                                "rounded-[7px] px-3 py-1.5 text-[11px] font-medium transition-all duration-200",
                                range === item
                                  ? dark
                                    ? "bg-white/[.11] text-[#F3F1EB] shadow-[0_1px_5px_rgba(0,0,0,.12)]"
                                    : "bg-white text-[#080D16] shadow-[0_1px_5px_rgba(8,13,22,.08)]"
                                  : muted,
                              )}
                            >
                              {item === "7d" ? "7 dias" : item === "30d" ? "30 dias" : "90 dias"}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="growy-chart-frame px-3 pb-5 pt-5 sm:px-5">
                        <div className="h-[300px] w-full">
                          {refreshing && !overview ? (
                            <div className="flex h-full items-center justify-center">
                              <span className={cn("h-5 w-5 animate-spin rounded-full border-2 border-current border-r-transparent", muted)} />
                              <span className={cn("ml-3 text-[12px]", muted)}>A carregar movimento…</span>
                            </div>
                          ) : chartHasValues ? (
                            <ResponsiveContainer width="100%" height="100%">
                              <AreaChart data={chartData} margin={{ top: 12, right: 10, left: 4, bottom: 0 }}>
                                <defs>
                                  <linearGradient id="growyRevenueFill" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor="#B89A62" stopOpacity={dark ? 0.25 : 0.20} />
                                    <stop offset="78%" stopColor="#B89A62" stopOpacity={dark ? 0.055 : 0.045} />
                                    <stop offset="100%" stopColor="#B89A62" stopOpacity={0} />
                                  </linearGradient>
                                </defs>
                                <CartesianGrid vertical={false} stroke={dark ? "rgba(243,241,235,.085)" : "rgba(8,13,22,.075)"} strokeDasharray="2 7" />
                                <XAxis
                                  dataKey="label"
                                  axisLine={false}
                                  tickLine={false}
                                  tick={{ fill: dark ? "#87919E" : "#959BA4", fontSize: 10 }}
                                  tickMargin={12}
                                  minTickGap={30}
                                />
                                <YAxis
                                  axisLine={false}
                                  tickLine={false}
                                  width={62}
                                  tick={{ fill: dark ? "#87919E" : "#959BA4", fontSize: 9 }}
                                  tickFormatter={axisMoney}
                                  tickMargin={8}
                                  domain={[0, "auto"]}
                                />
                                <Tooltip
                                  content={<ChartTooltip dark={dark} />}
                                  cursor={{ stroke: dark ? "rgba(184,154,98,.50)" : "rgba(184,154,98,.62)", strokeDasharray: "3 5", strokeWidth: 1 }}
                                />
                                <Area
                                  type="monotone"
                                  dataKey="total"
                                  stroke="#B89A62"
                                  strokeWidth={2.15}
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  fill="url(#growyRevenueFill)"
                                  activeDot={{ r: 4, fill: "#B89A62", stroke: dark ? "#111923" : "#FFFFFF", strokeWidth: 2.5 }}
                                  dot={false}
                                  isAnimationActive={!reduceMotion}
                                  animationDuration={800}
                                  animationEasing="ease-out"
                                />
                              </AreaChart>
                            </ResponsiveContainer>
                          ) : (
                            <div className="flex h-full flex-col items-center justify-center text-center">
                              <div className={cn("flex h-10 w-10 items-center justify-center rounded-xl border", dark ? "border-white/[.08] bg-white/[.04]" : "border-[#080D16]/[.06] bg-[#080D16]/[.035]")}>
                                <Activity className={cn("h-4 w-4", muted)} strokeWidth={1.6} />
                              </div>
                              <p className="mt-3 text-[13px] font-semibold">Sem movimento neste período</p>
                              <p className={cn("mt-1 max-w-[270px] text-[11px] leading-4", muted)}>Os pagamentos registados vão aparecer aqui à medida que forem confirmados.</p>
                              <Button onClick={() => openPayment()} className={cn("mt-3 h-8 rounded-lg px-3 text-[11px]", buttonPrimary)}>Adicionar pagamento</Button>
                            </div>
                          )}
                        </div>
                        <p className={cn("mt-1 px-2 text-[11px] leading-4", muted)}>Série baseada nos eventos com montante disponíveis na auditoria. Até 200 eventos por consulta.</p>
                      </div>
                    </GlassPanel>

                    <GlassPanel dark={dark}>
                      <div className={cn("border-b px-5 py-4", line)}>
                        <p className={cn("text-[12px] font-medium", muted)}>Carteira de clientes</p>
                        <div className="mt-1 flex items-baseline justify-between">
                          <h2 className="text-[27px] font-semibold tracking-[-.055em] tabular-nums">{clients.length}</h2>
                          <span className={cn("text-[11px]", muted)}>restaurantes</span>
                        </div>
                      </div>
                      <div className="space-y-[17px] px-5 py-5">
                        {[
                          { label: "Activos", value: overview?.ativos ?? 0, opacity: "opacity-100" },
                          { label: "A expirar", value: overview?.a_expirar ?? 0, opacity: "opacity-75" },
                          { label: "Pendentes", value: overview?.pendentes ?? 0, opacity: "opacity-60" },
                          { label: "Expirados", value: overview?.expirados ?? 0, opacity: "opacity-45" },
                          { label: "Suspensos", value: overview?.suspensos ?? 0, opacity: "opacity-30" },
                        ].map((item) => (
                          <div key={item.label}>
                            <div className="mb-1.5 flex items-center justify-between">
                              <span className={cn("text-[11px]", muted)}>{item.label}</span>
                              <span className="text-[12px] font-semibold tabular-nums">{item.value}</span>
                            </div>
                            <div className={cn("h-[5px] overflow-hidden rounded-full", dark ? "bg-white/[.07]" : "bg-[#080D16]/[.055]")}>
                              <motion.div
                                initial={reduceMotion ? false : { width: 0 }}
                                animate={{ width: `${clients.length ? Math.min(100, (item.value / clients.length) * 100) : 0}%` }}
                                transition={reduceMotion ? { duration: 0 } : { duration: 0.65, ease: "easeOut" }}
                                className={cn("h-full rounded-full bg-[#B89A62]", item.opacity)}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => setTab("clients")}
                        className={cn("flex w-full items-center justify-between border-t px-5 py-3.5 text-[11px] font-semibold transition-colors", line, dark ? "text-[#D1BE9C] hover:bg-white/[.03]" : "text-[#806B43] hover:bg-[#B89A62]/[.045]")}
                      >
                        Abrir carteira <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </GlassPanel>
                  </div>

                  <div className="grid grid-cols-1 gap-3 2xl:grid-cols-[minmax(0,1.2fr)_minmax(320px,.8fr)]">
                    <GlassPanel dark={dark}>
                      <div className={cn("flex items-center justify-between border-b px-5 py-4", line)}>
                        <div>
                          <h3 className="text-[13px] font-semibold">Contas que precisam de atenção</h3>
                          <p className={cn("mt-1 text-[11px]", muted)}>Contratos fora do estado activo.</p>
                        </div>
                        <button type="button" onClick={() => { setStatusFilter("all"); setTab("clients"); }} className={cn("text-[11px] font-semibold", dark ? "text-[#D1BE9C]" : "text-[#806B43]")}>
                          Ver carteira <ArrowUpRight className="ml-1 inline h-3 w-3" />
                        </button>
                      </div>
                      <div className="divide-y" style={{ borderColor: dark ? "rgba(255,255,255,.07)" : "rgba(8,13,22,.065)" }}>
                        {clients.filter((client) => client.contract_status !== "active").slice(0, 5).map((client) => (
                          <div key={client.slug} className="flex items-center justify-between gap-3 px-5 py-3.5">
                            <div className="min-w-0">
                              <p className="truncate text-[12px] font-semibold">{client.name}</p>
                              <p className={cn("mt-1 truncate text-[11px]", muted)}>{client.owner || client.slug}</p>
                            </div>
                            <div className="flex shrink-0 items-center gap-3">
                              <StatusBadge status={client.contract_status} dark={dark} />
                              <span className={cn("hidden text-[11px] sm:block", muted)}>{dateLabel(client.contract_ends_at)}</span>
                            </div>
                          </div>
                        ))}
                        {clients.length > 0 && clients.every((client) => client.contract_status === "active") && (
                          <p className={cn("px-5 py-8 text-center text-[12px]", muted)}>Todos os contratos estão activos.</p>
                        )}
                        {clients.length === 0 && <p className={cn("px-5 py-8 text-center text-[12px]", muted)}>Ainda não existem clientes registados.</p>}
                      </div>
                    </GlassPanel>

                    <GlassPanel dark={dark}>
                      <div className={cn("flex items-center justify-between border-b px-5 py-4", line)}>
                        <div>
                          <h3 className="text-[13px] font-semibold">Últimas operações</h3>
                          <p className={cn("mt-1 text-[11px]", muted)}>Actividade recente da equipa.</p>
                        </div>
                        <Activity className={cn("h-3.5 w-3.5", muted)} strokeWidth={1.7} />
                      </div>
                      <div className="divide-y" style={{ borderColor: dark ? "rgba(255,255,255,.07)" : "rgba(8,13,22,.065)" }}>
                        {audit.slice(0, 5).map((event, index) => (
                          <div key={`${event.when}-${index}`} className="flex items-start gap-2.5 px-5 py-3.5">
                            <span className={cn("mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border", dark ? "border-white/[.08] bg-white/[.035]" : "border-[#080D16]/[.06] bg-[#080D16]/[.025]")}>
                              <Activity className={cn("h-3 w-3", muted)} strokeWidth={1.7} />
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[11px]"><span className="font-semibold">{event.who}</span><span className={cn("mx-1.5", muted)}>·</span><span className={muted}>{event.action}</span></p>
                              <p className={cn("mt-1 text-[11px]", muted)}>{event.restaurant_slug || "Operação interna"} · {dateTimeLabel(event.when)}</p>
                            </div>
                            {event.amount != null && <span className="shrink-0 text-[11px] font-semibold tabular-nums">{fmt(event.amount)}</span>}
                          </div>
                        ))}
                        {audit.length === 0 && <p className={cn("px-5 py-8 text-center text-[12px]", muted)}>Sem actividade registada.</p>}
                      </div>
                      <button type="button" onClick={() => setTab("activity")} className={cn("flex w-full items-center justify-between border-t px-5 py-3.5 text-[11px] font-semibold", line, dark ? "text-[#D1BE9C]" : "text-[#806B43]")}>
                        Ver actividade completa <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </GlassPanel>
                  </div>
                </motion.div>
              )}

              {tab === "clients" && (
                <motion.div
                  key="clients"
                  initial={reduceMotion ? false : { opacity: 0, y: 7 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? undefined : { opacity: 0, y: -4 }}
                  transition={pageTransition}
                >
                  <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                    <div>
                      <p className="mb-2 text-[11px] font-semibold uppercase tracking-[.19em] text-[#9A8052]">Gestão de clientes</p>
                      <h1 className="text-[clamp(29px,3.8vw,40px)] font-semibold tracking-[-.065em]">Clientes</h1>
                      <p className={cn("mt-2 text-[13px]", muted)}>Carteira de restaurantes, estado dos contratos e gestão de acesso.</p>
                    </div>
                    <Button onClick={() => openPayment()} className={cn("h-9 gap-2 self-start rounded-xl px-3.5 text-[12px] font-semibold", buttonPrimary)}>
                      <Plus className="h-3.5 w-3.5" />Registar pagamento
                    </Button>
                  </div>

                  <GlassPanel dark={dark}>
                    <div className={cn("flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5", line)}>
                      <div className="relative w-full sm:max-w-[310px]">
                        <Search className={cn("absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2", muted)} />
                        <Input
                          value={search}
                          onChange={(event) => setSearch(event.target.value)}
                          placeholder="Pesquisar restaurante, responsável…"
                          aria-label="Pesquisar clientes"
                          className={cn("h-10 rounded-xl pl-9 text-[12px] shadow-none focus-visible:ring-[#B89A62]/25", control)}
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={cn("hidden text-[11px] sm:inline", muted)}>Filtrar por</span>
                        <Select value={statusFilter} onValueChange={setStatusFilter}>
                          <SelectTrigger className={cn("h-10 w-full rounded-xl text-[12px] shadow-none sm:w-[180px]", control)}>
                            <SelectValue placeholder="Estado do contrato" />
                          </SelectTrigger>
                          <SelectContent className={dark ? "border-white/10 bg-[#111923] text-[#F3F1EB]" : "border-[#080D16]/10 bg-white text-[#080D16]"}>
                            {FILTERS.map((filter) => <SelectItem key={filter.value} value={filter.value} className="text-[12px]">{filter.label}</SelectItem>)}
                          </SelectContent>
                        </Select>
                        <span className={cn("hidden whitespace-nowrap text-[11px] sm:inline", muted)}>{filteredClients.length} resultados</span>
                      </div>
                    </div>

                    {filteredClients.length ? (
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[850px] text-left">
                          <thead className={cn("text-[11px] font-semibold uppercase tracking-[.13em]", dark ? "bg-white/[.025] text-[#8993A0]" : "bg-[#080D16]/[.018] text-[#9299A2]")}>
                            <tr>
                              <th className="px-5 py-3.5">Restaurante</th>
                              <th className="px-4 py-3.5">Responsável</th>
                              <th className="px-4 py-3.5">Contrato</th>
                              <th className="px-4 py-3.5">Último pagamento</th>
                              <th className="px-4 py-3.5">Termina em</th>
                              <th className="px-5 py-3.5 text-right">Acções</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredClients.map((client) => (
                              <tr key={client.slug} className={cn("border-t transition-colors", line, dark ? "hover:bg-white/[.025]" : "hover:bg-white/65")}>
                                <td className="px-5 py-4">
                                  <p className="text-[12px] font-semibold">{client.name}</p>
                                  <p className={cn("mt-1 font-mono text-[11px]", muted)}>{client.slug}</p>
                                </td>
                                <td className="px-4 py-4">
                                  <p className="text-[12px]">{client.owner || "—"}</p>
                                  <p className={cn("mt-1 text-[11px]", muted)}>{client.whatsapp || "Sem contacto"}</p>
                                </td>
                                <td className="px-4 py-4"><StatusBadge status={client.contract_status} dark={dark} /></td>
                                <td className="px-4 py-4">
                                  <p className="text-[12px] font-medium tabular-nums">{client.last_payment_amount != null ? fmt(client.last_payment_amount) : "—"}</p>
                                  <p className={cn("mt-1 text-[11px]", muted)}>{dateLabel(client.last_payment_at)}</p>
                                </td>
                                <td className={cn("px-4 py-4 text-[12px]", muted)}>{dateLabel(client.contract_ends_at)}</td>
                                <td className="px-5 py-4 text-right">
                                  <div className="inline-flex items-center gap-1.5">
                                    <Button
                                      onClick={() => openPayment(client)}
                                      variant="outline"
                                      className={cn("h-8 rounded-lg border px-2.5 text-[11px] shadow-none", line, dark ? "bg-transparent text-[#D1BE9C] hover:bg-white/[.05]" : "bg-white/75 text-[#74603F] hover:bg-white")}
                                    >
                                      <Plus className="mr-1 h-3 w-3" />Pagamento
                                    </Button>
                                    <details className="group relative">
                                      <summary className={cn("flex h-8 w-8 cursor-pointer list-none items-center justify-center rounded-lg transition-colors [&::-webkit-details-marker]:hidden", muted, dark ? "hover:bg-white/[.07]" : "hover:bg-[#080D16]/[.05]")} aria-label={`Mais acções para ${client.name}`}>
                                        <MoreHorizontal className="h-4 w-4" />
                                      </summary>
                                      <div className={cn("absolute right-0 top-9 z-20 w-44 rounded-xl border p-1 text-left shadow-[0_14px_40px_rgba(8,13,22,.15)] backdrop-blur-2xl", dark ? "border-white/10 bg-[#111923]/95" : "border-white bg-white/95")}>
                                        <button
                                          type="button"
                                          onClick={(event) => {
                                            const details = event.currentTarget.closest("details");
                                            if (details) details.open = false;
                                            setContractAction({ client, action: client.contract_status === "suspended" ? "reactivate" : "suspend" });
                                          }}
                                          className={cn("flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-[12px] transition-colors", dark ? "text-[#D8DDE4] hover:bg-white/[.06]" : "text-[#4D5663] hover:bg-[#080D16]/[.045]")}
                                        >
                                          {client.contract_status === "suspended" ? <ShieldCheck className="h-3.5 w-3.5" /> : <ShieldOff className="h-3.5 w-3.5" />}
                                          {client.contract_status === "suspended" ? "Reactivar acesso" : "Suspender acesso"}
                                        </button>
                                      </div>
                                    </details>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <EmptyState
                        dark={dark}
                        title={clients.length ? "Nenhum resultado" : "Ainda sem clientes"}
                        description={clients.length ? "Ajusta a pesquisa ou o estado seleccionado para encontrar clientes." : "Os restaurantes registados no Growy Control vão aparecer nesta carteira."}
                        action={clients.length ? undefined : <Button onClick={() => void load()} variant="outline" className={cn("h-8 rounded-lg border px-3 text-[11px]", line, surface)}>Actualizar carteira</Button>}
                      />
                    )}

                    <div className={cn("flex flex-wrap items-center justify-between gap-2 border-t px-5 py-3 text-[11px]", line, muted)}>
                      <span>A mostrar {filteredClients.length} de {clients.length} clientes</span>
                      <span>Dados sincronizados com Growy Control</span>
                    </div>
                  </GlassPanel>
                </motion.div>
              )}

              {tab === "payments" && (
                <motion.div
                  key="payments"
                  initial={reduceMotion ? false : { opacity: 0, y: 7 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? undefined : { opacity: 0, y: -4 }}
                  transition={pageTransition}
                >
                  <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                    <div>
                      <p className="mb-2 text-[11px] font-semibold uppercase tracking-[.19em] text-[#9A8052]">Receita & pagamentos</p>
                      <h1 className="text-[clamp(29px,3.8vw,40px)] font-semibold tracking-[-.065em]">Pagamentos</h1>
                      <p className={cn("mt-2 text-[13px]", muted)}>Registos de pagamentos confirmados e evolução de recebimentos.</p>
                    </div>
                    <Button onClick={() => openPayment()} className={cn("h-9 gap-2 self-start rounded-xl px-3.5 text-[12px] font-semibold", buttonPrimary)}>
                      <Plus className="h-3.5 w-3.5" />Novo pagamento
                    </Button>
                  </div>

                  <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <MetricTile label="Total recebido" value={overview ? fmt(overview.arrecadado_total) : "—"} note="Acumulado de pagamentos registados" dark={dark} />
                    <MetricTile label="Recebido este mês" value={overview ? fmt(overview.arrecadado_mes) : "—"} note="Entradas no mês actual" dark={dark} />
                    <MetricTile label="Registos disponíveis" value={String(paymentEvents.length)} note="Eventos com montante na auditoria" dark={dark} />
                  </div>

                  <GlassPanel dark={dark}>
                    <div className={cn("flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4", line)}>
                      <div>
                        <h2 className="text-[13px] font-semibold">Registos de pagamentos</h2>
                        <p className={cn("mt-1 text-[11px]", muted)}>Registos encontrados no histórico de auditoria.</p>
                      </div>
                      <span className={cn("rounded-full border px-2.5 py-1 text-[11px]", dark ? "border-white/[.10] bg-white/[.04] text-[#AEB6C0]" : "border-[#080D16]/[.07] bg-[#080D16]/[.035] text-[#737B87]")}>{paymentEvents.length} eventos</span>
                    </div>

                    {paymentEvents.length ? (
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[680px] text-left">
                          <thead className={cn("text-[11px] font-semibold uppercase tracking-[.13em]", dark ? "bg-white/[.025] text-[#8993A0]" : "bg-[#080D16]/[.018] text-[#9299A2]")}>
                            <tr>
                              <th className="px-5 py-3.5">Cliente / restaurante</th>
                              <th className="px-4 py-3.5">Operador</th>
                              <th className="px-4 py-3.5">Data</th>
                              <th className="px-4 py-3.5">Observações</th>
                              <th className="px-5 py-3.5 text-right">Montante</th>
                            </tr>
                          </thead>
                          <tbody>
                            {paymentEvents.map((event, index) => (
                              <tr key={`${event.when}-${index}`} className={cn("border-t", line, dark ? "hover:bg-white/[.02]" : "hover:bg-white/55")}>
                                <td className="px-5 py-4">
                                  <p className="text-[12px] font-semibold">{event.restaurant_slug || "—"}</p>
                                  <p className={cn("mt-1 text-[11px]", muted)}>{event.action}</p>
                                </td>
                                <td className="px-4 py-4 text-[12px]">{event.who}</td>
                                <td className={cn("px-4 py-4 text-[12px]", muted)}>{dateTimeLabel(event.when)}</td>
                                <td className={cn("max-w-[240px] truncate px-4 py-4 text-[12px]", muted)}>{event.notes || "—"}</td>
                                <td className="px-5 py-4 text-right text-[12px] font-semibold tabular-nums">{fmt(event.amount)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <EmptyState
                        dark={dark}
                        title="Ainda sem pagamentos registados"
                        description="Os pagamentos confirmados e registados pela equipa vão aparecer nesta lista."
                        action={<Button onClick={() => openPayment()} className={cn("h-8 rounded-lg px-3 text-[11px]", buttonPrimary)}>Registar primeiro pagamento</Button>}
                      />
                    )}
                    <div className={cn("border-t px-5 py-3 text-[11px] leading-4", line, muted)}>
                      A listagem depende dos eventos com montante devolvidos pelo endpoint de auditoria (limite de 200). Não representa um livro financeiro completo.
                    </div>
                  </GlassPanel>
                </motion.div>
              )}

              {tab === "activity" && (
                <motion.div
                  key="activity"
                  initial={reduceMotion ? false : { opacity: 0, y: 7 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? undefined : { opacity: 0, y: -4 }}
                  transition={pageTransition}
                >
                  <div className="mb-7">
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-[.19em] text-[#9A8052]">Histórico de operações</p>
                    <h1 className="text-[clamp(29px,3.8vw,40px)] font-semibold tracking-[-.065em]">Actividade</h1>
                    <p className={cn("mt-2 text-[13px]", muted)}>Rastreabilidade das operações executadas pela equipa Growy.</p>
                  </div>

                  <GlassPanel dark={dark}>
                    <div className={cn("flex items-center justify-between border-b px-5 py-4", line)}>
                      <div>
                        <h2 className="text-[13px] font-semibold">Registo de auditoria</h2>
                        <p className={cn("mt-1 text-[11px]", muted)}>Eventos mais recentes devolvidos pelo sistema.</p>
                      </div>
                      <span className={cn("rounded-full border px-2.5 py-1 text-[11px]", dark ? "border-white/[.10] bg-white/[.04] text-[#AEB6C0]" : "border-[#080D16]/[.07] bg-[#080D16]/[.035] text-[#737B87]")}>{audit.length} eventos</span>
                    </div>

                    {audit.length ? (
                      <div className="divide-y" style={{ borderColor: dark ? "rgba(255,255,255,.07)" : "rgba(8,13,22,.065)" }}>
                        {audit.map((event, index) => (
                          <div key={`${event.when}-${index}`} className="flex gap-4 px-5 py-4 sm:px-6">
                            <div className="relative flex w-8 shrink-0 justify-center">
                              <span className={cn("relative z-10 mt-1 flex h-7 w-7 items-center justify-center rounded-full border", dark ? "border-[#B89A62]/25 bg-[#B89A62]/[.09] text-[#CDB78F]" : "border-[#B89A62]/25 bg-[#B89A62]/[.09] text-[#806B43]")}>
                                <Activity className="h-3.5 w-3.5" strokeWidth={1.65} />
                              </span>
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-center">
                                <p className="text-[12px]">
                                  <span className="font-semibold">{event.who}</span>
                                  <span className={cn("mx-2", muted)}>·</span>
                                  <span className={muted}>{event.action}</span>
                                </p>
                                <time className={cn("text-[11px]", muted)}>{dateTimeLabel(event.when)}</time>
                              </div>
                              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                                <span className={cn("font-mono text-[11px]", dark ? "text-[#CDB78F]" : "text-[#806B43]")}>{event.restaurant_slug || "Operação interna"}</span>
                                {event.amount != null && <span className="text-[12px] font-semibold tabular-nums">{fmt(event.amount)}</span>}
                              </div>
                              {event.notes && <p className={cn("mt-1.5 text-[12px] leading-4", muted)}>{event.notes}</p>}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <EmptyState dark={dark} title="Ainda não existem eventos" description="As operações executadas pela equipa serão apresentadas aqui." />
                    )}
                    <div className={cn("border-t px-5 py-3 text-[11px]", line, muted)}>Máximo de 200 eventos carregados nesta sessão.</div>
                  </GlassPanel>
                </motion.div>
              )}
            </AnimatePresence>

            <footer className={cn("mt-12 flex flex-col justify-between gap-2 border-t pt-5 text-[11px] sm:flex-row sm:items-center", line, muted)}>
              <span className="font-semibold tracking-[.13em]">GROWY CONTROL <span className="mx-1 opacity-40">/</span> OPERAÇÕES INTERNAS</span>
              <span>Ambiente privado · Acesso restrito à equipa</span>
            </footer>
          </div>
        </div>
      </div>

      <Dialog
        open={paymentOpen}
        onOpenChange={(open) => {
          setPaymentOpen(open);
          if (!open) {
            setPayFor(null);
            setPaymentClientSlug("");
            setPaymentError("");
          }
        }}
      >
        <DialogContent className={cn("max-h-[90dvh] max-w-[460px] gap-0 overflow-y-auto overscroll-contain rounded-[22px] p-0 shadow-[0_24px_90px_rgba(8,13,22,.18)] backdrop-blur-2xl", dark ? "border-white/10 bg-[#111923]/95 text-[#F3F1EB]" : "border-white/90 bg-[#F9F8F4]/95 text-[#080D16]")}>
          <DialogHeader className={cn("border-b px-6 py-5 text-left", line)}>
            <div className={cn("mb-3 flex h-10 w-10 items-center justify-center rounded-xl border", dark ? "border-[#B89A62]/20 bg-[#B89A62]/[.10] text-[#CDB78F]" : "border-[#B89A62]/20 bg-[#B89A62]/[.09] text-[#806B43]")}>
              <CreditCard className="h-[18px] w-[18px]" strokeWidth={1.7} />
            </div>
            <DialogTitle className="text-[17px] font-semibold tracking-[-.04em]">Registar pagamento</DialogTitle>
            <DialogDescription className={cn("text-[12px] leading-5", muted)}>
              Regista apenas pagamentos já confirmados externamente. O contrato será estendido por 90 dias.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={recordPayment}>
            <div className="space-y-4 px-6 py-5">
              {!payFor && (
                <div className="space-y-2">
                  <Label className={cn("text-[12px] font-medium", dark ? "text-[#B7C0CB]" : "text-[#626A76]")}>Restaurante</Label>
                  <Select value={paymentClientSlug} onValueChange={setPaymentClientSlug}>
                    <SelectTrigger className={cn("h-11 rounded-xl text-[13px]", control)}><SelectValue placeholder="Seleccionar restaurante" /></SelectTrigger>
                    <SelectContent className={dark ? "border-white/10 bg-[#111923] text-[#F3F1EB]" : "border-[#080D16]/10 bg-white text-[#080D16]"}>
                      {clients.map((client) => <SelectItem key={client.slug} value={client.slug} className="text-[13px]">{client.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className={cn("rounded-xl border px-4 py-3", dark ? "border-white/[.08] bg-white/[.035]" : "border-[#080D16]/[.06] bg-white/[.65]")}>
                <p className={cn("text-[11px] font-semibold uppercase tracking-[.12em]", muted)}>Cliente seleccionado</p>
                <p className="mt-1 text-[13px] font-semibold">{clients.find((client) => client.slug === paymentClientSlug)?.name ?? "Selecciona um restaurante"}</p>
                <p className={cn("mt-0.5 font-mono text-[11px]", muted)}>{paymentClientSlug || "—"}</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="payment-amount" className={cn("text-[12px] font-medium", dark ? "text-[#B7C0CB]" : "text-[#626A76]")}>Valor recebido (Kz)</Label>
                <Input
                  id="payment-amount"
                  required
                  min="1"
                  step="1"
                  type="number"
                  inputMode="numeric"
                  value={pay.amount}
                  onChange={(event) => setPay((value) => ({ ...value, amount: event.target.value }))}
                  className={cn("h-11 rounded-xl text-[13px] tabular-nums focus-visible:ring-[#B89A62]/20", control)}
                />
              </div>

              <div className="space-y-2">
                <Label className={cn("text-[12px] font-medium", dark ? "text-[#B7C0CB]" : "text-[#626A76]")}>Método de pagamento</Label>
                <Select value={pay.method} onValueChange={(value) => setPay((current) => ({ ...current, method: value }))}>
                  <SelectTrigger className={cn("h-11 rounded-xl text-[13px]", control)}><SelectValue /></SelectTrigger>
                  <SelectContent className={dark ? "border-white/10 bg-[#111923] text-[#F3F1EB]" : "border-[#080D16]/10 bg-white text-[#080D16]"}>
                    <SelectItem value="wipay">WiPay</SelectItem>
                    <SelectItem value="kursinha">Kursinha</SelectItem>
                    <SelectItem value="transfer">Transferência</SelectItem>
                    <SelectItem value="cash">Numerário</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="payment-reference" className={cn("text-[12px] font-medium", dark ? "text-[#B7C0CB]" : "text-[#626A76]")}>Referência <span className={cn("font-normal", muted)}>(opcional)</span></Label>
                <Input
                  id="payment-reference"
                  value={pay.reference}
                  onChange={(event) => setPay((value) => ({ ...value, reference: event.target.value }))}
                  placeholder="ID ou referência da transacção"
                  className={cn("h-11 rounded-xl text-[13px]", control)}
                />
              </div>

              <div className={cn("flex items-center justify-between rounded-xl border px-4 py-3", dark ? "border-[#B89A62]/20 bg-[#B89A62]/[.055]" : "border-[#B89A62]/20 bg-[#B89A62]/[.055]")}>
                <div>
                  <p className={cn("text-[12px] font-semibold", dark ? "text-[#D4C09A]" : "text-[#786541]")}>Extensão contratual</p>
                  <p className={cn("mt-0.5 text-[11px]", muted)}>Aplicada ao confirmar o registo</p>
                </div>
                <span className={cn("text-[13px] font-semibold", dark ? "text-[#D4C09A]" : "text-[#806B43]")}>+90 dias</span>
              </div>

              {paymentError && <p role="alert" className={cn("text-[12px] leading-5", dark ? "text-[#D4C09A]" : "text-[#806B43]")}>{paymentError}</p>}
            </div>

            <DialogFooter className={cn("flex-row justify-end gap-2 border-t px-6 py-4", line, dark ? "bg-white/[.02]" : "bg-white/[.42]")}>
              <Button type="button" variant="ghost" onClick={() => setPaymentOpen(false)} className={cn("h-9 rounded-xl px-4 text-[12px]", muted, dark ? "hover:bg-white/[.06]" : "hover:bg-[#080D16]/[.045]")}>Cancelar</Button>
              <Button type="submit" disabled={paymentBusy} className={cn("h-9 rounded-xl px-4 text-[12px] font-semibold", buttonPrimary)}>{paymentBusy ? "A registar…" : "Confirmar pagamento"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(contractAction)} onOpenChange={(open) => !open && !contractBusy && setContractAction(null)}>
        <AlertDialogContent className={cn("max-w-[420px] rounded-[22px] backdrop-blur-2xl", dark ? "border-white/10 bg-[#111923]/95 text-[#F3F1EB]" : "border-white/90 bg-[#F9F8F4]/95 text-[#080D16]")}>
          <AlertDialogHeader>
            <div className={cn("mb-1 flex h-10 w-10 items-center justify-center rounded-xl border", dark ? "border-[#B89A62]/20 bg-[#B89A62]/[.09] text-[#D4C09A]" : "border-[#B89A62]/20 bg-[#B89A62]/[.09] text-[#806B43]")}>
              {contractAction?.action === "suspend" ? <ShieldOff className="h-4 w-4" strokeWidth={1.7} /> : <ShieldCheck className="h-4 w-4" strokeWidth={1.7} />}
            </div>
            <AlertDialogTitle className="text-[16px] tracking-[-.035em]">{contractAction?.action === "suspend" ? "Suspender acesso?" : "Reactivar acesso?"}</AlertDialogTitle>
            <AlertDialogDescription className={cn("text-[12px] leading-5", muted)}>
              {contractAction?.action === "suspend"
                ? `O acesso de ${contractAction?.client.name ?? "este cliente"} será suspenso. Esta operação ficará registada na auditoria.`
                : `O acesso de ${contractAction?.client.name ?? "este cliente"} será reactivado. Confirma que a situação contratual está regularizada.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-2 gap-2 sm:gap-2">
            <AlertDialogCancel disabled={contractBusy} className={cn("h-9 rounded-xl text-[12px]", dark ? "border-white/10 bg-transparent text-[#C1C9D2] hover:bg-white/[.06]" : "border-[#080D16]/10 bg-white/60 text-[#626A76]")}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={contractBusy}
              onClick={(event) => { event.preventDefault(); void runContractAction(); }}
              className={cn("h-9 rounded-xl px-4 text-[12px] font-semibold", buttonPrimary)}
            >
              {contractBusy ? "A actualizar…" : contractAction?.action === "suspend" ? "Suspender acesso" : "Reactivar acesso"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <style jsx global>{`
        :root {
          --growy-midnight: #080D16;
          --growy-ivory: #F3F1EB;
          --growy-gold: #B89A62;
          --growy-slate: #8B9099;
        }
        html {
          scroll-behavior: smooth;
          scrollbar-gutter: stable;
          background: #F3F1EB;
        }
        body {
          font-feature-settings: "ss01" on, "cv11" on;
          text-rendering: optimizeLegibility;
          -webkit-font-smoothing: antialiased;
          -moz-osx-font-smoothing: grayscale;
        }
        .growy-app-shell {
          min-height: 100vh;
          background-image: linear-gradient(180deg, rgba(255,255,255,.18), transparent 280px);
        }
        .growy-glass-panel {
          -webkit-backdrop-filter: saturate(155%) blur(26px);
          backdrop-filter: saturate(155%) blur(26px);
          background-clip: padding-box;
          transform: translateZ(0);
        }
        .growy-metric-card {
          -webkit-backdrop-filter: saturate(150%) blur(22px);
          backdrop-filter: saturate(150%) blur(22px);
        }
        .growy-metric-card:hover {
          transform: translateY(-1px);
        }
        .growy-finance-card {
          -webkit-backdrop-filter: saturate(145%) blur(24px);
          backdrop-filter: saturate(145%) blur(24px);
        }
        .growy-chart-frame {
          position: relative;
          isolation: isolate;
        }
        .growy-chart-frame::before {
          content: "";
          position: absolute;
          inset: 0;
          z-index: -1;
          pointer-events: none;
          background: linear-gradient(180deg, rgba(184,154,98,.025), transparent 42%);
        }
        button, a, input, select, textarea {
          -webkit-tap-highlight-color: transparent;
        }
        :where(button, a, input, select, textarea):focus-visible {
          outline: 2px solid rgba(184,154,98,.62);
          outline-offset: 3px;
        }
        * {
          scrollbar-width: thin;
          scrollbar-color: rgba(139, 144, 153, .42) transparent;
        }
        *::-webkit-scrollbar { width: 9px; height: 9px; }
        *::-webkit-scrollbar-track { background: transparent; }
        *::-webkit-scrollbar-thumb {
          border: 3px solid transparent;
          border-radius: 999px;
          background: rgba(139, 144, 153, .42);
          background-clip: padding-box;
        }
        *::-webkit-scrollbar-thumb:hover {
          background: rgba(139, 144, 153, .68);
          background-clip: padding-box;
        }
        ::selection { background: rgba(184, 154, 98, .23); color: #080D16; }
        @media (prefers-reduced-motion: reduce) {
          html { scroll-behavior: auto; }
          *, *::before, *::after {
            scroll-behavior: auto !important;
            animation-duration: .01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: .01ms !important;
          }
        }
      `}</style>
    </main>
  );
}
