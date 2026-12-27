"use client";

import { useEffect, useState } from "react";
import { API } from "@/lib/api";
import { authFetch, setCsrf } from "@/lib/session";

/*
 * Isto só decide o que o ecrã mostra. Quem manda nas permissões é o Django:
 * cada rota do backend tem de confirmar o papel outra vez.
 */
export type Role = "owner" | "manager" | "kitchen";

export interface Access {
  slug: string;
  name: string;
  role: Role;
  is_demo?: boolean;
  contract_status?: string;
}

export const isBlocked = (status?: string) => ["pending", "suspended", "expired"].includes(status ?? "");

const LOGOUT_SIGNAL = "growy:logout";

/* só diz que saiu quando o servidor confirmar: nunca finge */
export async function signOut() {
  const send = () => authFetch(`${API}/api/auth/logout`, { method: "POST", cache: "no-store" });
  let res = await send();
  if (res.status === 403) res = await send(); // token CSRF antigo: a segunda vez leva um novo
  if (!res.ok && res.status !== 401) throw new Error("A sessão continua aberta. Tenta outra vez.");
  setCsrf("");
  localStorage.setItem(LOGOUT_SIGNAL, String(Date.now()));
  window.location.replace("/entrar"); // apaga tudo o que estava em memória
}

/* sair num separador fecha os outros; "voltar atrás" não ressuscita o painel */
export function useSessionGuard() {
  useEffect(() => {
    const storage = (e: StorageEvent) => e.key === LOGOUT_SIGNAL && window.location.replace("/entrar");
    const show = (e: PageTransitionEvent) => e.persisted && window.location.reload();
    window.addEventListener("storage", storage);
    window.addEventListener("pageshow", show);
    return () => {
      window.removeEventListener("storage", storage);
      window.removeEventListener("pageshow", show);
    };
  }, []);
}

export type Gate = { status: "loading" } | { status: "denied"; reason: string } | { status: "ok"; access: Access };

/* "roles" deve ser uma constante fora do componente */
export function useAccess(slug: string, roles: readonly Role[]) {
  const [gate, setGate] = useState<Gate>({ status: "loading" });
  useSessionGuard();

  useEffect(() => {
    if (!slug) return;
    let active = true;
    const check = async () => {
      try {
        const res = await fetch(`${API}/api/auth/me`, { credentials: "include", cache: "no-store" });
        if (!active) return;
        if (res.status === 401 || res.status === 403) return window.location.replace("/entrar");
        if (!res.ok) throw new Error();
        const data: { csrf?: string; restaurants?: Access[] } = await res.json();
        if (data.csrf) setCsrf(data.csrf);
        const access = data.restaurants?.find((r) => r.slug === slug);
        if (!access || !roles.includes(access.role)) setGate({ status: "denied", reason: "Esta conta não tem acesso a esta área." });
        else if (!access.is_demo && isBlocked(access.contract_status)) setGate({ status: "denied", reason: "O contrato deste restaurante não está activo." });
        else setGate({ status: "ok", access });
      } catch {
        if (active) setGate((g) => (g.status === "ok" ? g : { status: "denied", reason: "Sem ligação ao servidor. Actualiza a página." }));
      }
    };
    const visible = () => document.visibilityState === "visible" && void check();
    void check();
    document.addEventListener("visibilitychange", visible);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", visible);
    };
  }, [slug, roles]);

  return gate;
}
