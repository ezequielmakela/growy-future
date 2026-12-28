import { API } from "@/lib/api";

/*
 * Chamadas autenticadas: cookie de sessão + token CSRF.
 * O Control e o restaurante têm sessões separadas no servidor, por isso cada um tem o seu token.
 */
type Scope = "app" | "control";

const tokens: Record<Scope, string> = { app: "", control: "" };
const scopeOf = (url: string): Scope => (url.includes("/api/control/") ? "control" : "app");

export const setCsrf = (token: string, scope: Scope = "app") => {
  tokens[scope] = token;
};

async function getCsrf(scope: Scope) {
  if (!tokens[scope]) {
    const path = scope === "control" ? "/api/control/auth/csrf" : "/api/auth/csrf";
    const res = await fetch(`${API}${path}`, { credentials: "include", cache: "no-store" });
    tokens[scope] = (await res.json()).csrf;
  }
  return tokens[scope];
}

export async function authFetch(url: string, init: RequestInit = {}) {
  const scope = scopeOf(url);
  const method = (init.method || "GET").toUpperCase();
  const headers = new Headers(init.headers);
  if (method !== "GET") headers.set("X-CSRFToken", await getCsrf(scope));

  const res = await fetch(url, { ...init, headers, credentials: "include" });

  if (res.status === 401 && typeof window !== "undefined") {
    tokens[scope] = "";
    window.location.assign(scope === "control" ? "/control" : "/entrar");
  }
  if (res.status === 403) tokens[scope] = ""; // o próximo pedido vai buscar um token novo
  return res;
}
