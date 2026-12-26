"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Menu, Moon, Plus, RefreshCw, Sun, X } from "lucide-react";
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
import { iconButton, primary } from "./_control/ui";
import type { AuditEvent, Client, ContractAction, Overview as Data, PaymentEntry, Profile, Tab } from "./_control/types";
import "./_control/theme.css";

/* impede que "voltar atrás" mostre o painel depois de sair */
const LOGOUT_KEY = "growy-control:logout-required";
const THEME_KEY = "growy-control:theme";

export default function ControlPage() {
  const [auth, setAuth] = useState<"loading" | "login" | "ready">("loading");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [notStaff, setNotStaff] = useState("");
  const [warning, setWarning] = useState("");
  const [profile, setProfile] = useState<Profile>({ username: "", photo_url: "" });

  const [overview, setOverview] = useState<Data | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [payments, setPayments] = useState<PaymentEntry[]>([]);
  const [audit, setAudit] = useState<AuditEvent[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [tab, setTab] = useState<Tab>("overview");
  const [menu, setMenu] = useState(false);
  const [paying, setPaying] = useState<{ client: Client | null } | null>(null);
  const [contract, setContract] = useState<{ client: Client; action: ContractAction } | null>(null);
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
      const [o, c, p, a] = await Promise.all([
        call<Data>("overview"),
        call<Client[]>("clients"),
        call<PaymentEntry[]>("payments?limit=500"),
        call<AuditEvent[]>("audit?limit=200"),
      ]);
      setOverview(o);
      setClients(c);
      setPayments(p);
      setAudit(a);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) clear();
      else setError((e as Error).message);
    } finally {
      setRefreshing(false);
    }
  }, [clear]);

  const enter = useCallback(
    (username: string) => {
      sessionStorage.removeItem(LOGOUT_KEY);
      setProfile({ username, photo_url: "" });
      setNotStaff("");
      setWarning("");
      setAuth("ready");
      void load();
      /* a fotografia é um extra: se falhar, o painel continua */
      call<Profile>("me").then(setProfile).catch(() => {});
    },
    [load],
  );

  useEffect(() => {
    let active = true;
    const loggedOut = () => sessionStorage.getItem(LOGOUT_KEY) === "1";
    const check = async () => {
      setTheme(localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light");
      if (loggedOut()) return setAuth("login");
      try {
        const res = await fetch(`${API}/api/auth/me`, { credentials: "include", cache: "no-store" });
        const data = res.ok ? await res.json() : null;
        if (!active) return;
        if (data?.csrf) setCsrf(data.csrf);
        if (data && (data.is_ops || data.is_staff)) return enter(data.username || "");
        if (data) setNotStaff(data.username || "actual");
      } catch {
        /* sem servidor: mostra o login */
      }
      if (active) setAuth("login");
    };
    const restored = () => loggedOut() && clear();
    window.addEventListener("pageshow", restored);
    void check();
    return () => {
      active = false;
      window.removeEventListener("pageshow", restored);
    };
  }, [enter, clear]);

  const openSearch = useCallback(() => {
    setTab("clients");
    setTimeout(() => searchRef.current?.focus(), 50);
  }, []);

  useEffect(() => {
    if (auth !== "ready") return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openSearch();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [auth, openSearch]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 5000);
    return () => clearTimeout(t);
  }, [notice]);

  const toggleTheme = () => {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    localStorage.setItem(THEME_KEY, next);
  };

  const logout = async () => {
    sessionStorage.setItem(LOGOUT_KEY, "1");
    try {
      const res = await authFetch(`${API}/api/auth/logout`, { method: "POST", cache: "no-store" });
      if (!res.ok && res.status !== 401) setWarning("O painel fechou, mas o servidor não confirmou a saída.");
    } catch {
      setWarning("O painel fechou, mas sem ligação não foi possível terminar a sessão no servidor.");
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

  const pay = (client?: Client) => setPaying({ client: client ?? null });

  if (auth === "loading")
    return (
      <main data-gc={theme} className="gc-root flex min-h-dvh items-center justify-center bg-(--bg) text-[13px] text-(--muted)">
        A validar sessão...
      </main>
    );

  if (auth === "login") return <Login notStaff={notStaff} warning={warning} onReady={enter} />;

  const title = tab === "overview" ? `Olá, ${profile.username}` : tab === "settings" ? "Definições" : NAV.find((n) => n.id === tab)?.label;

  return (
    <div data-gc={theme} className="gc-root flex min-h-dvh items-start gap-3 bg-(--bg) p-2 text-(--ink) antialiased md:p-3">
      <Sidebar
        tab={tab}
        onTab={setTab}
        onSearch={openSearch}
        onLogout={logout}
        name={profile.username}
        photo={profile.photo_url ? mediaUrl(profile.photo_url) : ""}
        clients={clients.length}
        open={menu}
        onClose={() => setMenu(false)}
      />

      <main className="min-h-[calc(100dvh-24px)] min-w-0 flex-1 rounded-2xl border border-(--line) bg-(--shell)">
        <header className="flex flex-wrap items-center gap-2 px-4 pb-2 pt-4 sm:px-6 lg:px-8 lg:pt-6">
          <button type="button" onClick={() => setMenu(true)} aria-label="Abrir menu" className={cn(iconButton, "-ml-2 md:!hidden")}>
            <Menu size={19} strokeWidth={1.6} />
          </button>
          <h1 className="mr-auto min-w-0 truncate text-[22px] font-semibold tracking-[-0.025em]">{title}</h1>
          <button type="button" onClick={toggleTheme} aria-label={theme === "light" ? "Modo escuro" : "Modo claro"} className={iconButton}>
            {theme === "light" ? <Moon size={18} strokeWidth={1.6} /> : <Sun size={18} strokeWidth={1.6} />}
          </button>
          <button type="button" onClick={() => void load()} disabled={refreshing} aria-label="Actualizar" className={iconButton}>
            <RefreshCw size={17} strokeWidth={1.6} className={refreshing ? "animate-spin" : ""} />
          </button>
          <button type="button" onClick={() => pay()} disabled={!clients.length} className={primary}>
            <Plus size={16} /> <span className="hidden sm:inline">Registar pagamento</span><span className="sm:hidden">Pagamento</span>
          </button>
        </header>

        <div className="p-4 sm:px-6 lg:px-8 lg:pb-8">
          {error && (
            <div role="alert" className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-(--line) bg-(--card) px-4 py-3 text-[13px]">
              {error}
              <button type="button" onClick={() => void load()} className="shrink-0 font-semibold underline underline-offset-4">Tentar de novo</button>
            </div>
          )}
          {tab === "overview" && <Overview data={overview} clients={clients} payments={payments} audit={audit} onTab={setTab} onPay={pay} />}
          {tab === "clients" && <Clients clients={clients} searchRef={searchRef} onPay={pay} onContract={(client, action) => setContract({ client, action })} />}
          {tab === "payments" && <Payments payments={payments} />}
          {tab === "activity" && <ActivityList audit={audit} clients={clients} />}
          {tab === "settings" && <Settings profile={profile} onPhoto={(photo_url) => setProfile((p) => ({ ...p, photo_url }))} onDone={setNotice} />}
        </div>
      </main>

      {notice && (
        <div role="status" className="fixed inset-x-4 bottom-4 z-[60] mx-auto flex max-w-sm items-center justify-between gap-3 rounded-full bg-(--strong) py-2 pl-5 pr-2 text-[13px] font-medium text-(--on-strong)">
          {notice}
          <button type="button" onClick={() => setNotice("")} aria-label="Fechar" className="p-1.5"><X size={15} /></button>
        </div>
      )}

      {paying && <PaymentDialog theme={theme} clients={clients} client={paying.client} onClose={() => setPaying(null)} onDone={done} />}
      {contract && <ContractDialog theme={theme} client={contract.client} action={contract.action} onClose={() => setContract(null)} onDone={done} />}
    </div>
  );
}
