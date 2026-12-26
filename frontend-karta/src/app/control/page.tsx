"use client";

import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { flushSync } from "react-dom";
import { motion } from "framer-motion";
import { Plus, Settings as SettingsIcon, X } from "lucide-react";
import { NewtonsCradle } from "@/components/ui/newtons-cradle";
import { API, mediaUrl } from "@/lib/api";
import { authFetch, setCsrf } from "@/lib/session";
import { ApiError, call } from "./_control/api";
import { ContractDialog, PaymentDialog } from "./_control/Dialogs";
import { Login } from "./_control/Login";
import { NAV } from "./_control/nav";
import { Overview } from "./_control/Overview";
import { Settings } from "./_control/Settings";
import { Sidebar } from "./_control/Sidebar";
import { ActivityList, Clients, Payments } from "./_control/Tables";
import { Topbar } from "./_control/Topbar";
import { EASE, primary } from "./_control/ui";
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
  const [sub, setSub] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");

  /* antes do primeiro desenho, para o tema escuro não piscar */
  useLayoutEffect(() => {
    if (localStorage.getItem(THEME_KEY) === "dark") setTheme("dark");
  }, []);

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

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 5000);
    return () => clearTimeout(t);
  }, [notice]);

  const toggleTheme = () => {
    const next = theme === "light" ? "dark" : "light";
    localStorage.setItem(THEME_KEY, next);
    if (!document.startViewTransition) return setTheme(next);
    document.startViewTransition(() => flushSync(() => setTheme(next)));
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

  const navigate = (next: Tab, child?: string) => {
    if (next === "payments" && child === "new") return pay();
    setTab(next);
    setSub(child ?? (next === "clients" ? "all" : next === "payments" ? "history" : next === "overview" ? "resumo" : ""));
    if (next === "clients") {
      setStatus(child ?? "all");
      setSearch("");
    }
    /* espera o painel desenhar antes de deslizar até à secção */
    setTimeout(() => {
      const target = next === "overview" && child ? document.getElementById(`gc-${child}`) : null;
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
      else document.getElementById("gc-panel")?.scrollTo({ top: 0, behavior: "smooth" });
    }, 60);
  };

  if (auth === "loading")
    return (
      <main data-gc={theme} className="gc-root flex min-h-dvh items-center justify-center bg-(--bg) text-(--ink)">
        <NewtonsCradle color="var(--ink)" label="A validar sessão" />
      </main>
    );

  if (auth === "login") return <Login notStaff={notStaff} warning={warning} onReady={enter} />;

  const section = NAV.find((n) => n.id === tab);
  const first = !overview && refreshing;

  return (
    <div data-gc={theme} className="gc-root flex h-dvh gap-2 overflow-hidden bg-(--bg) p-2 text-(--ink) antialiased md:gap-3 md:p-3">
      <Sidebar
        tab={tab}
        sub={tab === "clients" ? status : sub || (tab === "overview" ? "resumo" : "history")}
        onNavigate={navigate}
        onLogout={logout}
        name={profile.username}
        photo={profile.photo_url ? mediaUrl(profile.photo_url) : ""}
        clients={clients.length}
        menu={menu}
        onClose={() => setMenu(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <Topbar
          title={section?.label ?? "Definições"}
          icon={section?.icon ?? SettingsIcon}
          theme={theme}
          refreshing={refreshing}
          clients={clients}
          onMenu={() => setMenu(true)}
          onTheme={toggleTheme}
          onRefresh={() => void load()}
          onPick={(c) => {
            navigate("clients");
            setSearch(c.name);
          }}
          onPay={pay}
        />

        <main id="gc-panel" data-lenis-prevent className="gc-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-[20px] border border-(--line) bg-(--shell) [--fi-surface:var(--shell)]">
          {first ? (
            <div className="flex h-full items-center justify-center">
              <NewtonsCradle color="var(--ink)" />
            </div>
          ) : (
            <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: EASE }} className="p-4 sm:p-6 lg:p-8">
              {tab === "overview" && (
                <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-[24px] font-semibold tracking-[-0.03em]">Olá, {profile.username}</h2>
                  <button type="button" onClick={() => pay()} disabled={!clients.length} className={primary}>
                    <Plus size={16} /> Registar pagamento
                  </button>
                </div>
              )}
              {error && (
                <div role="alert" className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-(--line) bg-(--card) px-4 py-3 text-[13px]">
                  {error}
                  <button type="button" onClick={() => void load()} className="shrink-0 font-semibold underline underline-offset-4">Tentar de novo</button>
                </div>
              )}
              {tab === "overview" && <Overview data={overview} clients={clients} payments={payments} audit={audit} onTab={(t) => navigate(t)} onPay={pay} />}
              {tab === "clients" && <Clients clients={clients} search={search} status={status} onSearch={setSearch} onStatus={setStatus} onPay={pay} onContract={(client, action) => setContract({ client, action })} />}
              {tab === "payments" && <Payments payments={payments} />}
              {tab === "activity" && <ActivityList audit={audit} clients={clients} />}
              {tab === "settings" && <Settings profile={profile} onPhoto={(photo_url) => setProfile((p) => ({ ...p, photo_url }))} onDone={setNotice} />}
            </motion.div>
          )}
        </main>
      </div>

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
