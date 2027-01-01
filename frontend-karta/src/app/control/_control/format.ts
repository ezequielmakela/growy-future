import type { Status } from "./types";

const number = new Intl.NumberFormat("pt-AO", { maximumFractionDigits: 0 });
const short = new Intl.NumberFormat("pt-AO", { notation: "compact", maximumFractionDigits: 1 });

export const num = (v?: number | null) => number.format(v ?? 0);
export const kz = (v?: number | null) => `${num(v)} Kz`;
export const compact = (v: number) => short.format(v);
export const percent = (v: number) => `${num(v)}%`;

/* "2026-12-27" é um dia local; sem isto o browser lia-o como UTC */
export const parse = (v: string) => (v.length === 10 ? new Date(`${v}T00:00:00`) : new Date(v));

const make = (o: Intl.DateTimeFormatOptions) => {
  const f = new Intl.DateTimeFormat("pt-AO", o);
  return (v?: string | null) => (v ? f.format(parse(v)) : "—");
};
export const date = make({ day: "2-digit", month: "short", year: "numeric" });
export const dateTime = make({ day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
export const clock = make({ hour: "2-digit", minute: "2-digit" });
export const weekday = make({ weekday: "short", day: "numeric", month: "short" });
export const longDay = make({ weekday: "long", day: "numeric", month: "long" });
export const month = make({ month: "short" });
export const monthYear = make({ month: "long", year: "numeric" });

export const daysUntil = (v?: string | null) => (v ? Math.ceil((parse(v).getTime() - Date.now()) / 864e5) : null);

export function ago(v?: string | null) {
  if (!v) return "Nunca";
  const days = Math.floor((Date.now() - parse(v).getTime()) / 864e5);
  return days <= 0 ? "Hoje" : days === 1 ? "Ontem" : `Há ${days} dias`;
}

/* números de Angola sem indicativo passam a ter 244 */
export function whatsappLink(phone: string, text: string) {
  let digits = phone.replace(/\D/g, "");
  if (digits.length === 9 && digits.startsWith("9")) digits = `244${digits}`;
  return digits.length >= 11 ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}` : "";
}

export const STATUS: Record<string, string> = {
  active: "Activo",
  expiring: "A expirar",
  grace: "Em tolerância",
  expired: "Expirado",
  suspended: "Suspenso",
  pending: "Pendente",
};

export const METHODS: Record<string, string> = { wipay: "WiPay", kursinha: "Kursinha", transfer: "Transferência", cash: "Numerário" };

/* o servidor guarda "cash · REF1"; aqui lê-se "Numerário · REF1" */
export function eventNote(action: string, notes: string) {
  if (action !== "payment_created") return notes;
  const [method, ...rest] = notes.split(" · ");
  return [METHODS[method] ?? method, ...rest].join(" · ");
}

export const ACTIONS: Record<string, string> = {
  pilot_started: "Piloto iniciado",
  payment_created: "Pagamento registado",
  activated: "Contrato activado",
  suspended: "Acesso suspenso",
  reactivated: "Acesso reactivado",
  note: "Nota",
};
