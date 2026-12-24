export const API =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export function mediaUrl(url?: string | null): string {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  if (url.startsWith("/")) return `${API}${url}`;
  return `${API}/${url}`;
}
