"use client";

import { useCallback, useEffect, useLayoutEffect, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { X } from "lucide-react";
import { NewtonsCradle } from "@/components/ui/newtons-cradle";
import { API, mediaUrl } from "@/lib/api";
import { authFetch, setCsrf } from "@/lib/session";
import { call } from "./api";
import { ControlProvider, useControl, useData } from "./context";
import { Login } from "./Login";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { EASE } from "./kit";
import type { Client, Profile } from "./types";
import "./theme.css";
import "./control.css";

/* impede que "voltar atrás" mostre o painel depois de sair */
const LOGOUT_KEY = "growy-control:logout-required";
const THEME_KEY = "growy-control:theme";

type Theme = "light" | "dark";

function Frame({ theme, onTheme, onLogout, children }: { theme: Theme; onTheme: () => void; onLogout: () => void; children: ReactNode }) {
  const pathname = usePathname();
  const { profile, setProfile, notice, notify } = useControl();
  const { data: clients } = useData<Client[]>("clients");
  const [menu, setMenu] = useState(false);

  /* a fotografia é um extra: se falhar, o painel continua */
  useEffect(() => {
    call<Profile>("me").then(setProfile).catch(() => {});
  }, [setProfile]);

  useEffect(() => {
    document.getElementById("gc-panel")?.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    <div data-gc={theme} className="gc-root gc-control flex h-dvh overflow-hidden bg-(--bg) text-(--ink) antialiased">
      <Sidebar
        name={profile.username}
        photo={profile.photo_url ? mediaUrl(profile.photo_url) : ""}
        clients={clients?.length}
        menu={menu}
        onClose={() => setMenu(false)}
        onLogout={onLogout}
      />

      <div className="flex min-w-0 flex-1 flex-col p-2 md:py-3 md:pl-4 md:pr-3">
        <Topbar theme={theme} clients={clients ?? []} onMenu={() => setMenu(true)} onTheme={onTheme} />
        <main id="gc-panel" data-lenis-prevent className="gc-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-[24px] border border-(--line) bg-(--shell) [--fi-surface:var(--shell)]">
          <motion.div key={pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: EASE }} className="mx-auto max-w-[1240px] p-4 sm:p-6 lg:p-8">
            {children}
          </motion.div>
        </main>
      </div>

      {notice && (
        <div role="status" className="fixed inset-x-4 bottom-4 z-[60] mx-auto flex max-w-sm items-center justify-between gap-3 rounded-full bg-(--strong) py-2 pl-5 pr-2 text-[13px] font-medium text-(--on-strong)">
          {notice}
          <button type="button" onClick={() => notify("")} aria-label="Fechar" className="p-1.5">
            <X size={15} />
          </button>
        </div>
      )}
    </div>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const [auth, setAuth] = useState<"loading" | "login" | "ready">("loading");
  const [theme, setTheme] = useState<Theme>("light");
  const [username, setUsername] = useState("");
  const [notStaff, setNotStaff] = useState("");
  const [warning, setWarning] = useState("");

  /* antes do primeiro desenho, para o tema escuro não piscar */
  useLayoutEffect(() => {
    if (localStorage.getItem(THEME_KEY) === "dark") setTheme("dark");
  }, []);

  const clear = useCallback(() => {
    setCsrf("", "control");
    setUsername("");
    setAuth("login");
  }, []);

  const enter = useCallback((name: string) => {
    sessionStorage.removeItem(LOGOUT_KEY);
    setUsername(name);
    setNotStaff("");
    setWarning("");
    setAuth("ready");
  }, []);

  useEffect(() => {
    let active = true;
    const loggedOut = () => sessionStorage.getItem(LOGOUT_KEY) === "1";
    const check = async () => {
      if (loggedOut()) return setAuth("login");
      try {
        const res = await fetch(`${API}/api/control/auth/me`, { credentials: "include", cache: "no-store" });
        const data = res.ok ? await res.json() : null;
        if (!active) return;
        if (data?.csrf) setCsrf(data.csrf, "control");
        if (data && (data.is_ops || data.is_staff)) return enter(data.username || data.name || "");
        if (data) setNotStaff(data.username || data.name || "actual");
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

  const toggleTheme = () => {
    const next = theme === "light" ? "dark" : "light";
    localStorage.setItem(THEME_KEY, next);
    if (!document.startViewTransition) return setTheme(next);
    document.startViewTransition(() => flushSync(() => setTheme(next)));
  };

  const logout = async () => {
    sessionStorage.setItem(LOGOUT_KEY, "1");
    try {
      const res = await authFetch(`${API}/api/control/auth/logout`, { method: "POST", cache: "no-store" });
      if (!res.ok && res.status !== 401) setWarning("O painel fechou, mas o servidor não confirmou a saída.");
    } catch {
      setWarning("O painel fechou, mas sem ligação não foi possível terminar a sessão no servidor.");
    }
    clear();
  };

  if (auth === "loading")
    return (
      <main data-gc={theme} className="gc-root gc-control flex min-h-dvh items-center justify-center bg-(--bg) text-(--ink)">
        <NewtonsCradle color="var(--ink)" label="A validar sessão" />
      </main>
    );

  if (auth === "login") return <Login notStaff={notStaff} warning={warning} onReady={enter} />;

  return (
    <ControlProvider initialProfile={{ username, photo_url: "" }}>
      <Frame theme={theme} onTheme={toggleTheme} onLogout={logout}>
        {children}
      </Frame>
    </ControlProvider>
  );
}
