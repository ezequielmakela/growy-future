"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Bell,
  Menu,
  Moon,
  Plus,
  RefreshCw,
  Search,
  Sun,
  X,
} from "lucide-react";
import { API, mediaUrl } from "@/lib/api";
import { authFetch, setCsrf } from "@/lib/session";
import { cn } from "@/lib/utils";
import { ApiError, call } from "./_control/api";
import { ContractDialog, PaymentDialog } from "./_control/Dialogs";
import { Login } from "./_control/Login";
import { Overview } from "./_control/Overview";
import { Settings } from "./_control/Settings";
import { NAV, Sidebar } from "./_control/Sidebar";
import { ActivityList, Clients, Payments } from "./_control/Tables";
import { NewtonsCradle } from "./_control/NewtonsCradle";
import { iconButton, primary } from "./_control/ui";
import type {
  AuditEvent,
  Client,
  ContractAction,
  Overview as OverviewData,
  PaymentEntry,
  Profile,
  Tab,
} from "./_control/types";

/* Prevent the browser back/forward cache from restoring an authenticated panel after logout. */
const LOGOUT_KEY = "growy-control:logout-required";
const THEME_KEY = "growy-control:theme";

export default function ControlPage() {
  const [auth, setAuth] = useState<"loading" | "login" | "ready">("loading");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [notStaff, setNotStaff] = useState("");
  const [warning, setWarning] = useState("");
  const [profile, setProfile] = useState<Profile>({
    username: "",
    photo_url: "",
  });

  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [payments, setPayments] = useState<PaymentEntry[]>([]);
  const [audit, setAudit] = useState<AuditEvent[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [tab, setTab] = useState<Tab>("overview");
  const [menu, setMenu] = useState(false);
  const [paying, setPaying] = useState<{ client: Client | null } | null>(
    null,
  );
  const [contract, setContract] = useState<{
    client: Client;
    action: ContractAction;
  } | null>(null);

  const searchRef = useRef<HTMLInputElement>(null);

  const clear = useCallback(() => {
    setOverview(null);
    setClients([]);
    setPayments([]);
    setAudit([]);
    setProfile({ username: "", photo_url: "" });
    setCsrf("");
    setAuth("login");
  }, []);

  const load = useCallback(async () => {
    setRefreshing(true);
    setError("");

    try {
      const [nextOverview, nextClients, nextPayments, nextAudit] =
        await Promise.all([
          call<OverviewData>("overview"),
          call<Client[]>("clients"),
          call<PaymentEntry[]>("payments?limit=500"),
          call<AuditEvent[]>("audit?limit=200"),
        ]);

      setOverview(nextOverview);
      setClients(nextClients);
      setPayments(nextPayments);
      setAudit(nextAudit);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) {
        clear();
      } else {
        setError(
          cause instanceof Error
            ? cause.message
            : "Não foi possível actualizar o painel.",
        );
      }
    } finally {
      setRefreshing(false);
    }
  }, [clear]);

  const enter = useCallback(
    (username: string) => {
      window.sessionStorage.removeItem(LOGOUT_KEY);
      setProfile({ username, photo_url: "" });
      setNotStaff("");
      setWarning("");
      setAuth("ready");
      void load();

      /* A fotografia é complementar: uma falha não deve bloquear a entrada no painel. */
      call<Profile>("me")
        .then(setProfile)
        .catch(() => undefined);
    },
    [load],
  );

  useEffect(() => {
    let active = true;

    const loggedOut = () =>
      window.sessionStorage.getItem(LOGOUT_KEY) === "1";

    const check = async () => {
      setTheme(
        window.localStorage.getItem(THEME_KEY) === "dark"
          ? "dark"
          : "light",
      );

      if (loggedOut()) {
        setAuth("login");
        return;
      }

      try {
        const response = await fetch(`${API}/api/auth/me`, {
          credentials: "include",
          cache: "no-store",
        });

        const data = response.ok ? await response.json() : null;

        if (!active) return;
        if (data?.csrf) setCsrf(data.csrf);

        if (data && (data.is_ops || data.is_staff)) {
          enter(data.username || "");
          return;
        }

        if (data) setNotStaff(data.username || "actual");
      } catch {
        /* Sem ligação ao servidor, apresenta o formulário de autenticação. */
      }

      if (active) setAuth("login");
    };

    const restored = () => {
      if (loggedOut()) clear();
    };

    window.addEventListener("pageshow", restored);
    void check();

    return () => {
      active = false;
      window.removeEventListener("pageshow", restored);
    };
  }, [enter, clear]);

  const openSearch = useCallback(() => {
    setTab("clients");
    setMenu(false);
    window.setTimeout(() => searchRef.current?.focus(), 80);
  }, []);

  useEffect(() => {
    if (auth !== "ready") return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        openSearch();
      }
    };

    window.addEventListener("keydown", onKeyDown);

    return () => window.removeEventListener("keydown", onKeyDown);
  }, [auth, openSearch]);

  useEffect(() => {
    if (!notice) return;

    const timeout = window.setTimeout(() => setNotice(""), 5000);

    return () => window.clearTimeout(timeout);
  }, [notice]);

  const toggleTheme = () => {
    const next = theme === "light" ? "dark" : "light";

    setTheme(next);
    window.localStorage.setItem(THEME_KEY, next);
  };

  const logout = async () => {
    window.sessionStorage.setItem(LOGOUT_KEY, "1");

    try {
      const response = await authFetch(`${API}/api/auth/logout`, {
        method: "POST",
        cache: "no-store",
      });

      if (!response.ok && response.status !== 401) {
        setWarning("O painel fechou, mas o servidor não confirmou a saída.");
      }
    } catch {
      setWarning(
        "O painel fechou, mas sem ligação não foi possível terminar a sessão no servidor.",
      );
    }

    setTab("overview");
    setMenu(false);
    clear();
  };

  const done = (message: string) => {
    setPaying(null);
    setContract(null);
    setNotice(message);
    void load();
  };

  const pay = (client?: Client) => {
    setPaying({ client: client ?? null });
  };

  const openNotifications = () => {
    setTab("activity");
    setMenu(false);
  };

  if (auth === "loading") {
    return (
      <main
        data-gc={theme}
        className="gc-root flex min-h-dvh items-center justify-center bg-(--bg) text-(--ink)"
      >
        <NewtonsCradle
          size={54}
          speed={1.2}
          color={theme === "dark" ? "#E8E4D9" : "#474554"}
        />
      </main>
    );
  }

  if (auth === "login") {
    return (
      <div data-gc={theme} className="gc-root gc-login-root min-h-dvh">
        <Login
          notStaff={notStaff}
          warning={warning}
          onReady={enter}
        />
      </div>
    );
  }

  const title =
    tab === "overview"
      ? `Olá, ${profile.username}`
      : tab === "settings"
        ? "Definições"
        : NAV.find((item) => item.id === tab)?.label ?? "Control";

  return (
    <div
      data-gc={theme}
      className="gc-root flex min-h-dvh items-start gap-3 bg-(--bg) p-3 text-(--ink) antialiased md:gap-4 md:p-4"
    >
      <Sidebar
        tab={tab}
        onTab={setTab}
        onPay={() => pay()}
        onLogout={logout}
        name={profile.username}
        photo={profile.photo_url ? mediaUrl(profile.photo_url) : ""}
        clients={clients.length}
        open={menu}
        onClose={() => setMenu(false)}
      />

      <main className="min-h-[calc(100dvh-32px)] min-w-0 flex-1 overflow-hidden rounded-[22px] border border-(--line) bg-(--shell) shadow-[0_12px_34px_rgba(12,18,26,.045)]">
        <header className="sticky top-0 z-30 flex min-h-[72px] flex-wrap items-center gap-2 border-b border-(--line) bg-(--shell)/95 px-4 py-3 backdrop-blur-xl sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setMenu(true)}
            aria-label="Abrir menu"
            className={cn(iconButton, "-ml-2 md:!hidden")}
          >
            <Menu size={19} strokeWidth={1.6} />
          </button>

          <div className="mr-auto min-w-0">
            <p className="mb-0.5 hidden text-[10px] font-medium tracking-[.02em] text-(--muted) sm:block">
              Growy <span className="mx-1.5 opacity-50">/</span> Control
            </p>

            <h1 className="truncate text-[20px] font-semibold tracking-[-0.035em] sm:text-[22px]">
              {title}
            </h1>
          </div>

          <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={openSearch}
              aria-label="Pesquisar clientes"
              title="Pesquisar clientes (Ctrl+K)"
              className={cn(
                iconButton,
                "flex h-9 items-center gap-2 rounded-xl px-2.5 sm:px-3",
              )}
            >
              <Search size={16} strokeWidth={1.7} />

              <span className="hidden text-[12px] font-medium sm:inline">
                Pesquisar
              </span>

              <kbd className="hidden rounded-md border border-(--line) px-1.5 py-0.5 text-[9px] font-medium text-(--muted) lg:inline-block">
                Ctrl K
              </kbd>
            </button>

            <button
              type="button"
              onClick={openNotifications}
              aria-label="Abrir actividade e notificações"
              title="Actividade e notificações"
              className={cn(iconButton, "relative")}
            >
              <Bell size={17} strokeWidth={1.6} />
            </button>

            <span className="mx-1 hidden h-6 w-px bg-(--line) sm:block" />

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "light" ? "Modo escuro" : "Modo claro"}
              title={
                theme === "light"
                  ? "Activar modo escuro"
                  : "Activar modo claro"
              }
              className={iconButton}
            >
              {theme === "light" ? (
                <Moon size={17} strokeWidth={1.6} />
              ) : (
                <Sun size={17} strokeWidth={1.6} />
              )}
            </button>

            <button
              type="button"
              onClick={() => void load()}
              disabled={refreshing}
              aria-label="Actualizar dashboard"
              title="Actualizar dashboard"
              className={iconButton}
            >
              <RefreshCw
                size={16}
                strokeWidth={1.6}
                className={refreshing ? "animate-spin" : ""}
              />
            </button>

            <button
              type="button"
              onClick={() => pay()}
              disabled={!clients.length}
              className={primary}
            >
              <Plus size={15} />

              <span className="hidden sm:inline">
                Registar pagamento
              </span>

              <span className="sm:hidden">Pagamento</span>
            </button>
          </div>
        </header>

        <div className="p-4 sm:px-6 lg:px-8 lg:pb-8 lg:pt-9">
          {error ? (
            <div
              role="alert"
              className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-(--line) bg-(--card) px-4 py-3 text-[13px]"
            >
              <span>{error}</span>

              <button
                type="button"
                onClick={() => void load()}
                className="shrink-0 font-semibold underline underline-offset-4"
              >
                Tentar de novo
              </button>
            </div>
          ) : null}

          {tab === "overview" ? (
            <Overview
              data={overview}
              clients={clients}
              payments={payments}
              audit={audit}
              onTab={setTab}
              onPay={pay}
            />
          ) : null}

          {tab === "clients" ? (
            <Clients
              clients={clients}
              searchRef={searchRef}
              onPay={pay}
              onContract={(client, action) =>
                setContract({ client, action })
              }
            />
          ) : null}

          {tab === "payments" ? (
            <Payments payments={payments} />
          ) : null}

          {tab === "activity" ? (
            <ActivityList audit={audit} clients={clients} />
          ) : null}

          {tab === "settings" ? (
            <Settings
              profile={profile}
              onPhoto={(photo_url) =>
                setProfile((current) => ({
                  ...current,
                  photo_url,
                }))
              }
              onDone={setNotice}
            />
          ) : null}
        </div>
      </main>

      {notice ? (
        <div
          role="status"
          className="fixed inset-x-4 bottom-4 z-[60] mx-auto flex max-w-sm items-center justify-between gap-3 rounded-full bg-(--strong) py-2 pl-5 pr-2 text-[13px] font-medium text-(--on-strong) shadow-[0_14px_38px_rgba(0,0,0,.18)]"
        >
          <span>{notice}</span>

          <button
            type="button"
            onClick={() => setNotice("")}
            aria-label="Fechar aviso"
            className="rounded-full p-1.5 transition-colors hover:bg-white/10"
          >
            <X size={15} />
          </button>
        </div>
      ) : null}

      {paying ? (
        <PaymentDialog
          theme={theme}
          clients={clients}
          client={paying.client}
          onClose={() => setPaying(null)}
          onDone={done}
        />
      ) : null}

      {contract ? (
        <ContractDialog
          theme={theme}
          client={contract.client}
          action={contract.action}
          onClose={() => setContract(null)}
          onDone={done}
        />
      ) : null}
    </div>
  );
}
