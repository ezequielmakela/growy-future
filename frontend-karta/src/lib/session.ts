"use client";

import { API } from "@/lib/api";

let csrfToken = "";

export function setCsrf(token: string) {
  csrfToken = token || "";
}

export function getCsrf() {
  return csrfToken;
}

export async function authFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const url = path.startsWith("http") ? path : `${API}${path}`;
  const method = (init.method || "GET").toUpperCase();

  const headers = new Headers(init.headers || {});
  if (!headers.has("Content-Type") && !(init.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    if (!csrfToken) {
      try {
        const r = await fetch(`${API}/api/auth/csrf`, { credentials: "include" });
        if (r.ok) {
          const d = await r.json();
          if (d.csrf) csrfToken = d.csrf;
        }
      } catch {
        // ignora
      }
    }
    if (csrfToken) headers.set("X-CSRFToken", csrfToken);
  }

  return fetch(url, {
    ...init,
    credentials: "include",
    headers,
  });
}
