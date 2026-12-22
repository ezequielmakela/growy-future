export const API =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export function mediaUrl(url?: string | null): string {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  if (url.startsWith("/")) return `${API}${url}`;
  return `${API}/${url}`;
}

type AuthFetchInit = RequestInit & { json?: unknown };

export async function authFetch(
  path: string,
  init: AuthFetchInit = {}
): Promise<Response> {
  const url = path.startsWith("http") ? path : `${API}${path}`;
  const { json, headers, ...rest } = init;

  const isFormData =
    typeof FormData !== "undefined" && rest.body instanceof FormData;

  const finalHeaders: HeadersInit = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(headers || {}),
  };

  const res = await fetch(url, {
    ...rest,
    credentials: "include",
    headers: finalHeaders,
    body:
      json !== undefined
        ? JSON.stringify(json)
        : rest.body,
  });

  if (res.status === 401) {
    // não redireciona automaticamente para não quebrar chamadas públicas;
    // as páginas protegidas tratam o 401
  }

  return res;
}
