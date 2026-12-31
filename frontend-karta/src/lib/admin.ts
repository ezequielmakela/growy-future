// frontend-karta/src/lib/admin.ts
import { API } from "./api";
import { authFetch } from "./session";

export { API, mediaUrl } from "./api";

function resolvePath(path: string): string {
  const clean = path.replace(/^\/+/, "");

  // Já trazem prefixo explícito
  if (/^(admin|kds|karta|auth|control)(\/|$)/.test(clean)) return clean;

  // Recursos por ID sem slug: expenses/12, products/3, categories/5
  const exp = clean.match(/^(?:[^/]+\/)?expenses\/(\d+)(\?.*)?$/);
  if (exp) return `admin/expenses/${exp[1]}${exp[2] ?? ""}`;

  const prod = clean.match(/^(?:[^/]+\/)?products\/(\d+)(\?.*)?$/);
  if (prod) return `admin/products/${prod[1]}${prod[2] ?? ""}`;

  const cat = clean.match(/^(?:[^/]+\/)?categories\/(\d+)(\?.*)?$/);
  if (cat) return `admin/categories/${cat[1]}${cat[2] ?? ""}`;

  if (/^(expenses|products|categories)(\/|$)/.test(clean)) return `admin/${clean}`;

  // KDS
  if (/^orders(\/|$)/.test(clean) || /\/orders(\/|$)/.test(clean)) return `kds/${clean}`;

  // Karta (cliente final)
  if (/\/order($|\?)/.test(clean) || !clean.includes("/")) return `karta/${clean}`;

  // Admin por defeito: {slug}/konta, {slug}/dishes, {slug}/summary...
  return `admin/${clean}`;
}

export async function api<T = unknown>(
  path: string,
  method: string = "GET",
  body?: unknown,
): Promise<T> {
  const clean = resolvePath(path);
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
