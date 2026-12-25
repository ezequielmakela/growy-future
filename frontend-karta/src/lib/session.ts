import { API } from "@/lib/api";

/* chamadas autenticadas: cookie de sessão + token CSRF */

let csrf = "";

export const setCsrf = (token: string) => {
  csrf = token;
};

async function getCsrf() {
  if (!csrf) {
    const res = await fetch(`${API}/api/auth/csrf`, { credentials: "include" });
    csrf = (await res.json()).csrf;
  }
  return csrf;
}

export async function authFetch(url: string, init: RequestInit = {}) {
  const method = (init.method || "GET").toUpperCase();
  const headers = new Headers(init.headers);
  if (method !== "GET") headers.set("X-CSRFToken", await getCsrf());

  const res = await fetch(url, { ...init, headers, credentials: "include" });

  if (res.status === 401 && typeof window !== "undefined") {
    csrf = "";
    window.location.assign("/entrar");
  }
  if (res.status === 403) csrf = ""; // o próximo pedido vai buscar um token novo
  return res;
}
