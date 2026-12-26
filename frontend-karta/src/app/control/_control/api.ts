import { API } from "@/lib/api";
import { authFetch } from "@/lib/session";

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
    this.name = "ApiError";
  }
}

export async function call<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  let res: Response;

  try {
    res = await authFetch(`${API}/api/control/${path}`, {
      cache: "no-store",
      ...init,
    });
  } catch {
    throw new ApiError("Sem ligação ao servidor.", 0);
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new ApiError(
      typeof data.detail === "string"
        ? data.detail
        : `O pedido falhou (${res.status}).`,
      res.status,
    );
  }

  return data as T;
}

export const body = (value: unknown): RequestInit => ({
  method: "POST",
  headers: {
    "Content-Type": "application/json",
  },
  body: JSON.stringify(value),
});
