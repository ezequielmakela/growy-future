  "use client";

  import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
  import {
    Activity,
    ArrowUpRight,
    Building2,
    CalendarDays,
    Check,
    ChevronRight,
    CreditCard,
    Eye,
    EyeOff,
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
    X,
  } from "lucide-react";
  import Image from "next/image";
  import Link from "next/link";
  import type { FormEvent, ReactNode } from "react";
  import { useCallback, useEffect, useMemo, useState } from "react";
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
  import { API } from "@/lib/api";
  import { authFetch, setCsrf } from "@/lib/session";
  import { cn } from "@/lib/utils";

  /* -------------------------------------------------------------------------- */
  /* Types and constants                                                        */
  /* -------------------------------------------------------------------------- */

  interface Overview {
    arrecadado_total: number;
    arrecadado_mes: number;
    ativos: number;
    a_expirar: number;
    expirados: number;
    suspensos: number;
    pendentes: number;
    em_tolerancia?: number;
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

  interface PaymentEntry {
    id: number | string;
    restaurant_slug: string;
    restaurant_name: string;
    amount: number;
    method: string;
    reference: string;
    received_at: string | null;
    notes: string;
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
  type ContractAction = "activate" | "suspend" | "reactivate";
  type Notice = { tone: "success" | "error"; message: string } | null;
  type Range = "7d" | "30d" | "90d";
  type Tab = "overview" | "clients" | "payments" | "activity";

  // Prevents a logged-out tab from restoring the previous panel via browser history/BFCache.
  const LOGOUT_GUARD_KEY = "growy-control:logout-required";

  const money = new Intl.NumberFormat("pt-AO", {
    style: "currency",
    currency: "AOA",
    currencyDisplay: "narrowSymbol",
    maximumFractionDigits: 0,
  });
  const moneyNumber = new Intl.NumberFormat("pt-AO", { maximumFractionDigits: 0 });
  const compactMoney = new Intl.NumberFormat("pt-AO", {
    notation: "compact",
    maximumFractionDigits: 1,
  });
  const fmt = (value?: number | null) => money.format(value ?? 0);
  const fmtNumber = (value?: number | null) => moneyNumber.format(value ?? 0);
  const axisMoney = (value: number) =>
    value === 0 ? "0" : `${compactMoney.format(value)} Kz`;

  const STATUS: Record<
    string,
    { label: string; emphasis: "blue" | "slate" | "ink" }
  > = {
    active: { label: "Activo", emphasis: "ink" },
    expiring: { label: "A expirar", emphasis: "blue" },
    grace: { label: "Em tolerância", emphasis: "blue" },
    expired: { label: "Expirado", emphasis: "slate" },
    suspended: { label: "Suspenso", emphasis: "slate" },
    pending: { label: "Pendente", emphasis: "blue" },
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

  const TABS: {
    id: Tab;
    label: string;
    description: string;
    icon: typeof LayoutDashboard;
  }[] = [
    {
      id: "overview",
      label: "Visão geral",
      description: "Indicadores e estado da operação",
      icon: LayoutDashboard,
    },
    {
      id: "clients",
      label: "Clientes",
      description: "Carteira, contratos e acessos",
      icon: Building2,
    },
    {
      id: "payments",
      label: "Pagamentos",
      description: "Recebimentos registados",
      icon: CreditCard,
    },
    {
      id: "activity",
      label: "Actividade",
      description: "Histórico de operações da equipa",
      icon: Activity,
    },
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

  /* -------------------------------------------------------------------------- */
  /* Reusable visual components                                                 */
  /* -------------------------------------------------------------------------- */

  function StatusBadge({
    status,
    dark = false,
  }: {
    status: string;
    dark?: boolean;
  }) {
    const item = STATUS[status] ?? STATUS.pending;
    const tone = {
      blue: dark
        ? "border-white/[.12] bg-white/[.065] text-[#D9D6CC]"
        : "border-[#4C83C3]/25 bg-[#4C83C3]/[.09] text-[#315F91]",
      slate: dark
        ? "border-white/[.10] bg-white/[.055] text-[#B8B5AC]"
        : "border-[#7C8794]/20 bg-[#7C8794]/[.09] text-[#66717E]",
      ink: dark
        ? "border-[#75A68B]/25 bg-[#75A68B]/[.10] text-[#B4D7C3]"
        : "border-[#5F9277]/20 bg-[#5F9277]/[.08] text-[#426F56]",
    }[item.emphasis];
    const dot =
      item.emphasis === "blue"
        ? dark
          ? "bg-[#C5C1B6]"
          : "bg-[#4C83C3]"
        : item.emphasis === "ink"
          ? "bg-[#75A68B]"
          : dark
            ? "bg-[#8A8982]"
            : "bg-[#8B96A8]";

    return (
      <span
        className={cn(
          "inline-flex h-[26px] items-center gap-2 rounded-full border px-2.5 text-[11px] font-medium leading-none",
          tone,
        )}
      >
        <span className={cn("h-1.5 w-1.5 rounded-full", dot)} />
        {item.label}
      </span>
    );
  }

  function Panel({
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
          "growy-panel relative min-w-0 overflow-hidden rounded-[16px] border",
          dark
            ? "border-white/[.085] bg-[#252522] shadow-[0_1px_0_rgba(255,255,255,.045)_inset,0_18px_42px_rgba(0,0,0,.24)]"
            : "border-[#E0E4E5] bg-[#FCFBF7] shadow-[0_1px_2px_rgba(13,24,38,.035),0_12px_28px_rgba(13,24,38,.055)]",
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
    unit,
    note,
    dark = false,
  }: {
    label: string;
    value: string;
    unit?: string;
    note: string;
    dark?: boolean;
  }) {
    return (
      <div
        className={cn(
          "growy-metric-card group relative flex min-h-[154px] min-w-0 flex-col justify-between overflow-hidden rounded-[15px] border px-5 py-[19px] sm:px-6 sm:py-[22px]",
          dark
            ? "border-white/[.095] bg-[#292926] shadow-[0_1px_0_rgba(255,255,255,.05)_inset,0_16px_36px_rgba(0,0,0,.22)]"
            : "border-[#E0E4E5] bg-[#FCFBF7] shadow-[0_1px_2px_rgba(13,24,38,.035),0_12px_26px_rgba(13,24,38,.045)]",
        )}
      >
        <div>
          <p
            className={cn(
              "text-[12px] font-medium tracking-[-.01em]",
              dark ? "text-[#B8B5AC]" : "text-[#697583]",
            )}
          >
            {label}
          </p>
        </div>
        <div className="min-w-0">
          <div className="flex min-w-0 items-baseline gap-2">
            <p
              className={cn(
                "min-w-0 text-[clamp(32px,3.2vw,46px)] font-semibold leading-[.94] tracking-[-.075em] tabular-nums",
                dark ? "text-[#F4F1E9]" : "text-[#101A29]",
              )}
            >
              {value}
            </p>
            {unit && (
              <span
                className={cn(
                  "shrink-0 text-[13px] font-semibold tracking-[-.02em]",
                  dark ? "text-[#C3BFB4]" : "text-[#6E7C8B]",
                )}
              >
                {unit}
              </span>
            )}
          </div>
          <p
            className={cn(
              "mt-3 text-[11px] leading-4",
              dark ? "text-[#9A988F]" : "text-[#818B96]",
            )}
          >
            {note}
          </p>
        </div>
      </div>
    );
  }

  type ChartTooltipProps = {
    active?: boolean;
    payload?: Array<{ value?: number | string }>;
    label?: string | number;
    dark: boolean;
  };

  function ChartTooltip({ active, payload, label, dark }: ChartTooltipProps) {
    if (!active || !payload?.length) return null;
    return (
      <div
        className={cn(
          "min-w-[155px] rounded-[12px] border px-4 py-3 shadow-[0_14px_34px_rgba(4,10,20,.20)]",
          dark
            ? "border-white/[.10] bg-[#2B2B28] text-[#F3F1EB]"
            : "border-[#E8EAE6] bg-[#F7F7F2] text-[#101A29]",
        )}
      >
        <p
          className={cn(
            "text-[11px]",
            dark ? "text-[#ABA89F]" : "text-[#858B95]",
          )}
        >
          {label}
        </p>
        <div className="mt-1.5 flex items-center gap-2">
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              dark ? "bg-[#C8C4B9]" : "bg-[#4D83C6]",
            )}
          />
          <p className="text-[15px] font-semibold tracking-[-.025em] tabular-nums">
            {fmt(Number(payload[0].value))}
          </p>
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
      <div className="flex min-h-[200px] flex-col items-center justify-center px-6 py-10 text-center">
        <div
          className={cn(
            "flex h-11 w-11 items-center justify-center rounded-[14px] border",
            dark
              ? "border-white/10 bg-white/[.045] text-[#BCB9B0]"
              : "border-[#E7E9E5] bg-[#F7F8F5] text-[#858C96]",
          )}
        >
          <Activity className="h-[18px] w-[18px]" strokeWidth={1.7} />
        </div>
        <p
          className={cn(
            "mt-4 text-[13px] font-semibold",
            dark ? "text-[#F3F1EB]" : "text-[#17191B]",
          )}
        >
          {title}
        </p>
        <p
          className={cn(
            "mt-1.5 max-w-[310px] text-[12px] leading-5",
            dark ? "text-[#A19F97]" : "text-[#8B9099]",
          )}
        >
          {description}
        </p>
        {action && <div className="mt-4">{action}</div>}
      </div>
    );
  }

  function SectionHeading({
    eyebrow,
    title,
    description,
    dark = false,
  }: {
    eyebrow: string;
    title: string;
    description: string;
    dark?: boolean;
  }) {
    return (
      <div>
        <p
          className={cn(
            "mb-2 text-[10px] font-semibold uppercase tracking-[.19em]",
            dark ? "text-[#B8B4A9]" : "text-[#82AEE0]",
          )}
        >
          {eyebrow}
        </p>
        <h1
          className={cn(
            "text-[clamp(28px,3vw,36px)] font-semibold leading-[1.08] tracking-[-.065em]",
            dark ? "text-[#F3F1EB]" : "text-[#17191B]",
          )}
        >
          {title}
        </h1>
        <p
          className={cn(
            "mt-2 text-[12px] leading-5 sm:text-[13px]",
            dark ? "text-[#A19F97]" : "text-[#858B95]",
          )}
        >
          {description}
        </p>
      </div>
    );
  }

  /* -------------------------------------------------------------------------- */
  /* Control                                                                    */
  /* -------------------------------------------------------------------------- */

  export default function ControlPage() {
    const reduceMotion = useReducedMotion();

    const [authState, setAuthState] = useState<AuthState>("loading");
    const [meUsername, setMeUsername] = useState("");
    const [notStaff, setNotStaff] = useState(false);
    const [loginForm, setLoginForm] = useState({ username: "", password: "" });
    const [passwordVisible, setPasswordVisible] = useState(false);
    const [loginError, setLoginError] = useState("");
    const [loginBusy, setLoginBusy] = useState(false);

    const [overview, setOverview] = useState<Overview | null>(null);
    const [clients, setClients] = useState<Client[]>([]);
    const [payments, setPayments] = useState<PaymentEntry[]>([]);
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
    const [pay, setPay] = useState({
      amount: "",
      method: "wipay",
      reference: "",
    });
    const [paymentBusy, setPaymentBusy] = useState(false);
    const [paymentError, setPaymentError] = useState("");
    const [contractAction, setContractAction] = useState<{
      client: Client;
      action: ContractAction;
    } | null>(null);
    const [contractBusy, setContractBusy] = useState(false);

    const load = useCallback(async () => {
      setRefreshing(true);
      setPageError("");
      try {
        const [overviewRes, clientsRes, paymentsRes, auditRes] =
          await Promise.all([
            authFetch("/api/control/overview"),
            authFetch("/api/control/clients"),
            authFetch("/api/control/payments?limit=500"),
            authFetch("/api/control/audit?limit=200"),
          ]);

        if (
          [overviewRes, clientsRes, paymentsRes, auditRes].some(
            (response) => response.status === 401,
          )
        ) {
          window.sessionStorage.setItem(LOGOUT_GUARD_KEY, "1");
          setCsrf("");
          setAuthState("login");
          setMeUsername("");
          setLoginForm({ username: "", password: "" });
          setOverview(null);
          setClients([]);
          setPayments([]);
          setAudit([]);
          throw new Error(
            "A sessão terminou. Entra novamente para continuar.",
          );
        }
        if (
          !overviewRes.ok ||
          !clientsRes.ok ||
          !paymentsRes.ok ||
          !auditRes.ok
        ) {
          throw new Error(
            "Não foi possível carregar todos os dados do Control.",
          );
        }

        const [overviewData, clientsData, paymentsData, auditData] =
          await Promise.all([
            overviewRes.json() as Promise<Overview>,
            clientsRes.json() as Promise<Client[]>,
            paymentsRes.json() as Promise<PaymentEntry[]>,
            auditRes.json() as Promise<AuditEvent[]>,
          ]);

        setOverview(overviewData);
        setClients(Array.isArray(clientsData) ? clientsData : []);
        setPayments(Array.isArray(paymentsData) ? paymentsData : []);
        setAudit(
          Array.isArray(auditData)
            ? [...auditData].sort(
                (a, b) =>
                  new Date(b.when).getTime() - new Date(a.when).getTime(),
              )
            : [],
        );
        setUpdatedAt(new Date());
      } catch (error) {
        setPageError(
          error instanceof Error
            ? error.message
            : "Ocorreu um erro ao carregar os dados.",
        );
      } finally {
        setRefreshing(false);
      }
    }, []);

    useEffect(() => {
      let active = true;

      const clearLocalSession = () => {
        setMeUsername("");
        setNotStaff(false);
        setLoginForm({ username: "", password: "" });
        setPasswordVisible(false);
        setLoginError("");
        setOverview(null);
        setClients([]);
        setPayments([]);
        setAudit([]);
        setUpdatedAt(null);
        setNotice(null);
        setCsrf("");
      };

      const respectLogout = () => {
        if (window.sessionStorage.getItem(LOGOUT_GUARD_KEY) === "1") {
          clearLocalSession();
          setAuthState("login");
          return true;
        }
        return false;
      };

      async function checkSession() {
        // An explicit logout takes precedence over a stale cookie or restored page state.
        if (respectLogout()) return;

        try {
          const response = await fetch(`${API}/api/auth/me`, {
            credentials: "include",
            cache: "no-store",
          });
          if (!active) return;
          if (!response.ok) {
            setAuthState("login");
            return;
          }
          const data = await response.json();
          if (!active || respectLogout()) return;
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

      const handlePageShow = () => {
        // React may not remount when the browser restores this route from BFCache.
        respectLogout();
      };

      window.addEventListener("pageshow", handlePageShow);
      void checkSession();
      return () => {
        active = false;
        window.removeEventListener("pageshow", handlePageShow);
      };
    }, [load]);

    useEffect(() => {
      if (!notice) return;
      const timeout = window.setTimeout(() => setNotice(null), 5200);
      return () => window.clearTimeout(timeout);
    }, [notice]);

    useEffect(() => {
      if (typeof window === "undefined") return;
      window.scrollTo({
        top: 0,
        behavior: reduceMotion ? "auto" : "smooth",
      });
    }, [tab, reduceMotion]);

    const filteredClients = useMemo(() => {
      const needle = search.trim().toLocaleLowerCase("pt-AO");
      return clients.filter((client) => {
        const matchesStatus =
          statusFilter === "all" ||
          client.contract_status === statusFilter;
        const haystack = [
          client.name,
          client.slug,
          client.owner,
          client.whatsapp,
        ]
          .filter(Boolean)
          .join(" ")
          .toLocaleLowerCase("pt-AO");
        return matchesStatus && (!needle || haystack.includes(needle));
      });
    }, [clients, search, statusFilter]);

    // The chart is built from the dedicated payment ledger (up to 500 latest records).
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

      payments.forEach((payment) => {
        if (!payment.received_at) return;
        const date = new Date(payment.received_at);
        if (Number.isNaN(date.getTime()) || date < start) return;
        const key = dateKey(date);
        if (buckets.has(key)) {
          buckets.set(
            key,
            (buckets.get(key) ?? 0) + Number(payment.amount),
          );
        }
      });

      return Array.from(buckets.entries()).map(([key, total]) => {
        const [year, month, day] = key.split("-").map(Number);
        return {
          date: key,
          label: new Intl.DateTimeFormat("pt-AO", {
            day: "2-digit",
            month: "short",
          }).format(new Date(year, month - 1, day)),
          total,
        };
      });
    }, [payments, range]);

    const chartTotal = useMemo(
      () => chartData.reduce((sum, item) => sum + item.total, 0),
      [chartData],
    );
    const chartHasValues = chartData.some((item) => item.total > 0);
    const paymentEvents = payments;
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
          cache: "no-store",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(loginForm),
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(
            data.detail || "Utilizador ou palavra-passe incorrectos.",
          );
        }
        if (!Boolean(data.is_ops || data.is_staff)) {
          throw new Error(
            "Esta conta não tem acesso ao Growy Control.",
          );
        }
        window.sessionStorage.removeItem(LOGOUT_GUARD_KEY);
        setCsrf(data.csrf || "");
        setLoginError("");
        setPageError("");
        setPasswordVisible(false);
        setMeUsername(data.username || loginForm.username);
        setNotStaff(false);
        setAuthState("ready");
        await load();
      } catch (error) {
        setLoginError(
          error instanceof Error
            ? error.message
            : "Não foi possível iniciar sessão.",
        );
      } finally {
        setLoginBusy(false);
      }
    }

    async function logout() {
      // Set before the network request so Back/BFCache cannot restore the old panel.
      window.sessionStorage.setItem(LOGOUT_GUARD_KEY, "1");

      setAuthState("login");
      setNotStaff(false);
      setMeUsername("");
      setLoginForm({ username: "", password: "" });
      setPasswordVisible(false);
      setLoginError("");
      setOverview(null);
      setClients([]);
      setPayments([]);
      setAudit([]);
      setUpdatedAt(null);
      setNotice(null);
      setPageError("");

      try {
        const response = await authFetch("/api/auth/logout", {
          method: "POST",
          cache: "no-store",
        });
        if (!response.ok && response.status !== 401) {
          setLoginError(
            "A interface foi terminada, mas o servidor não confirmou a revogação da sessão. Verifica o endpoint de logout do Django.",
          );
        } else if (response.ok) {
          const verification = await fetch(`${API}/api/auth/me`, {
            credentials: "include",
            cache: "no-store",
          });
          if (verification.ok) {
            setLoginError(
              "O painel foi fechado, mas o servidor continua a reconhecer esta sessão. O endpoint de logout deve invalidar a sessão Django.",
            );
          }
        }
      } catch {
        setLoginError(
          "A interface foi terminada, mas não foi possível confirmar a revogação da sessão no servidor.",
        );
      } finally {
        setCsrf("");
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
      const targetClient = clients.find(
        (client) => client.slug === paymentClientSlug,
      );
      if (!targetClient) {
        setPaymentError(
          "Selecciona o restaurante a que pertence este pagamento.",
        );
        return;
      }
      const amount = Number(pay.amount);
      if (!Number.isSafeInteger(amount) || amount <= 0) {
        setPaymentError(
          "Indica um valor inteiro, válido e superior a zero.",
        );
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
        if (!response.ok) {
          throw new Error(
            data.detail || "Não foi possível registar o pagamento.",
          );
        }
        setPaymentOpen(false);
        setPayFor(null);
        setNotice({
          tone: "success",
          message: `Pagamento registado para ${targetClient.name}. O contrato foi actualizado.`,
        });
        await load();
      } catch (error) {
        setPaymentError(
          error instanceof Error
            ? error.message
            : "Ocorreu um erro ao registar o pagamento.",
        );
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
          action === "activate"
            ? {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ extends_days: 90 }),
              }
            : { method: "POST" },
        );
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(
            data.detail || "Não foi possível actualizar o contrato.",
          );
        }
        setContractAction(null);
        setNotice({
          tone: "success",
          message:
            action === "suspend"
              ? `Acesso de ${client.name} suspenso.`
              : action === "activate"
                ? `Contrato de ${client.name} activado por 90 dias.`
                : `Acesso de ${client.name} reactivado.`,
        });
        await load();
      } catch (error) {
        setContractAction(null);
        setNotice({
          tone: "error",
          message:
            error instanceof Error ? error.message : "Ocorreu um erro.",
        });
      } finally {
        setContractBusy(false);
      }
    }

    const shell = dark
      ? "bg-[#191918] text-[#F3F1EB]"
      : "bg-[#ECEFEA] text-[#101A29]";
    const muted = dark ? "text-[#A19F97]" : "text-[#737E8B]";
    const line = dark ? "border-white/[.085]" : "border-[#E1E5E5]";
    const surface = dark ? "bg-[#292926]" : "bg-[#FCFBF7]";
    const control = dark
      ? "border-white/[.13] bg-[#30302C] text-[#F3F1EB] placeholder:text-[#96938B]"
      : "border-[#D8DFE2] bg-white text-[#101A29] placeholder:text-[#929EAA]";
    const buttonPrimary = dark
      ? "bg-[#F0EEE6] text-[#22221F] hover:bg-white"
      : "bg-[#101A29] text-[#F3F1EB] hover:bg-[#1B2C43]";
    const pageTransition = reduceMotion
      ? { duration: 0 }
      : { duration: 0.2, ease: "easeOut" as const };

    if (authState === "loading") {
      return (
        <main className="flex min-h-screen items-center justify-center bg-[#F3F1EB] text-[13px] text-[#737E8B]">
          <span className="mr-2 h-1.5 w-1.5 animate-pulse rounded-full bg-[#85877F]" />
          A validar sessão
        </main>
      );
    }

    if (authState === "login") {
      return (
        <main
          data-theme="login"
          className="relative isolate grid min-h-screen w-full place-items-center overflow-hidden bg-[#F3F1EB] px-4 py-8 sm:px-6"
        >
          <motion.section
            initial={
              reduceMotion
                ? false
                : { opacity: 0, y: 10, scale: 0.992 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={
              reduceMotion
                ? { duration: 0 }
                : {
                    duration: 0.34,
                    ease: [0.22, 0.75, 0.25, 1],
                  }
            }
            className="w-full max-w-[468px]"
          >
            <div className="overflow-hidden rounded-[22px] bg-[#F3F1EB] text-[#20211D] shadow-[0_30px_90px_rgba(0,0,0,.34),0_2px_8px_rgba(0,0,0,.12)] ring-1 ring-white/10">
              {/* SaaS / analytics workspace image — illustrative, not presented as a Growy screenshot. */}
              <div
                role="img"
                aria-label="Computador com um painel de análise aberto num espaço de trabalho moderno"
                className="relative h-[148px] overflow-hidden bg-[#252923] sm:h-[164px]"
                style={{
                  backgroundImage:
                    "url(https://images.unsplash.com/photo-1642177977596-36c73531208d?auto=format&fit=crop&fm=jpg&q=85&w=1600)",
                  backgroundPosition: "center 52%",
                  backgroundSize: "cover",
                }}
              >
                <div
                  aria-hidden
                  className="absolute inset-0 bg-[linear-gradient(90deg,rgba(9,13,17,.48),rgba(9,13,17,.12)_72%),linear-gradient(0deg,rgba(9,13,17,.34),transparent_64%)]"
                />
                <div className="absolute left-6 top-5 flex items-center gap-2.5 sm:left-8 sm:top-6">
                  <Image
                    src="/logo.jpg"
                    alt="Growy"
                    width={104}
                    height={30}
                    priority
                    className="h-[23px] w-auto object-contain"
                  />
                </div>
              </div>

              <div className="px-6 pb-7 pt-7 sm:px-9 sm:pb-8 sm:pt-8">
                <div className="mb-7">
                  <h1 className="mt-2.5 text-[30px] font-semibold leading-[1.04] tracking-[-.065em] text-[#20211D] sm:text-[33px]">
                    Entrar no painel.
                  </h1>
                  <p className="mt-2.5 max-w-[340px] text-[12px] leading-[1.7] text-[#72736B]">
                    Acompanha clientes, contratos e recebimentos num só lugar.
                  </p>
                </div>

                {notStaff && (
                  <div
                    role="alert"
                    className="mb-5 rounded-[10px] border border-[#B77A70]/25 bg-[#F5EAE6] px-3.5 py-3 text-[11px] leading-5 text-[#8A5148]"
                  >
                    A conta
                    {meUsername ? ` ${meUsername}` : " actual"} não tem
                    permissões para aceder ao Growy Control.
                  </div>
                )}

                <form onSubmit={login} className="space-y-[17px]">
                  <div className="space-y-2">
                    <Label
                      htmlFor="username"
                      className="text-[11px] font-semibold text-[#4D4E48]"
                    >
                      Utilizador
                    </Label>
                    <Input
                      id="username"
                      required
                      autoCapitalize="none"
                      autoComplete="username"
                      autoFocus
                      value={loginForm.username}
                      onChange={(event) =>
                        setLoginForm((value) => ({
                          ...value,
                          username: event.target.value,
                        }))
                      }
                      placeholder="O teu utilizador"
                      className="h-[47px] rounded-[9px] border-[#D9D7CF] bg-[#EAE8E0] px-3.5 text-[12px] text-[#20211D] shadow-none placeholder:text-[#99988F] transition-[border-color,background-color,box-shadow] duration-150 focus-visible:border-[#77796F] focus-visible:ring-2 focus-visible:ring-[#77796F]/15"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label
                      htmlFor="password"
                      className="text-[11px] font-semibold text-[#4D4E48]"
                    >
                      Palavra-passe
                    </Label>
                    <div className="relative">
                      <Input
                        id="password"
                        required
                        type={passwordVisible ? "text" : "password"}
                        autoComplete="current-password"
                        value={loginForm.password}
                        onChange={(event) =>
                          setLoginForm((value) => ({
                            ...value,
                            password: event.target.value,
                          }))
                        }
                        placeholder="Introduz a tua palavra-passe"
                        className="h-[47px] rounded-[9px] border-[#D9D7CF] bg-[#EAE8E0] px-3.5 pr-11 text-[12px] text-[#20211D] shadow-none placeholder:text-[#99988F] transition-[border-color,background-color,box-shadow] duration-150 focus-visible:border-[#77796F] focus-visible:ring-2 focus-visible:ring-[#77796F]/15"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setPasswordVisible((visible) => !visible)
                        }
                        aria-label={
                          passwordVisible
                            ? "Ocultar palavra-passe"
                            : "Mostrar palavra-passe"
                        }
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-2 text-[#77786F] transition-colors hover:bg-black/[.045] hover:text-[#20211D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#77796F]"
                      >
                        {passwordVisible ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {loginError && (
                    <p
                      role="alert"
                      aria-live="polite"
                      className="text-[11px] leading-5 text-[#9B5148]"
                    >
                      {loginError}
                    </p>
                  )}

                  <Button
                    type="submit"
                    disabled={loginBusy}
                    className="group mt-1 h-[47px] w-full rounded-[9px] bg-[#22231F] text-[12px] font-semibold text-[#F3F1EB] shadow-[0_1px_0_rgba(255,255,255,.08)_inset,0_5px_12px_rgba(28,29,25,.10)] transition-[background-color,transform,box-shadow] duration-200 hover:-translate-y-px hover:bg-[#34352F] hover:shadow-[0_9px_18px_rgba(28,29,25,.14)] disabled:translate-y-0 disabled:opacity-60"
                  >
                    <span>
                      {loginBusy ? "A validar acesso…" : "Entrar no Control"}
                    </span>
                    {!loginBusy && (
                      <ArrowUpRight className="ml-2 h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    )}
                  </Button>
                </form>

                <div className="mt-7 flex items-center justify-between gap-3 border-t border-[#DFDCD3] pt-4 text-[10px] text-[#85857C]">
                  <Link
                    href="/"
                    className="transition-colors hover:text-[#20211D]"
                  >
                    Voltar à Growy
                  </Link>
                </div>
              </div>
            </div>
          </motion.section>
        </main>
      );
    }

    return (
      <main
        data-theme={dark ? "dark" : "light"}
        className={cn(
          "min-h-screen w-full transition-colors duration-300",
          shell,
        )}
      >
        <div className="flex min-h-screen w-full items-start gap-3 p-3 sm:gap-4 sm:p-4 xl:p-5">
          {/* Desktop sidebar: superfície fixa, próxima da área de trabalho. */}
          <aside
            className={cn(
              "group/sidebar sticky top-4 z-40 hidden h-[calc(100vh-32px)] w-[68px] shrink-0 overflow-visible rounded-[16px] md:block",
              dark
                ? "border-white/[.08] bg-[#242421]"
                : "border-[#DDE2E4] bg-[#FBFAF6]",
            )}
          >
            <div
              className={cn(
                "absolute inset-y-0 left-0 flex w-[68px] flex-col overflow-hidden rounded-[16px] border transition-[width,box-shadow] duration-[260ms] ease-[cubic-bezier(.22,.75,.25,1)] group-hover/sidebar:w-[236px]",
                dark
                  ? "border-white/[.09] bg-[#282825] shadow-[0_18px_42px_rgba(0,0,0,.30)]"
                  : "border-[#DCE2E4] bg-[#FCFBF7] shadow-[0_12px_30px_rgba(13,24,38,.10)]",
              )}
            >
              <div
                className={cn(
                  "flex h-[68px] min-w-[236px] items-center border-b px-5",
                  line,
                )}
              >
                <Image
                  src="/logo.jpg"
                  alt="Growy"
                  width={108}
                  height={32}
                  className="h-[27px] w-auto object-contain"
                />
                <span
                  className={cn(
                    "ml-3 border-l pl-3 text-[10px] font-semibold uppercase tracking-[.15em]",
                    line,
                    muted,
                  )}
                >
                  Control
                </span>
              </div>

              <div className="min-w-[236px] px-3.5 pt-6">
                <p
                  className={cn(
                    "mb-3 px-3 text-[10px] font-semibold uppercase tracking-[.16em] opacity-0 transition-opacity duration-200 group-hover/sidebar:opacity-100",
                    muted,
                  )}
                >
                  Navegação
                </p>
                <nav className="space-y-1" aria-label="Navegação principal">
                  {TABS.map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setTab(id)}
                      aria-current={tab === id ? "page" : undefined}
                      className={cn(
                        "group relative flex h-[42px] w-full min-w-[204px] items-center gap-3 rounded-[10px] px-3 text-left text-[12px] font-medium transition-[background,color] duration-150",
                        tab === id
                          ? dark
                            ? "bg-white/[.085] text-[#F0F0ED]"
                            : "bg-[#F1F2EF] text-[#17191B]"
                          : dark
                            ? "text-[#A9A69D] hover:bg-white/[.045] hover:text-[#F3F1EB]"
                            : "text-[#737B86] hover:bg-[#17191B]/[.045] hover:text-[#17191B]",
                      )}
                    >
                      <Icon
                        className="h-[16px] w-[16px] shrink-0"
                        strokeWidth={1.8}
                      />
                      <span className="whitespace-nowrap opacity-0 transition-opacity duration-200 group-hover/sidebar:opacity-100">
                        {label}
                      </span>
                      {id === "clients" && (
                        <span
                          className={cn(
                            "ml-auto text-[10px] tabular-nums opacity-0 group-hover/sidebar:opacity-100",
                            muted,
                          )}
                        >
                          {clients.length}
                        </span>
                      )}
                      {tab === id && (
                        <ChevronRight className="ml-auto h-3.5 w-3.5 opacity-55" />
                      )}
                    </button>
                  ))}
                </nav>
              </div>

              <div className="mt-auto min-w-[236px] px-3.5 pb-4">
                <div
                  className={cn(
                    "flex min-w-[204px] items-center gap-3 border-t px-1 pt-4",
                    line,
                  )}
                >
                  <div
                    className={cn(
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold",
                      dark
                        ? "bg-white/[.10] text-[#F0F0ED]"
                        : "bg-[#F0F1ED] text-[#555B55]",
                    )}
                  >
                    {(meUsername || "G").slice(0, 1).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1 opacity-0 transition-opacity duration-150 group-hover/sidebar:opacity-100">
                    <p className="truncate text-[11px] font-semibold">
                      {meUsername || "Equipa Growy"}
                    </p>
                    <p className={cn("mt-0.5 text-[10px]", muted)}>
                      Operações
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={logout}
                    title="Terminar sessão"
                    aria-label="Terminar sessão"
                    className={cn(
                      "rounded-lg p-2 transition-colors",
                      muted,
                      dark
                        ? "hover:bg-white/[.07] hover:text-white"
                        : "hover:bg-black/[.045] hover:text-black",
                    )}
                  >
                    <LogOut className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </aside>

          <div
            className={cn(
              "min-h-[calc(100vh-32px)] min-w-0 flex-1 overflow-hidden rounded-[16px] border",
              dark
                ? "border-white/[.08] bg-[#242421]"
                : "border-[#DDE2E4] bg-[#FBFAF6]",
            )}
          >
            {/* Top bar */}
            <header
              className={cn(
                "sticky top-0 z-30 flex h-[64px] items-center justify-between border-b px-5 sm:px-7 xl:px-8",
                line,
                dark
                  ? "bg-[#242421]/95 backdrop-blur-xl"
                  : "bg-[#FCFBF7]/95 backdrop-blur-xl",
              )}
            >
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSidebarOpen(true)}
                  className={cn("rounded-lg p-2 md:hidden", muted)}
                  aria-label="Abrir navegação"
                >
                  <Menu className="h-4 w-4" />
                </button>
                <p
                  className={cn(
                    "truncate text-[11px] font-medium tracking-[.015em]",
                    muted,
                  )}
                >
                  Growy <span className="mx-1 opacity-40">/</span> Painel
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                <div
                  className={cn(
                    "hidden items-center gap-2 text-[10px] sm:flex",
                    muted,
                  )}
                  aria-live="polite"
                >
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      refreshing
                        ? dark
                          ? "animate-pulse bg-[#C5C1B6]"
                          : "animate-pulse bg-[#4D83C6]"
                        : pageError
                          ? "bg-[#8B9099]"
                          : "bg-[#75A68B]",
                    )}
                  />
                  <span>
                    {refreshing
                      ? "A actualizar"
                      : pageError
                        ? "Verificar ligação"
                        : "Sincronizado"}
                  </span>
                  {updatedAt && (
                    <span className="ml-1 opacity-60">
                      ·{" "}
                      {new Intl.DateTimeFormat("pt-AO", {
                        hour: "2-digit",
                        minute: "2-digit",
                      }).format(updatedAt)}
                    </span>
                  )}
                </div>
                <span
                  className={cn(
                    "hidden h-6 w-px sm:block",
                    dark ? "bg-white/10" : "bg-[#17191B]/[.09]",
                  )}
                />
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setDark((value) => !value)}
                  aria-label={
                    dark
                      ? "Mudar para tema claro"
                      : "Mudar para tema escuro"
                  }
                  className={cn(
                    "h-9 w-9 rounded-[10px]",
                    muted,
                    dark
                      ? "hover:bg-white/[.07] hover:text-[#F3F1EB]"
                      : "hover:bg-[#F7F7F2] hover:text-[#17191B]",
                  )}
                >
                  {dark ? (
                    <Sun className="h-4 w-4" />
                  ) : (
                    <Moon className="h-4 w-4" />
                  )}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => void load()}
                  disabled={refreshing}
                  className={cn(
                    "hidden h-9 gap-2 rounded-[10px] border px-3 text-[11px] shadow-none sm:flex",
                    line,
                    surface,
                    muted,
                  )}
                >
                  <RefreshCw
                    className={cn(
                      "h-3.5 w-3.5",
                      refreshing && "animate-spin",
                    )}
                  />
                  Actualizar
                </Button>
                <Button
                  onClick={() => openPayment()}
                  className={cn(
                    "h-9 gap-2 rounded-[10px] px-3.5 text-[11px] font-semibold shadow-none",
                    buttonPrimary,
                  )}
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">
                    Registar pagamento
                  </span>
                  <span className="sm:hidden">Adicionar</span>
                </Button>
              </div>
            </header>

            {/* Mobile navigation drawer */}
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
                    className="fixed inset-0 z-40 bg-[#171716]/55 backdrop-blur-[2px] md:hidden"
                  />
                  <motion.aside
                    initial={{ x: -286 }}
                    animate={{ x: 0 }}
                    exit={{ x: -286 }}
                    transition={
                      reduceMotion
                        ? { duration: 0 }
                        : {
                            type: "spring",
                            stiffness: 340,
                            damping: 34,
                          }
                    }
                    className={cn(
                      "fixed inset-y-0 left-0 z-50 flex w-[276px] flex-col border-r p-5 shadow-[18px_0_50px_rgba(8,13,22,.16)] md:hidden",
                      surface,
                      line,
                    )}
                  >
                    <div className="mb-9 flex items-center justify-between">
                      <Image
                        src="/logo.jpg"
                        alt="Growy"
                        width={108}
                        height={32}
                        className="h-6 w-auto object-contain"
                      />
                      <button
                        type="button"
                        onClick={() => setSidebarOpen(false)}
                        aria-label="Fechar menu"
                        className={muted}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <p
                      className={cn(
                        "mb-3 text-[10px] font-semibold uppercase tracking-[.16em]",
                        muted,
                      )}
                    >
                      Navegação
                    </p>
                    <nav className="space-y-1" aria-label="Navegação móvel">
                      {TABS.map(({ id, label, icon: Icon }) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => {
                            setTab(id);
                            setSidebarOpen(false);
                          }}
                          className={cn(
                            "flex h-11 w-full items-center gap-3 rounded-[11px] px-3 text-[12px] font-medium transition-colors",
                            tab === id
                              ? dark
                                ? "bg-white/[.10] text-[#F1EFE7]"
                                : "bg-[#4D83C6]/[.12] text-[#35689F]"
                              : dark
                                ? "text-[#A9A69D] hover:bg-white/[.05]"
                                : "text-[#777F8A] hover:bg-[#17191B]/[.04]",
                          )}
                        >
                          <Icon className="h-4 w-4" strokeWidth={1.8} />
                          {label}
                        </button>
                      ))}
                    </nav>
                    <div
                      className={cn(
                        "absolute inset-x-5 bottom-5 border-t pt-4",
                        line,
                      )}
                    >
                      <p className="text-[12px] font-semibold">
                        {meUsername || "Equipa Growy"}
                      </p>
                      <button
                        type="button"
                        onClick={logout}
                        className={cn(
                          "mt-3 flex items-center gap-2 text-[11px]",
                          muted,
                        )}
                      >
                        <LogOut className="h-3.5 w-3.5" /> Terminar sessão
                      </button>
                    </div>
                  </motion.aside>
                </>
              )}
            </AnimatePresence>

            <div className="w-full px-5 py-7 sm:px-7 sm:py-8 lg:px-8 xl:px-9 xl:py-9 2xl:px-10">
              <AnimatePresence>
                {notice && (
                  <motion.div
                    initial={
                      reduceMotion ? false : { opacity: 0, y: -7 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -7 }}
                    transition={pageTransition}
                    className={cn(
                      "mb-5 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-[11px]",
                      notice.tone === "success"
                        ? dark
                          ? "border-[#89A892]/25 bg-[#89A892]/[.10] text-[#C3D8C7]"
                          : "border-[#4D83C6]/25 bg-[#4D83C6]/[.09] text-[#35689F]"
                        : dark
                          ? "border-white/[.12] bg-white/[.05] text-[#CBC7BD]"
                          : "border-[#8B9099]/20 bg-[#F7F7F2] text-[#69717D]",
                    )}
                  >
                    <span className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5" /> {notice.message}
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotice(null)}
                      aria-label="Fechar aviso"
                      className="rounded-md p-1 opacity-70 transition-opacity hover:opacity-100"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              {pageError && (
                <div
                  role="alert"
                  className={cn(
                    "mb-5 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-[11px]",
                    dark
                      ? "border-white/10 bg-white/[.045] text-[#CBC7BD]"
                      : "border-[#E5E7E2] bg-[#F7F7F2] text-[#69717D]",
                  )}
                >
                  <span>{pageError}</span>
                  <button
                    type="button"
                    onClick={() => void load()}
                    className="shrink-0 font-semibold underline underline-offset-2"
                  >
                    Tentar novamente
                  </button>
                </div>
              )}

              <AnimatePresence mode="wait">
                {/* ---------------------------------------------------------------- */}
                {/* Overview                                                        */}
                {/* ---------------------------------------------------------------- */}
                {tab === "overview" && (
                  <motion.div
                    key="overview"
                    initial={
                      reduceMotion ? false : { opacity: 0, y: 7 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    exit={
                      reduceMotion ? undefined : { opacity: 0, y: -4 }
                    }
                    transition={pageTransition}
                  >
                    <div
                      className="mb-7 flex flex-col justify-between gap-4 border-b pb-5 sm:flex-row sm:items-end"
                      style={{
                        borderColor: dark ? "#242427" : "#E8EAE6",
                      }}
                    >
                      <div>
                        <p
                          className={cn(
                            "mb-2 text-[10px] font-medium uppercase tracking-[.16em]",
                            muted,
                          )}
                        >
                          Growy / Painel
                        </p>
                        <h1 className="text-[32px] font-semibold leading-none tracking-[-.065em] sm:text-[36px]">
                          Visão geral
                        </h1>
                        <p className={cn("mt-2 text-[12px]", muted)}>
                          O essencial da operação, num só lugar.
                        </p>
                      </div>
                      <div
                        className={cn(
                          "flex items-center gap-2 text-[11px]",
                          muted,
                        )}
                      >
                        <CalendarDays className="h-3.5 w-3.5" />
                        <span className="capitalize">{formattedDate}</span>
                      </div>
                    </div>

                    <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      <MetricTile
                        label="Total recebido"
                        value={
                          overview
                            ? fmtNumber(overview.arrecadado_total)
                            : "—"
                        }
                        unit={overview ? "Kz" : undefined}
                        note="Acumulado registado"
                        dark={dark}
                      />
                      <MetricTile
                        label="Recebido este mês"
                        value={
                          overview
                            ? fmtNumber(overview.arrecadado_mes)
                            : "—"
                        }
                        unit={overview ? "Kz" : undefined}
                        note="Mês em curso"
                        dark={dark}
                      />
                      <MetricTile
                        label="Clientes activos"
                        value={
                          overview ? String(overview.ativos) : "—"
                        }
                        note="Com acesso activo"
                        dark={dark}
                      />
                    </div>

                    <div className="mb-4 grid grid-cols-1 gap-4 2xl:grid-cols-[minmax(0,1.72fr)_minmax(270px,.78fr)]">
                      <Panel dark={dark}>
                        <div
                          className={cn(
                            "flex flex-wrap items-center justify-between gap-4 border-b px-5 py-4 sm:px-6",
                            line,
                          )}
                        >
                          <div>
                            <p
                              className={cn(
                                "text-[11px] font-medium",
                                muted,
                              )}
                            >
                              Pagamentos registados
                            </p>
                            <div className="mt-1.5 flex items-baseline gap-2.5">
                              <h2 className="text-[30px] font-semibold tracking-[-.065em] tabular-nums">
                                {fmt(chartTotal)}
                              </h2>
                              <span
                                className={cn("text-[10px]", muted)}
                              >
                                {range === "7d"
                                  ? "últimos 7 dias"
                                  : range === "30d"
                                    ? "últimos 30 dias"
                                    : "últimos 90 dias"}
                              </span>
                            </div>
                          </div>
                          <div
                            className={cn(
                              "flex items-center rounded-[8px] border p-[3px]",
                              dark
                                ? "border-white/[.09] bg-[#30302C]"
                                : "border-[#DDE2E4] bg-[#F5F4EF]",
                            )}
                          >
                            {(["7d", "30d", "90d"] as Range[]).map(
                              (item) => (
                                <button
                                  key={item}
                                  type="button"
                                  onClick={() => setRange(item)}
                                  aria-pressed={range === item}
                                  className={cn(
                                    "rounded-[6px] px-3 py-1.5 text-[10px] font-medium transition-colors",
                                    range === item
                                      ? dark
                                        ? "bg-white/[.12] text-[#F3F1EB]"
                                        : "bg-[#FBFAF6] text-[#080D16]"
                                      : muted,
                                  )}
                                >
                                  {item === "7d"
                                    ? "7D"
                                    : item === "30d"
                                      ? "30D"
                                      : "90D"}
                                </button>
                              ),
                            )}
                          </div>
                        </div>

                        <div className="growy-chart-frame px-3 pb-4 pt-5 sm:px-5">
                          <div className="h-[300px] w-full">
                            {refreshing && !overview ? (
                              <div className="flex h-full items-center justify-center">
                                <span
                                  className={cn(
                                    "h-5 w-5 animate-spin rounded-full border-2 border-current border-r-transparent",
                                    muted,
                                  )}
                                />
                                <span
                                  className={cn(
                                    "ml-3 text-[11px]",
                                    muted,
                                  )}
                                >
                                  A carregar movimento…
                                </span>
                              </div>
                            ) : chartHasValues ? (
                              <ResponsiveContainer
                                width="100%"
                                height="100%"
                              >
                                <AreaChart
                                  data={chartData}
                                  margin={{
                                    top: 10,
                                    right: 10,
                                    left: 2,
                                    bottom: 0,
                                  }}
                                >
                                  <defs>
                                    <linearGradient
                                      id="growyRevenueFill"
                                      x1="0"
                                      y1="0"
                                      x2="0"
                                      y2="1"
                                    >
                                      <stop
                                        offset="0%"
                                        stopColor={
                                          dark ? "#D1CDC1" : "#4C83C3"
                                        }
                                        stopOpacity={dark ? 0.17 : 0.16}
                                      />
                                      <stop
                                        offset="78%"
                                        stopColor={
                                          dark ? "#D1CDC1" : "#4C83C3"
                                        }
                                        stopOpacity={
                                          dark ? 0.04 : 0.035
                                        }
                                      />
                                      <stop
                                        offset="100%"
                                        stopColor={
                                          dark ? "#D1CDC1" : "#4C83C3"
                                        }
                                        stopOpacity={0}
                                      />
                                    </linearGradient>
                                  </defs>
                                  <CartesianGrid
                                    vertical={false}
                                    stroke={dark ? "#41413B" : "#E2E6E8"}
                                    strokeDasharray="2 7"
                                  />
                                  <XAxis
                                    dataKey="label"
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{
                                      fill: dark ? "#A09E96" : "#858F9A",
                                      fontSize: 10,
                                    }}
                                    tickMargin={13}
                                    minTickGap={32}
                                  />
                                  <YAxis
                                    axisLine={false}
                                    tickLine={false}
                                    width={66}
                                    tick={{
                                      fill: dark ? "#A09E96" : "#858F9A",
                                      fontSize: 9,
                                    }}
                                    tickFormatter={axisMoney}
                                    tickMargin={10}
                                    domain={[0, "auto"]}
                                    tickCount={5}
                                  />
                                  <Tooltip
                                    content={<ChartTooltip dark={dark} />}
                                    cursor={{
                                      stroke: dark
                                        ? "#8C897F"
                                        : "#B8C2CC",
                                      strokeDasharray: "2 5",
                                      strokeWidth: 1,
                                    }}
                                  />
                                  <Area
                                    type="monotone"
                                    dataKey="total"
                                    stroke={
                                      dark ? "#D2CEC2" : "#4C83C3"
                                    }
                                    strokeWidth={1.8}
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    fill="url(#growyRevenueFill)"
                                    activeDot={{
                                      r: 3.5,
                                      fill: dark
                                        ? "#F0ECE1"
                                        : "#315F91",
                                      stroke: dark
                                        ? "#292926"
                                        : "#FBFAF6",
                                      strokeWidth: 2,
                                    }}
                                    dot={false}
                                    isAnimationActive={!reduceMotion}
                                    animationDuration={650}
                                    animationEasing="ease-out"
                                  />
                                </AreaChart>
                              </ResponsiveContainer>
                            ) : (
                              <div className="flex h-full flex-col items-center justify-center text-center">
                                <p className="text-[12px] font-medium">
                                  Sem movimento neste período
                                </p>
                                <p
                                  className={cn(
                                    "mt-1.5 max-w-[270px] text-[11px] leading-5",
                                    muted,
                                  )}
                                >
                                  Os pagamentos registados vão aparecer aqui
                                  quando forem confirmados.
                                </p>
                                <Button
                                  onClick={() => openPayment()}
                                  className={cn(
                                    "mt-4 h-8 rounded-[8px] px-3 text-[10px]",
                                    buttonPrimary,
                                  )}
                                >
                                  Registar pagamento
                                </Button>
                              </div>
                            )}
                          </div>
                          <p
                            className={cn(
                              "mt-1 px-2 text-[9px] leading-4",
                              muted,
                            )}
                          >
                            Série baseada nos últimos 500 registos
                            financeiros devolvidos pelo sistema.
                          </p>
                        </div>
                      </Panel>

                      <Panel dark={dark}>
                        <div
                          className={cn(
                            "flex items-end justify-between border-b px-5 py-4",
                            line,
                          )}
                        >
                          <div>
                            <p
                              className={cn(
                                "text-[11px] font-medium",
                                muted,
                              )}
                            >
                              Estado dos contratos
                            </p>
                            <h2 className="mt-1 text-[34px] font-semibold leading-none tracking-[-.065em] tabular-nums">
                              {clients.length}
                            </h2>
                          </div>
                          <span
                            className={cn(
                              "pb-0.5 text-[10px]",
                              muted,
                            )}
                          >
                            restaurantes
                          </span>
                        </div>
                        <div className="space-y-[19px] px-5 py-5">
                          {[
                            {
                              label: "Activos",
                              value: overview?.ativos ?? 0,
                              tone: dark ? "#AFC2B2" : "#4C83C3",
                            },
                            {
                              label: "A expirar",
                              value: overview?.a_expirar ?? 0,
                              tone: dark ? "#C5C0B2" : "#4D83C6",
                            },
                            {
                              label: "Em tolerância",
                              value: overview?.em_tolerancia ?? 0,
                              tone: dark ? "#A39F94" : "#6B94C1",
                            },
                            {
                              label: "Pendentes",
                              value: overview?.pendentes ?? 0,
                              tone: dark ? "#85837A" : "#929EAA",
                            },
                            {
                              label: "Expirados",
                              value: overview?.expirados ?? 0,
                              tone: dark ? "#68675F" : "#A6AFB8",
                            },
                            {
                              label: "Suspensos",
                              value: overview?.suspensos ?? 0,
                              tone: dark ? "#4F4E49" : "#C7CAC4",
                            },
                          ].map((item) => (
                            <div key={item.label}>
                              <div className="mb-2 flex items-center justify-between">
                                <span
                                  className={cn("text-[11px]", muted)}
                                >
                                  {item.label}
                                </span>
                                <span className="text-[14px] font-semibold tracking-[-.025em] tabular-nums">
                                  {item.value}
                                </span>
                              </div>
                              <div
                                className={cn(
                                  "h-[4px] overflow-hidden rounded-full",
                                  dark
                                    ? "bg-white/[.075]"
                                    : "bg-[#E6E9E8]",
                                )}
                              >
                                <motion.div
                                  initial={
                                    reduceMotion
                                      ? false
                                      : { width: 0 }
                                  }
                                  animate={{
                                    width: `${
                                      clients.length
                                        ? Math.min(
                                            100,
                                            (item.value / clients.length) *
                                              100,
                                          )
                                        : 0
                                    }%`,
                                  }}
                                  transition={
                                    reduceMotion
                                      ? { duration: 0 }
                                      : {
                                          duration: 0.55,
                                          ease: "easeOut",
                                        }
                                  }
                                  className="h-full rounded-full"
                                  style={{
                                    backgroundColor: item.tone,
                                  }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => setTab("clients")}
                          className={cn(
                            "flex w-full items-center justify-between border-t px-5 py-3.5 text-[10px] font-medium transition-colors",
                            line,
                            dark
                              ? "text-[#D6D6D2] hover:bg-white/[.035]"
                              : "text-[#454B46] hover:bg-[#F7F8F5]",
                          )}
                        >
                          Ver carteira{" "}
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>
                      </Panel>
                    </div>

                    <div className="grid grid-cols-1 gap-4 2xl:grid-cols-[minmax(0,1.12fr)_minmax(320px,.88fr)]">
                      <Panel dark={dark}>
                        <div
                          className={cn(
                            "flex items-center justify-between border-b px-5 py-4",
                            line,
                          )}
                        >
                          <div>
                            <h3 className="text-[12px] font-semibold">
                              Atenção necessária
                            </h3>
                            <p
                              className={cn(
                                "mt-1 text-[10px]",
                                muted,
                              )}
                            >
                              Contratos que não estão activos.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setStatusFilter("all");
                              setTab("clients");
                            }}
                            className={cn(
                              "text-[10px] font-medium",
                              dark
                                ? "text-[#D0D0CC]"
                                : "text-[#555C55]",
                            )}
                          >
                            Ver clientes{" "}
                            <ArrowUpRight className="ml-1 inline h-3 w-3" />
                          </button>
                        </div>
                        <div
                          className="divide-y"
                          style={{
                            borderColor: dark ? "#41413B" : "#E2E6E8",
                          }}
                        >
                          {clients
                            .filter(
                              (client) =>
                                client.contract_status !== "active",
                            )
                            .slice(0, 5)
                            .map((client) => (
                              <div
                                key={client.slug}
                                className="flex items-center justify-between gap-3 px-5 py-3.5"
                              >
                                <div className="min-w-0">
                                  <p className="truncate text-[11px] font-medium">
                                    {client.name}
                                  </p>
                                  <p
                                    className={cn(
                                      "mt-1 truncate text-[10px]",
                                      muted,
                                    )}
                                  >
                                    {client.owner || client.slug}
                                  </p>
                                </div>
                                <div className="flex shrink-0 items-center gap-3">
                                  <StatusBadge
                                    status={client.contract_status}
                                    dark={dark}
                                  />
                                  <span
                                    className={cn(
                                      "hidden text-[10px] sm:block",
                                      muted,
                                    )}
                                  >
                                    {dateLabel(client.contract_ends_at)}
                                  </span>
                                </div>
                              </div>
                            ))}
                          {clients.length > 0 &&
                            clients.every(
                              (client) =>
                                client.contract_status === "active",
                            ) && (
                              <p
                                className={cn(
                                  "px-5 py-8 text-center text-[11px]",
                                  muted,
                                )}
                              >
                                Todos os contratos estão activos.
                              </p>
                            )}
                          {clients.length === 0 && (
                            <p
                              className={cn(
                                "px-5 py-8 text-center text-[11px]",
                                muted,
                              )}
                            >
                              Ainda não existem clientes registados.
                            </p>
                          )}
                        </div>
                      </Panel>

                      <Panel dark={dark}>
                        <div
                          className={cn(
                            "flex items-center justify-between border-b px-5 py-4",
                            line,
                          )}
                        >
                          <div>
                            <h3 className="text-[12px] font-semibold">
                              Actividade recente
                            </h3>
                            <p
                              className={cn(
                                "mt-1 text-[10px]",
                                muted,
                              )}
                            >
                              Últimas operações da equipa.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setTab("activity")}
                            className={cn(
                              "text-[10px] font-medium",
                              dark
                                ? "text-[#D0D0CC]"
                                : "text-[#555C55]",
                            )}
                          >
                            Ver tudo{" "}
                            <ArrowUpRight className="ml-1 inline h-3 w-3" />
                          </button>
                        </div>
                        <div
                          className="divide-y"
                          style={{
                            borderColor: dark ? "#41413B" : "#E2E6E8",
                          }}
                        >
                          {audit.slice(0, 5).map((event, index) => (
                            <div
                              key={`${event.when}-${index}`}
                              className="flex items-start gap-3 px-5 py-3.5"
                            >
                              <span
                                className={cn(
                                  "mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full",
                                  dark
                                    ? "bg-[#85858B]"
                                    : "bg-[#959B94]",
                                )}
                              />
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-[11px]">
                                  <span className="font-semibold">
                                    {event.who}
                                  </span>
                                  <span className={cn("mx-1.5", muted)}>
                                    ·
                                  </span>
                                  <span className={muted}>
                                    {event.action}
                                  </span>
                                </p>
                                <p
                                  className={cn(
                                    "mt-1 text-[10px]",
                                    muted,
                                  )}
                                >
                                  {event.restaurant_slug ||
                                    "Operação interna"}{" "}
                                  · {dateTimeLabel(event.when)}
                                </p>
                              </div>
                              {event.amount != null && (
                                <span className="shrink-0 text-[12px] font-semibold tabular-nums">
                                  {fmt(event.amount)}
                                </span>
                              )}
                            </div>
                          ))}
                          {audit.length === 0 && (
                            <p
                              className={cn(
                                "px-5 py-8 text-center text-[11px]",
                                muted,
                              )}
                            >
                              Sem actividade registada.
                            </p>
                          )}
                        </div>
                      </Panel>
                    </div>
                  </motion.div>
                )}

                {/* ---------------------------------------------------------------- */}
                {/* Clients                                                         */}
                {/* ---------------------------------------------------------------- */}
                {tab === "clients" && (
                  <motion.div
                    key="clients"
                    initial={
                      reduceMotion ? false : { opacity: 0, y: 7 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    exit={
                      reduceMotion ? undefined : { opacity: 0, y: -4 }
                    }
                    transition={pageTransition}
                  >
                    <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                      <SectionHeading
                        eyebrow="Gestão de clientes"
                        title="Clientes"
                        description="Carteira de restaurantes, estado dos contratos e gestão de acesso."
                        dark={dark}
                      />
                      <Button
                        onClick={() => openPayment()}
                        className={cn(
                          "h-9 gap-2 self-start rounded-[10px] px-3.5 text-[11px] font-semibold",
                          buttonPrimary,
                        )}
                      >
                        <Plus className="h-3.5 w-3.5" /> Registar pagamento
                      </Button>
                    </div>

                    <Panel dark={dark}>
                      <div
                        className={cn(
                          "flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5",
                          line,
                        )}
                      >
                        <div className="relative w-full sm:max-w-[330px]">
                          <Search
                            className={cn(
                              "absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2",
                              muted,
                            )}
                          />
                          <Input
                            value={search}
                            onChange={(event) =>
                              setSearch(event.target.value)
                            }
                            placeholder="Pesquisar restaurante, responsável…"
                            aria-label="Pesquisar clientes"
                            className={cn(
                              "h-10 rounded-[10px] pl-9 text-[11px] shadow-none",
                              dark
                                ? "focus-visible:ring-white/15"
                                : "focus-visible:ring-[#4D83C6]/25",
                              control,
                            )}
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <span
                            className={cn(
                              "hidden text-[10px] sm:inline",
                              muted,
                            )}
                          >
                            Filtrar por
                          </span>
                          <Select
                            value={statusFilter}
                            onValueChange={setStatusFilter}
                          >
                            <SelectTrigger
                              className={cn(
                                "h-10 w-full rounded-[10px] text-[11px] shadow-none sm:w-[184px]",
                                control,
                              )}
                            >
                              <SelectValue placeholder="Estado do contrato" />
                            </SelectTrigger>
                            <SelectContent
                              className={
                                dark
                                  ? "border-white/[.10] bg-[#292926] text-[#F3F1EB]"
                                  : "border-[#E1E4DF] bg-[#F7F7F2] text-[#101A29]"
                              }
                            >
                              {FILTERS.map((filter) => (
                                <SelectItem
                                  key={filter.value}
                                  value={filter.value}
                                  className="text-[11px]"
                                >
                                  {filter.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <span
                            className={cn(
                              "hidden whitespace-nowrap text-[10px] sm:inline",
                              muted,
                            )}
                          >
                            {filteredClients.length} resultados
                          </span>
                        </div>
                      </div>

                      {filteredClients.length ? (
                        <div className="overflow-x-auto">
                          <table className="w-full min-w-[850px] text-left">
                            <thead
                              className={cn(
                                "text-[9px] font-semibold uppercase tracking-[.13em]",
                                dark
                                  ? "bg-white/[.025] text-[#A6A39A]"
                                  : "bg-[#F8F9F6] text-[#9299A2]",
                              )}
                            >
                              <tr>
                                <th className="px-5 py-3.5">
                                  Restaurante
                                </th>
                                <th className="px-4 py-3.5">
                                  Responsável
                                </th>
                                <th className="px-4 py-3.5">
                                  Contrato
                                </th>
                                <th className="px-4 py-3.5">
                                  Último pagamento
                                </th>
                                <th className="px-4 py-3.5">
                                  Termina em
                                </th>
                                <th className="px-5 py-3.5 text-right">
                                  Acções
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {filteredClients.map((client) => (
                                <tr
                                  key={client.slug}
                                  className={cn(
                                    "border-t transition-colors",
                                    line,
                                    dark
                                      ? "hover:bg-white/[.025]"
                                      : "hover:bg-[#FAFBF9]",
                                  )}
                                >
                                  <td className="px-5 py-4">
                                    <p className="text-[12px] font-semibold">
                                      {client.name}
                                    </p>
                                    <p
                                      className={cn(
                                        "mt-1 font-mono text-[10px]",
                                        muted,
                                      )}
                                    >
                                      {client.slug}
                                    </p>
                                  </td>
                                  <td className="px-4 py-4">
                                    <p className="text-[11px]">
                                      {client.owner || "—"}
                                    </p>
                                    <p
                                      className={cn(
                                        "mt-1 text-[10px]",
                                        muted,
                                      )}
                                    >
                                      {client.whatsapp || "Sem contacto"}
                                    </p>
                                  </td>
                                  <td className="px-4 py-4">
                                    <StatusBadge
                                      status={client.contract_status}
                                      dark={dark}
                                    />
                                  </td>
                                  <td className="px-4 py-4">
                                    <p className="text-[13px] font-semibold tracking-[-.025em] tabular-nums">
                                      {client.last_payment_amount != null
                                        ? fmt(client.last_payment_amount)
                                        : "—"}
                                    </p>
                                    <p
                                      className={cn(
                                        "mt-1 text-[10px]",
                                        muted,
                                      )}
                                    >
                                      {dateLabel(client.last_payment_at)}
                                    </p>
                                  </td>
                                  <td
                                    className={cn(
                                      "px-4 py-4 text-[12px]",
                                      muted,
                                    )}
                                  >
                                    {dateLabel(client.contract_ends_at)}
                                  </td>
                                  <td className="px-5 py-4 text-right">
                                    <div className="inline-flex items-center gap-1.5">
                                      <Button
                                        onClick={() =>
                                          openPayment(client)
                                        }
                                        variant="outline"
                                        className={cn(
                                          "h-8 rounded-[8px] border px-2.5 text-[10px] shadow-none",
                                          line,
                                          dark
                                            ? "bg-transparent text-[#D2CEC2] hover:bg-white/[.05]"
                                            : "bg-[#F7F7F2] text-[#35689F] hover:bg-[#FAFAF7]",
                                        )}
                                      >
                                        <Plus className="mr-1 h-3 w-3" />{" "}
                                        Pagamento
                                      </Button>
                                      <details className="group relative">
                                        <summary
                                          className={cn(
                                            "flex h-8 w-8 cursor-pointer list-none items-center justify-center rounded-[8px] transition-colors [&::-webkit-details-marker]:hidden",
                                            muted,
                                            dark
                                              ? "hover:bg-white/[.07]"
                                              : "hover:bg-[#17191B]/[.05]",
                                          )}
                                          aria-label={`Mais acções para ${client.name}`}
                                        >
                                          <MoreHorizontal className="h-4 w-4" />
                                        </summary>
                                        <div
                                          className={cn(
                                            "absolute right-0 top-9 z-20 w-44 rounded-xl border p-1 text-left shadow-[0_18px_42px_rgba(4,10,20,.22)]",
                                            dark
                                              ? "border-white/[.10] bg-[#292926]"
                                              : "border-[#E7E9E5] bg-[#F7F7F2]",
                                          )}
                                        >
                                          <button
                                            type="button"
                                            onClick={(event) => {
                                              const details =
                                                event.currentTarget.closest(
                                                  "details",
                                                );
                                              if (details) {
                                                details.open = false;
                                              }
                                              const action: ContractAction =
                                                client.contract_status ===
                                                "suspended"
                                                  ? "reactivate"
                                                  : [
                                                        "pending",
                                                        "expired",
                                                        "grace",
                                                      ].includes(
                                                        client.contract_status,
                                                      )
                                                    ? "activate"
                                                    : "suspend";
                                              setContractAction({
                                                client,
                                                action,
                                              });
                                            }}
                                            className={cn(
                                              "flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-[11px] transition-colors",
                                              dark
                                                ? "text-[#D9D5CA] hover:bg-[#F7F7F2]/[.06]"
                                                : "text-[#4D5663] hover:bg-[#F5F6F3]",
                                            )}
                                          >
                                            {client.contract_status ===
                                            "suspended" ? (
                                              <ShieldCheck className="h-3.5 w-3.5" />
                                            ) : (
                                              <ShieldOff className="h-3.5 w-3.5" />
                                            )}
                                            {client.contract_status ===
                                            "suspended"
                                              ? "Reactivar acesso"
                                              : [
                                                    "pending",
                                                    "expired",
                                                    "grace",
                                                  ].includes(
                                                    client.contract_status,
                                                  )
                                                ? "Activar contrato · 90 dias"
                                                : "Suspender acesso"}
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
                          title={
                            clients.length
                              ? "Nenhum resultado"
                              : "Ainda sem clientes"
                          }
                          description={
                            clients.length
                              ? "Ajusta a pesquisa ou o estado seleccionado para encontrar clientes."
                              : "Os restaurantes registados no Growy Control vão aparecer nesta carteira."
                          }
                          action={
                            clients.length ? undefined : (
                              <Button
                                onClick={() => void load()}
                                variant="outline"
                                className={cn(
                                  "h-8 rounded-lg border px-3 text-[10px]",
                                  line,
                                  surface,
                                )}
                              >
                                Actualizar carteira
                              </Button>
                            )
                          }
                        />
                      )}
                      <div
                        className={cn(
                          "flex flex-wrap items-center justify-between gap-2 border-t px-5 py-3 text-[10px]",
                          line,
                          muted,
                        )}
                      >
                        <span>
                          A mostrar {filteredClients.length} de{" "}
                          {clients.length} clientes
                        </span>
                        <span>Dados sincronizados com Growy Control</span>
                      </div>
                    </Panel>
                  </motion.div>
                )}

                {/* ---------------------------------------------------------------- */}
                {/* Payments                                                        */}
                {/* ---------------------------------------------------------------- */}
                {tab === "payments" && (
                  <motion.div
                    key="payments"
                    initial={
                      reduceMotion ? false : { opacity: 0, y: 7 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    exit={
                      reduceMotion ? undefined : { opacity: 0, y: -4 }
                    }
                    transition={pageTransition}
                  >
                    <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                      <SectionHeading
                        eyebrow="Receita & pagamentos"
                        title="Pagamentos"
                        description="Registos de pagamentos confirmados e evolução de recebimentos."
                        dark={dark}
                      />
                      <Button
                        onClick={() => openPayment()}
                        className={cn(
                          "h-9 gap-2 self-start rounded-[10px] px-3.5 text-[11px] font-semibold",
                          buttonPrimary,
                        )}
                      >
                        <Plus className="h-3.5 w-3.5" /> Novo pagamento
                      </Button>
                    </div>

                    <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      <MetricTile
                        label="Total recebido"
                        value={
                          overview
                            ? fmtNumber(overview.arrecadado_total)
                            : "—"
                        }
                        unit={overview ? "Kz" : undefined}
                        note="Acumulado de pagamentos registados"
                        dark={dark}
                      />
                      <MetricTile
                        label="Recebido este mês"
                        value={
                          overview
                            ? fmtNumber(overview.arrecadado_mes)
                            : "—"
                        }
                        unit={overview ? "Kz" : undefined}
                        note="Entradas no mês actual"
                        dark={dark}
                      />
                      <MetricTile
                        label="Pagamentos registados"
                        value={String(paymentEvents.length)}
                        note="Histórico financeiro disponível"
                        dark={dark}
                      />
                    </div>

                    <Panel dark={dark}>
                      <div
                        className={cn(
                          "flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4",
                          line,
                        )}
                      >
                        <div>
                          <h2 className="text-[12px] font-semibold">
                            Registos de pagamentos
                          </h2>
                          <p
                            className={cn(
                              "mt-1 text-[10px]",
                              muted,
                            )}
                          >
                            Histórico financeiro dos restaurantes.
                          </p>
                        </div>
                        <span
                          className={cn(
                            "rounded-full border px-2.5 py-1 text-[10px]",
                            dark
                              ? "border-white/[.10] bg-white/[.04] text-[#BCB9B0]"
                              : "border-[#E7E9E5] bg-[#F4F5F1] text-[#66717E]",
                          )}
                        >
                          {paymentEvents.length} registos
                        </span>
                      </div>
                      {paymentEvents.length ? (
                        <div className="overflow-x-auto">
                          <table className="w-full min-w-[680px] text-left">
                            <thead
                              className={cn(
                                "text-[9px] font-semibold uppercase tracking-[.13em]",
                                dark
                                  ? "bg-white/[.025] text-[#A6A39A]"
                                  : "bg-[#F8F9F6] text-[#9299A2]",
                              )}
                            >
                              <tr>
                                <th className="px-5 py-3.5">
                                  Cliente / restaurante
                                </th>
                                <th className="px-4 py-3.5">Método</th>
                                <th className="px-4 py-3.5">Data</th>
                                <th className="px-4 py-3.5">
                                  Referência
                                </th>
                                <th className="px-5 py-3.5 text-right">
                                  Montante
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {paymentEvents.map((event) => (
                                <tr
                                  key={event.id}
                                  className={cn(
                                    "border-t transition-colors",
                                    line,
                                    dark
                                      ? "hover:bg-white/[.025]"
                                      : "hover:bg-[#F4F6F5]",
                                  )}
                                >
                                  <td className="px-5 py-4">
                                    <p className="text-[12px] font-semibold">
                                      {event.restaurant_name ||
                                        event.restaurant_slug ||
                                        "—"}
                                    </p>
                                    <p
                                      className={cn(
                                        "mt-1 font-mono text-[10px]",
                                        muted,
                                      )}
                                    >
                                      {event.restaurant_slug || "—"}
                                    </p>
                                  </td>
                                  <td
                                    className={cn(
                                      "px-4 py-4 text-[11px] font-medium",
                                      muted,
                                    )}
                                  >
                                    {event.method || "—"}
                                  </td>
                                  <td
                                    className={cn(
                                      "px-4 py-4 text-[12px]",
                                      muted,
                                    )}
                                  >
                                    {dateTimeLabel(event.received_at)}
                                  </td>
                                  <td
                                    className={cn(
                                      "max-w-[240px] truncate px-4 py-4 text-[11px]",
                                      muted,
                                    )}
                                    title={
                                      event.reference ||
                                      event.notes ||
                                      "—"
                                    }
                                  >
                                    {event.reference ||
                                      event.notes ||
                                      "—"}
                                  </td>
                                  <td className="px-5 py-4 text-right text-[15px] font-semibold tracking-[-.035em] tabular-nums">
                                    {fmt(event.amount)}
                                  </td>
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
                          action={
                            <Button
                              onClick={() => openPayment()}
                              className={cn(
                                "h-8 rounded-lg px-3 text-[10px]",
                                buttonPrimary,
                              )}
                            >
                              Registar primeiro pagamento
                            </Button>
                          }
                        />
                      )}
                      <div
                        className={cn(
                          "border-t px-5 py-3 text-[10px] leading-4",
                          line,
                          muted,
                        )}
                      >
                        A lista apresenta os pagamentos devolvidos pelo
                        registo financeiro (máximo de 500 nesta sessão).
                      </div>
                    </Panel>
                  </motion.div>
                )}

                {/* ---------------------------------------------------------------- */}
                {/* Activity                                                        */}
                {/* ---------------------------------------------------------------- */}
                {tab === "activity" && (
                  <motion.div
                    key="activity"
                    initial={
                      reduceMotion ? false : { opacity: 0, y: 7 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    exit={
                      reduceMotion ? undefined : { opacity: 0, y: -4 }
                    }
                    transition={pageTransition}
                  >
                    <div className="mb-6">
                      <SectionHeading
                        eyebrow="Histórico de operações"
                        title="Actividade"
                        description="Rastreabilidade das operações executadas pela equipa Growy."
                        dark={dark}
                      />
                    </div>

                    <Panel dark={dark}>
                      <div
                        className={cn(
                          "flex items-center justify-between border-b px-5 py-4",
                          line,
                        )}
                      >
                        <div>
                          <h2 className="text-[12px] font-semibold">
                            Registo de auditoria
                          </h2>
                          <p
                            className={cn(
                              "mt-1 text-[10px]",
                              muted,
                            )}
                          >
                            Eventos mais recentes devolvidos pelo sistema.
                          </p>
                        </div>
                        <span
                          className={cn(
                            "rounded-full border px-2.5 py-1 text-[10px]",
                            dark
                              ? "border-white/[.10] bg-[#F7F7F2]/[.04] text-[#BCB9B0]"
                              : "border-[#E7E9E5] bg-[#F7F8F5] text-[#737B87]",
                          )}
                        >
                          {audit.length} eventos
                        </span>
                      </div>

                      {audit.length ? (
                        <div
                          className="divide-y"
                          style={{
                            borderColor: dark
                              ? "rgba(255,255,255,.07)"
                              : "#ECEEEA",
                          }}
                        >
                          {audit.map((event, index) => (
                            <div
                              key={`${event.when}-${index}`}
                              className="flex gap-4 px-5 py-4 sm:px-6"
                            >
                              <div className="relative flex w-8 shrink-0 justify-center">
                                <span
                                  className={cn(
                                    "relative z-10 mt-1 flex h-7 w-7 items-center justify-center rounded-full border",
                                    dark
                                      ? "border-white/[.12] bg-white/[.06] text-[#D2CEC2]"
                                      : "border-[#4D83C6]/25 bg-[#4D83C6]/[.09] text-[#35689F]",
                                  )}
                                >
                                  <Activity
                                    className="h-3.5 w-3.5"
                                    strokeWidth={1.65}
                                  />
                                </span>
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-center">
                                  <p className="text-[11px]">
                                    <span className="font-semibold">
                                      {event.who}
                                    </span>
                                    <span className={cn("mx-2", muted)}>
                                      ·
                                    </span>
                                    <span className={muted}>
                                      {event.action}
                                    </span>
                                  </p>
                                  <time
                                    className={cn(
                                      "text-[10px]",
                                      muted,
                                    )}
                                  >
                                    {dateTimeLabel(event.when)}
                                  </time>
                                </div>
                                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                                  <span
                                    className={cn(
                                      "font-mono text-[10px]",
                                      dark
                                        ? "text-[#D2CEC2]"
                                        : "text-[#35689F]",
                                    )}
                                  >
                                    {event.restaurant_slug ||
                                      "Operação interna"}
                                  </span>
                                  {event.amount != null && (
                                    <span className="text-[13px] font-semibold tabular-nums">
                                      {fmt(event.amount)}
                                    </span>
                                  )}
                                </div>
                                {event.notes && (
                                  <p
                                    className={cn(
                                      "mt-1.5 text-[11px] leading-4",
                                      muted,
                                    )}
                                  >
                                    {event.notes}
                                  </p>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <EmptyState
                          dark={dark}
                          title="Ainda não existem eventos"
                          description="As operações executadas pela equipa serão apresentadas aqui."
                        />
                      )}
                      <div
                        className={cn(
                          "border-t px-5 py-3 text-[10px]",
                          line,
                          muted,
                        )}
                      >
                        Máximo de 200 eventos carregados nesta sessão.
                      </div>
                    </Panel>
                  </motion.div>
                )}
              </AnimatePresence>

              <footer
                className={cn(
                  "mt-10 flex flex-col justify-between gap-2 border-t pt-5 text-[9px] sm:flex-row sm:items-center",
                  line,
                  muted,
                )}
              >
                <span className="font-semibold tracking-[.13em]">
                  GROWY CONTROL{" "}
                  <span className="mx-1 opacity-40">/</span> OPERAÇÕES
                  INTERNAS
                </span>
                <span>Ambiente privado · Acesso restrito à equipa</span>
              </footer>
            </div>
          </div>
        </div>

        {/* Payment dialog */}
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
          <DialogContent
            className={cn(
              "max-h-[90dvh] max-w-[460px] gap-0 overflow-y-auto overscroll-contain rounded-[20px] p-0 shadow-[0_28px_80px_rgba(4,10,20,.32)]",
              dark
                ? "border-white/[.10] bg-[#292926] text-[#F3F1EB]"
                : "border-[#E7E9E5] bg-[#FBFCFA] text-[#17191B]",
            )}
          >
            <DialogHeader
              className={cn(
                "border-b px-6 py-5 text-left",
                line,
              )}
            >
              <div
                className={cn(
                  "mb-3 flex h-10 w-10 items-center justify-center rounded-[12px] border",
                  dark
                    ? "border-white/[.12] bg-white/[.06] text-[#D2CEC2]"
                    : "border-[#4D83C6]/20 bg-[#4D83C6]/[.09] text-[#35689F]",
                )}
              >
                <CreditCard
                  className="h-[18px] w-[18px]"
                  strokeWidth={1.7}
                />
              </div>
              <DialogTitle className="text-[16px] font-semibold tracking-[-.04em]">
                Registar pagamento
              </DialogTitle>
              <DialogDescription
                className={cn(
                  "text-[11px] leading-5",
                  muted,
                )}
              >
                Regista apenas pagamentos já confirmados externamente. O
                contrato será estendido por 90 dias.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={recordPayment}>
              <div className="space-y-4 px-6 py-5">
                {!payFor && (
                  <div className="space-y-2">
                    <Label
                      className={cn(
                        "text-[11px] font-medium",
                        dark
                          ? "text-[#BBB8AE]"
                          : "text-[#626A76]",
                      )}
                    >
                      Restaurante
                    </Label>
                    <Select
                      value={paymentClientSlug}
                      onValueChange={setPaymentClientSlug}
                    >
                      <SelectTrigger
                        className={cn(
                          "h-11 rounded-[10px] text-[12px]",
                          control,
                        )}
                      >
                        <SelectValue placeholder="Seleccionar restaurante" />
                      </SelectTrigger>
                      <SelectContent
                        className={
                          dark
                            ? "border-white/[.10] bg-[#292926] text-[#F3F1EB]"
                            : "border-[#E1E4DF] bg-[#F7F7F2] text-[#101A29]"
                        }
                      >
                        {clients.map((client) => (
                          <SelectItem
                            key={client.slug}
                            value={client.slug}
                            className="text-[12px]"
                          >
                            {client.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <div
                  className={cn(
                    "rounded-[11px] border px-4 py-3",
                    dark
                      ? "border-white/[.08] bg-white/[.035]"
                      : "border-[#E7E9E5] bg-[#F7F7F2]",
                  )}
                >
                  <p
                    className={cn(
                      "text-[9px] font-semibold uppercase tracking-[.12em]",
                      muted,
                    )}
                  >
                    Cliente seleccionado
                  </p>
                  <p className="mt-1 text-[12px] font-semibold">
                    {clients.find(
                      (client) =>
                        client.slug === paymentClientSlug,
                    )?.name ?? "Selecciona um restaurante"}
                  </p>
                  <p
                    className={cn(
                      "mt-0.5 font-mono text-[10px]",
                      muted,
                    )}
                  >
                    {paymentClientSlug || "—"}
                  </p>
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="payment-amount"
                    className={cn(
                      "text-[11px] font-medium",
                      dark
                        ? "text-[#BBB8AE]"
                        : "text-[#626A76]",
                    )}
                  >
                    Valor recebido (Kz)
                  </Label>
                  <Input
                    id="payment-amount"
                    required
                    min="1"
                    step="1"
                    type="number"
                    inputMode="numeric"
                    value={pay.amount}
                    onChange={(event) =>
                      setPay((value) => ({
                        ...value,
                        amount: event.target.value,
                      }))
                    }
                    className={cn(
                      "h-11 rounded-[10px] text-[12px] tabular-nums",
                      dark
                        ? "focus-visible:ring-white/15"
                        : "focus-visible:ring-[#4D83C6]/20",
                      control,
                    )}
                  />
                </div>

                <div className="space-y-2">
                  <Label
                    className={cn(
                      "text-[11px] font-medium",
                      dark
                        ? "text-[#BBB8AE]"
                        : "text-[#626A76]",
                    )}
                  >
                    Método de pagamento
                  </Label>
                  <Select
                    value={pay.method}
                    onValueChange={(value) =>
                      setPay((current) => ({
                        ...current,
                        method: value,
                      }))
                    }
                  >
                    <SelectTrigger
                      className={cn(
                        "h-11 rounded-[10px] text-[12px]",
                        control,
                      )}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent
                      className={
                        dark
                          ? "border-white/[.10] bg-[#292926] text-[#F3F1EB]"
                          : "border-[#E1E4DF] bg-[#F7F7F2] text-[#101A29]"
                      }
                    >
                      <SelectItem value="wipay">WiPay</SelectItem>
                      <SelectItem value="kursinha">Kursinha</SelectItem>
                      <SelectItem value="transfer">
                        Transferência
                      </SelectItem>
                      <SelectItem value="cash">Numerário</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="payment-reference"
                    className={cn(
                      "text-[11px] font-medium",
                      dark
                        ? "text-[#BBB8AE]"
                        : "text-[#626A76]",
                    )}
                  >
                    Referência{" "}
                    <span className={cn("font-normal", muted)}>
                      (opcional)
                    </span>
                  </Label>
                  <Input
                    id="payment-reference"
                    value={pay.reference}
                    onChange={(event) =>
                      setPay((value) => ({
                        ...value,
                        reference: event.target.value,
                      }))
                    }
                    placeholder="ID ou referência da transacção"
                    className={cn(
                      "h-11 rounded-[10px] text-[12px]",
                      control,
                    )}
                  />
                </div>

                <div
                  className={cn(
                    "flex items-center justify-between rounded-[11px] border px-4 py-3",
                    dark
                      ? "border-white/[.10] bg-white/[.045]"
                      : "border-[#4D83C6]/20 bg-[#4D83C6]/[.055]",
                  )}
                >
                  <div>
                    <p
                      className={cn(
                        "text-[11px] font-semibold",
                        dark
                          ? "text-[#D2CEC2]"
                          : "text-[#315F91]",
                      )}
                    >
                      Extensão contratual
                    </p>
                    <p
                      className={cn(
                        "mt-0.5 text-[10px]",
                        muted,
                      )}
                    >
                      Aplicada ao confirmar o registo
                    </p>
                  </div>
                  <span
                    className={cn(
                      "text-[12px] font-semibold",
                      dark
                        ? "text-[#D2CEC2]"
                        : "text-[#35689F]",
                    )}
                  >
                    +90 dias
                  </span>
                </div>

                {paymentError && (
                  <p
                    role="alert"
                    className={cn(
                      "text-[11px] leading-5",
                      dark
                        ? "text-[#D2CEC2]"
                        : "text-[#35689F]",
                    )}
                  >
                    {paymentError}
                  </p>
                )}
              </div>

              <DialogFooter
                className={cn(
                  "flex-row justify-end gap-2 border-t px-6 py-4",
                  line,
                  dark ? "bg-white/[.02]" : "bg-[#F8F9F6]",
                )}
              >
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setPaymentOpen(false)}
                  className={cn(
                    "h-9 rounded-[9px] px-4 text-[11px]",
                    muted,
                    dark
                      ? "hover:bg-[#F7F7F2]/[.06]"
                      : "hover:bg-[#17191B]/[.045]",
                  )}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={paymentBusy}
                  className={cn(
                    "h-9 rounded-[9px] px-4 text-[11px] font-semibold",
                    buttonPrimary,
                  )}
                >
                  {paymentBusy
                    ? "A registar…"
                    : "Confirmar pagamento"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Contract action confirmation */}
        <AlertDialog
          open={Boolean(contractAction)}
          onOpenChange={(open) =>
            !open && !contractBusy && setContractAction(null)
          }
        >
          <AlertDialogContent
            className={cn(
              "max-w-[420px] rounded-[20px]",
              dark
                ? "border-white/[.10] bg-[#292926] text-[#F3F1EB]"
                : "border-[#E7E9E5] bg-[#FBFCFA] text-[#17191B]",
            )}
          >
            <AlertDialogHeader>
              <div
                className={cn(
                  "mb-1 flex h-10 w-10 items-center justify-center rounded-[12px] border",
                  dark
                    ? "border-white/[.12] bg-white/[.06] text-[#D2CEC2]"
                    : "border-[#4D83C6]/20 bg-[#4D83C6]/[.09] text-[#35689F]",
                )}
              >
                {contractAction?.action === "suspend" ? (
                  <ShieldOff className="h-4 w-4" strokeWidth={1.7} />
                ) : (
                  <ShieldCheck
                    className="h-4 w-4"
                    strokeWidth={1.7}
                  />
                )}
              </div>
              <AlertDialogTitle className="text-[15px] tracking-[-.035em]">
                {contractAction?.action === "suspend"
                  ? "Suspender acesso?"
                  : contractAction?.action === "activate"
                    ? "Activar contrato?"
                    : "Reactivar acesso?"}
              </AlertDialogTitle>
              <AlertDialogDescription
                className={cn(
                  "text-[11px] leading-5",
                  muted,
                )}
              >
                {contractAction?.action === "suspend"
                  ? `O acesso de ${contractAction?.client.name ?? "este cliente"} será suspenso. Esta operação ficará registada na auditoria.`
                  : contractAction?.action === "activate"
                    ? `O contrato de ${contractAction?.client.name ?? "este cliente"} será activado por 90 dias.`
                    : `O acesso de ${contractAction?.client.name ?? "este cliente"} será reactivado. Confirma que a situação contratual está regularizada.`}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="mt-2 gap-2 sm:gap-2">
              <AlertDialogCancel
                disabled={contractBusy}
                className={cn(
                  "h-9 rounded-[9px] text-[11px]",
                  dark
                    ? "border-white/10 bg-transparent text-[#C8C4B9] hover:bg-[#F7F7F2]/[.06]"
                    : "border-[#E1E4DF] bg-[#F7F7F2] text-[#626A76]",
                )}
              >
                Cancelar
              </AlertDialogCancel>
              <AlertDialogAction
                disabled={contractBusy}
                onClick={(event) => {
                  event.preventDefault();
                  void runContractAction();
                }}
                className={cn(
                  "h-9 rounded-[9px] px-4 text-[11px] font-semibold",
                  buttonPrimary,
                )}
              >
                {contractBusy
                  ? "A actualizar…"
                  : contractAction?.action === "suspend"
                    ? "Suspender acesso"
                    : contractAction?.action === "activate"
                      ? "Activar por 90 dias"
                      : "Reactivar acesso"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <style jsx global>{`
          :root {
            --growy-midnight: #080d16;
            --growy-ivory: #f3f1eb;
            --growy-slate: #8b96a8;
          }
          html {
            scroll-behavior: smooth;
            scrollbar-gutter: stable;
            background: #ecefea;
          }
          html:has(main[data-theme="dark"]) {
            background: #191918;
          }
          html:has(main[data-theme="login"]) {
            background: #f3f1eb;
          }
          body {
            font-feature-settings: "ss01" on, "cv11" on;
            text-rendering: optimizeLegibility;
            -webkit-font-smoothing: antialiased;
            -moz-osx-font-smoothing: grayscale;
          }
          .growy-metric-card {
            transition:
              transform 0.2s cubic-bezier(0.2, 0.7, 0.2, 1),
              border-color 0.2s ease,
              box-shadow 0.2s ease;
          }
          .growy-metric-card:hover {
            transform: translateY(-2px);
            border-color: rgba(112, 120, 112, 0.42);
            box-shadow:
              0 2px 5px rgba(13, 24, 38, 0.035),
              0 18px 34px rgba(13, 24, 38, 0.075);
          }
          [data-theme="dark"] .growy-metric-card:hover {
            border-color: rgba(235, 232, 220, 0.19);
            box-shadow:
              0 1px 0 rgba(255, 255, 255, 0.04) inset,
              0 20px 42px rgba(0, 0, 0, 0.28);
          }
          [data-theme="dark"] .growy-panel {
            box-shadow:
              0 1px 0 rgba(255, 255, 255, 0.035) inset,
              0 18px 40px rgba(0, 0, 0, 0.2);
          }
          .growy-panel {
            background-clip: padding-box;
          }
          @media (hover: none) {
            .growy-metric-card:hover {
              transform: none;
            }
          }
          .growy-chart-frame {
            position: relative;
            isolation: isolate;
          }
          button,
          a,
          input,
          select,
          textarea {
            -webkit-tap-highlight-color: transparent;
          }
          :where(button, a, input, select, textarea):focus-visible {
            outline: 2px solid rgba(130, 136, 126, 0.78);
            outline-offset: 3px;
          }
          * {
            scrollbar-width: thin;
            scrollbar-color: rgba(139, 144, 153, 0.38) transparent;
          }
          *::-webkit-scrollbar {
            width: 9px;
            height: 9px;
          }
          *::-webkit-scrollbar-track {
            background: transparent;
          }
          *::-webkit-scrollbar-thumb {
            border: 3px solid transparent;
            border-radius: 999px;
            background: rgba(139, 144, 153, 0.38);
            background-clip: padding-box;
          }
          *::-webkit-scrollbar-thumb:hover {
            background: rgba(139, 144, 153, 0.62);
            background-clip: padding-box;
          }
          ::selection {
            background: rgba(145, 147, 136, 0.28);
            color: #20211d;
          }
          @media (prefers-reduced-motion: reduce) {
            html {
              scroll-behavior: auto;
            }
            *,
            *::before,
            *::after {
              scroll-behavior: auto !important;
              animation-duration: 0.01ms !important;
              animation-iteration-count: 1 !important;
              transition-duration: 0.01ms !important;
            }
          }
        `}</style>
      </main>
    );
  }
