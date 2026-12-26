const number = new Intl.NumberFormat("pt-AO", {
  maximumFractionDigits: 0,
});

export const num = (v?: number | null) =>
  number.format(v ?? 0);

export const kz = (v?: number | null) =>
  `${num(v)} Kz`;

export const compact = (v: number) =>
  new Intl.NumberFormat("pt-AO", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(v);

export function date(
  value?: string | null,
  time = false,
) {
  const d = value ? new Date(value) : null;

  if (!d || Number.isNaN(d.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("pt-AO", {
    day: "2-digit",
    month: "short",
    ...(time
      ? {
          hour: "2-digit",
          minute: "2-digit",
        }
      : {
          year: "numeric",
        }),
  }).format(d);
}

export const STATUS: Record<string, string> = {
  active: "Activo",
  expiring: "A expirar",
  grace: "Em tolerância",
  expired: "Expirado",
  suspended: "Suspenso",
  pending: "Pendente",
};

export const METHODS: Record<string, string> = {
  wipay: "WiPay",
  kursinha: "Kursinha",
  transfer: "Transferência",
  cash: "Numerário",
};
