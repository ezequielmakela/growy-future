// frontend-karta/src/lib/admin.ts
import { API } from "./api";
import { authFetch } from "./session";

export { API, mediaUrl } from "./api";

export async function api<T = unknown>(
  path: string,
  method: string = "GET",
  body?: unknown,
): Promise<T> {
  const clean = path.replace(/^\/+/, "");
  const url = `${API}/api/${clean}`;

  const init: RequestInit = { method };
  if (body !== undefined) {
    init.headers = { "Content-Type": "application/json" };
    init.body = JSON.stringify(body);
  }

  const res = await authFetch(url, init);

  if (!res.ok) {
    let message = `Erro ${res.status}`;
    try {
      const payload = await res.json();
      message = payload.detail || payload.error || payload.message || message;
    } catch {
      // resposta sem JSON
    }
    throw new Error(message);
  }

  if (res.status === 204) return undefined as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export const kz = (v: number): string =>
  `${Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ")} Kz`;
