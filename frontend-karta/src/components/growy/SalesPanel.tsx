"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { animate, useInView, useReducedMotion } from "framer-motion";
import { CalendarCheck, ChevronDown, CircleX, Receipt, type LucideIcon } from "lucide-react";

/*
 * O dono quer saber: entrou? houve mais pedidos? Uma frase, dois números, um gráfico.
 * O resto fica em "Ver detalhes". É o mesmo componente no Admin e na landing.
 */
export interface Sales {
  period: "today" | "month";
  sales: { value: number; change: number | null };
  orders: { value: number; change: number | null };
  ticket: number;
  unpaid: number;
  margin?: { value: number; base: number; complete: boolean };
  cancelled?: number;
  top?: string;
  series: { date: string; value: number; future?: boolean }[];
}

const num = (v: number) => new Intl.NumberFormat("pt-AO", { maximumFractionDigits: 0 }).format(v);
const day = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString("pt-AO", { day: "numeric", month: "short" });

/* conta do zero até ao valor quando entra no ecrã */
export function Count({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, { once: true });
  const still = useReducedMotion();
  const last = useRef(0);
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!seen) return;
    if (still) return setShown(value);
    const run = animate(last.current, value, { duration: 0.9, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => setShown((last.current = v)) });
    return () => run.stop();
  }, [seen, value, still]);
  return <span ref={ref} className="tabular-nums">{num(shown)}</span>;
}

/* o resumo automático: contas simples, sem IA */
export function summary(data: Sales) {
  const today = data.period === "today";
  const when = today ? "Hoje" : "Este mês";
  if (!data.sales.value) return data.unpaid ? `${when} ainda não há pagamentos. Falta cobrar ${num(data.unpaid)} Kz.` : `${when} ainda não entrou dinheiro.`;
  const change = data.sales.change;
  const versus = today ? "que ontem à mesma hora" : "que nos mesmos dias do mês passado";
  const compare = change === null ? "" : change === 0 ? `, o mesmo ${today ? "que ontem à mesma hora" : "que há um mês"}` : `, ${num(Math.abs(change))}% ${change > 0 ? "mais" : "menos"} ${versus}`;
  return `${when} entraram ${num(data.sales.value)} Kz${compare}.${data.unpaid ? ` Falta cobrar ${num(data.unpaid)} Kz.` : ""}`;
}

const card = "rounded-2xl border border-(--line)";

function Big({ label, value, unit, change, icon, compact, replay }: { label: string; value: number; unit?: string; change: number | null; icon: string; compact: boolean; replay: number }) {
  const up = (change ?? 0) >= 0;
  return (
    <div className={`flex items-center justify-between gap-3 ${compact ? "py-3" : "py-4 @2xl:px-6 @2xl:first:pl-1"}`}>
      <div className="min-w-0">
        <p className="text-[13px] text-(--muted)">{label}</p>
        <p className={`mt-1.5 whitespace-nowrap font-semibold leading-none tracking-[-0.045em] ${compact ? "text-[28px]" : "text-[34px]"}`}>
          {unit && <span className="mr-1.5 text-[0.6em] font-medium text-(--muted)">{unit}</span>}
          <Count key={replay} value={value} />
        </p>
        {change !== null && <p className={`mt-2 text-[12px] font-semibold ${up ? "text-[#1d6b45]" : "text-[#a33a2b]"}`}>{up ? "↗ subiu" : "↘ desceu"} {num(Math.abs(change))}%</p>}
      </div>
      {compact && (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={icon} alt="" width={88} height={88} className={`shrink-0 drop-shadow-[0_10px_12px_rgb(16_28_48/0.14)] ${compact ? "h-14 w-14" : "h-[88px] w-[88px]"}`} />
      )}
    </div>
  );
}

export function SalesPanel({ data, compact = false, replay = 0, children }: { data: Sales; compact?: boolean; replay?: number; children?: ReactNode }) {
  const today = data.period === "today";
  const points = data.series.filter((p) => !p.future);
  const max = Math.max(1, ...points.map((p) => p.value));
  const [picked, setPicked] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const shown = points[picked ?? points.length - 1];
  const best = points.reduce<(typeof points)[number] | undefined>((a, p) => (p.value > (a?.value ?? 0) ? p : a), undefined);

  const facts: [LucideIcon, string, string][] = [
    [Receipt, "Média por pedido", `${num(data.ticket)} Kz`],
    [CalendarCheck, "Melhor dia", best ? day(best.date) : "Sem vendas"],
    [CircleX, "Anulados", num(data.cancelled ?? 0)],
  ];

  return (
    <div className="@container text-left text-(--ink)">
      <div className={`grid divide-(--line) ${compact ? "divide-y" : "divide-y @2xl:grid-cols-3 @2xl:divide-x @2xl:divide-y-0"}`}>
        <Big label={`Faturamento ${today ? "de hoje" : "do mês"}`} unit="Kz" value={data.sales.value} change={data.sales.change} icon="/3d/dinheiro.webp" compact={compact} replay={replay} />
        <Big label={`Pedidos ${today ? "de hoje" : "do mês"}`} value={data.orders.value} change={data.orders.change} icon="/3d/pedidos.webp" compact={compact} replay={replay} />
        {!compact && (
          <div className="py-4 @2xl:px-6">
            <p className="text-[13px] text-(--muted)">Falta cobrar</p>
            <p className="mt-1.5 whitespace-nowrap text-[34px] font-semibold leading-none tracking-[-0.045em]">
              <span className="mr-1.5 text-[0.6em] font-medium text-(--muted)">Kz</span>
              <Count key={replay} value={data.unpaid} />
            </p>
          </div>
        )}
      </div>

      {/* faturamento é ego: isto é o que fica depois de pagar os pratos */}
      {data.margin && data.sales.value > 0 && (
        <div className={`${card} mt-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 bg-(--ink)/[0.03] ${compact ? "p-4" : "px-5 py-4"}`}>
          {data.margin.base > 0 ? (
            <>
              <p className="text-[13px] font-semibold">
                Sobra depois do custo dos pratos
                {!data.margin.complete && <span className="block text-[12px] font-normal text-(--muted)">Só nos pratos com custo preenchido: {num(data.margin.base)} Kz vendidos.</span>}
              </p>
              <p className={`font-semibold tracking-[-0.04em] ${compact ? "text-[22px]" : "text-[26px]"}`}>
                <span className="mr-1.5 text-[0.6em] font-medium text-(--muted)">Kz</span>
                <Count key={replay} value={data.margin.value} />
              </p>
            </>
          ) : (
            <p className="text-[13px] text-(--muted)">Preenche o custo dos pratos no Menu para veres quanto te sobra.</p>
          )}
        </div>
      )}

      {points.length > 0 && (
        <div className={`${card} mt-3 ${compact ? "p-4" : "p-5"}`}>
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-[13px] font-semibold">{today ? "Últimos dias" : "Dia a dia"}</p>
            {shown && <p className="text-[12px] text-(--muted)">{day(shown.date)}: <b className="text-(--ink)">{num(shown.value)} Kz</b></p>}
          </div>
          <div className={`mt-4 flex items-end gap-[3px] border-b border-(--line) ${compact ? "h-16" : "h-32"}`} onPointerLeave={() => setPicked(null)}>
            {points.map((p, i) => (
              <button key={p.date} type="button" aria-label={`${day(p.date)}: ${num(p.value)} Kz`} onPointerEnter={() => setPicked(i)} onClick={() => setPicked(i)} className="flex h-full min-w-0 flex-1 items-end">
                <span className={`block w-full rounded-t-[3px] ${p === shown ? "bg-(--ink)" : "bg-(--ink)/15"}`} style={{ height: `${Math.max(p.value ? 4 : 1, (p.value / max) * 100)}%` }} />
              </button>
            ))}
          </div>
        </div>
      )}

      {!compact && (
        <>
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="mt-3 flex h-10 items-center gap-2 rounded-full border border-(--line) px-4 text-[13px] font-medium">
            {open ? "Esconder detalhes" : "Ver detalhes"}
            <ChevronDown size={15} strokeWidth={1.8} className={`transition-transform ${open ? "rotate-180" : ""}`} />
          </button>
          {open && (
            <div className="mt-3 space-y-3">
              <div className={`${card} grid grid-cols-2 gap-x-4 gap-y-5 p-5 @2xl:grid-cols-3`}>
                {facts.map(([Icon, label, value]) => (
                  <div key={label} className="min-w-0">
                    <p className="flex items-center gap-1.5 text-[12px] text-(--muted)"><Icon size={14} strokeWidth={1.6} className="shrink-0" />{label}</p>
                    <p className="mt-2 truncate text-[16px] font-semibold tracking-[-0.025em]">{value}</p>
                  </div>
                ))}
              </div>
              {children}
            </div>
          )}
        </>
      )}
    </div>
  );
}
