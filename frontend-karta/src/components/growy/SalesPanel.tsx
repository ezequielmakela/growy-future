"use client";

import { useEffect, useRef, useState } from "react";
import { animate, useInView, useReducedMotion } from "framer-motion";

/*
 * O que o dono quer saber, por esta ordem: faturei mais? tive mais pedidos? como foi cada dia?
 * É o mesmo componente no Admin e na landing.
 */
export interface Sales {
  period: "today" | "month";
  sales: { value: number; change: number | null };
  orders: { value: number; change: number | null };
  ticket: number;
  unpaid: number;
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
    const from = last.current;
    last.current = value;
    if (still) return setShown(value);
    const run = animate(from, value, { duration: 1.1, ease: [0.22, 1, 0.36, 1], onUpdate: setShown });
    return () => run.stop();
  }, [seen, value, still]);
  return <span ref={ref} className="tabular-nums">{num(shown)}</span>;
}

function Trend({ change, versus }: { change: number | null; versus: string }) {
  if (change === null) return <p className="mt-2 text-[13px] text-(--muted)">Ainda sem comparação</p>;
  const up = change >= 0;
  return (
    <p className="mt-2 flex flex-wrap items-center gap-1.5 text-[13px] text-(--muted)">
      <span className={`rounded-full px-2 py-0.5 text-[12px] font-semibold ${up ? "bg-[#1d6b45]/12 text-[#1d6b45]" : "bg-[#a33a2b]/12 text-[#a33a2b]"}`}>
        {up ? "▲ subiu" : "▼ desceu"} {num(Math.abs(change))}%
      </span>
      {versus}
    </p>
  );
}

const box = "rounded-2xl border border-(--line) bg-(--card) shadow-[0_1px_2px_rgb(16_28_48/0.04),0_16px_32px_-20px_rgb(16_28_48/0.18)]";
const big = "mt-1 font-semibold leading-none tracking-[-0.045em]";

export function SalesPanel({ data, compact = false }: { data: Sales; compact?: boolean }) {
  const today = data.period === "today";
  const versus = compact ? "" : today ? "que ontem (dia todo)" : "que nos mesmos dias do mês passado";
  const points = data.series.filter((p) => !p.future);
  const max = Math.max(1, ...points.map((p) => p.value));
  const [picked, setPicked] = useState<number | null>(null);
  const shown = points[picked ?? points.length - 1];
  const before = data.sales.change === null || data.sales.change <= -100 ? null : data.sales.value / (1 + data.sales.change / 100);
  const top = Math.max(1, data.sales.value, before ?? 0);

  return (
    <div className="space-y-3 text-left text-(--ink)">
      <div className={`grid gap-3 ${compact ? "" : "sm:grid-cols-2"}`}>
        <div className={`${box} ${compact ? "p-4" : "p-5"}`}>
          <p className="text-[13px] text-(--muted)">Faturamento {today ? "de hoje" : "do mês"}</p>
          <p className={`${big} ${compact ? "text-[28px]" : "text-[34px]"}`}><Count value={data.sales.value} /> <span className="text-[14px] font-medium tracking-normal text-(--muted)">Kz</span></p>
          <Trend change={data.sales.change} versus={versus} />
        </div>
        <div className={`${box} ${compact ? "p-4" : "p-5"}`}>
          <p className="text-[13px] text-(--muted)">Pedidos {today ? "de hoje" : "do mês"}</p>
          <p className={`${big} ${compact ? "text-[28px]" : "text-[34px]"}`}><Count value={data.orders.value} /></p>
          <Trend change={data.orders.change} versus={versus} />
        </div>
      </div>

      {before !== null && !compact && (
        <div className={`${box} space-y-3 p-5`}>
          {([[today ? "Hoje" : "Este mês", data.sales.value, true], [today ? "Ontem" : "Mês anterior", before, false]] as const).map(([label, value, now]) => (
            <div key={label} className="grid grid-cols-[92px_1fr_auto] items-center gap-3 text-[13px]">
              <span className={now ? "font-semibold" : "text-(--muted)"}>{label}</span>
              <span className="h-3 overflow-hidden rounded-full bg-(--ink)/[0.06]"><span className={`block h-full rounded-full transition-[width] duration-700 ${now ? "bg-(--ink)" : "bg-(--ink)/25"}`} style={{ width: `${(value / top) * 100}%` }} /></span>
              <span className="tabular-nums">{num(value)} Kz</span>
            </div>
          ))}
        </div>
      )}

      {points.length > 0 && (
        <div className={`${box} ${compact ? "p-4" : "p-5"}`}>
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-[13px] font-semibold">{today ? "Últimos dias" : "Dia a dia"}</p>
            {shown && <p className="text-[12px] text-(--muted)">{day(shown.date)}: <b className="text-(--ink)">{num(shown.value)} Kz</b></p>}
          </div>
          <div className={`mt-4 flex items-end gap-[3px] border-b border-(--line) ${compact ? "h-16" : "h-32"}`} onPointerLeave={() => setPicked(null)}>
            {points.map((p, i) => (
              <button key={p.date} type="button" aria-label={`${day(p.date)}: ${num(p.value)} Kz`} onPointerEnter={() => setPicked(i)} onClick={() => setPicked(i)} className="flex h-full min-w-0 flex-1 items-end">
                <span className={`block w-full rounded-t-[3px] ${p === shown ? "bg-(--ink)" : "bg-(--ink)/25"}`} style={{ height: `${Math.max(p.value ? 4 : 1, (p.value / max) * 100)}%` }} />
              </button>
            ))}
          </div>
        </div>
      )}

      {!compact && <div className={`${box} grid grid-cols-2 divide-x divide-(--line)`}>
        {([["Média por pedido", data.ticket], ["Falta cobrar", data.unpaid]] as const).map(([label, value]) => (
          <div key={label} className="px-5 py-4">
            <p className="text-[12px] text-(--muted)">{label}</p>
            <p className="mt-1 text-[18px] font-semibold tracking-[-0.03em]"><Count value={value} /> Kz</p>
          </div>
        ))}
      </div>}
    </div>
  );
}
