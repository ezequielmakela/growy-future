"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Utensils } from "lucide-react";
import { BarChart } from "@/app/control/_control/BarChart";
import { PeriodSwitch } from "@/app/control/_control/PeriodSwitch";
import { Card, CardTitle, Change, Empty, ErrorBar, Segmented } from "@/app/control/_control/kit";
import { kz, num } from "@/app/control/_control/format";
import type { Period, Point } from "@/app/control/_control/types";
import { CountUp } from "@/components/growy/CountUp";
import { NewtonsCradle } from "@/components/ui/newtons-cradle";
import { API, mediaUrl } from "@/lib/api";
import { authFetch } from "@/lib/session";
import { cn } from "@/lib/utils";

interface Figure {
  value: number;
  change: number | null;
}
interface Metrics {
  period: Period;
  granularity: "day" | "month";
  sales: Figure;
  orders: Figure;
  ticket: Figure;
  unpaid: Figure;
  cancelled: Figure;
  series: Point[];
  hours: { hour: number; orders: number }[];
  top: { name: string; image_url: string | null; quantity: number; total: number }[];
}

const BEFORE: Record<Period, string> = { today: "vs. ontem", month: "vs. mês anterior", "30d": "vs. 30 dias antes", year: "vs. ano anterior", all: "" };
const LEGEND: Record<Period, [string, string]> = { today: ["Dia", "Dia anterior"], month: ["Este mês", "Mês anterior"], "30d": ["Estes 30 dias", "30 dias antes"], year: ["Este ano", "Ano anterior"], all: ["", ""] };

function useMetrics(slug: string, period: Period, stamp: number) {
  const [data, setData] = useState<Metrics | null>(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await authFetch(`${API}/api/admin/${slug}/metrics?period=${period}`, { cache: "no-store" });
        const body = await res.json().catch(() => null);
        if (!res.ok) throw new Error(typeof body?.detail === "string" ? body.detail : "Não foi possível ler as vendas.");
        if (active) {
          setData(body);
          setError("");
        }
      } catch (e) {
        if (active) setError((e as Error).message);
      }
    };
    void load();
    const t = setInterval(() => document.visibilityState === "visible" && void load(), 15000);
    return () => {
      active = false;
      clearInterval(t);
    };
  }, [slug, period, stamp, retry]);
  return { data, error, reload: () => setRetry((r) => r + 1) };
}

function Headline({ label, figure, note, stamp }: { label: string; figure: Figure; note: string; stamp: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[13px] text-(--muted)">{label}</p>
      <p className="mt-2 flex items-baseline gap-2 text-[40px] font-semibold leading-none tracking-[-0.045em] sm:text-[48px]">
        <CountUp key={stamp} value={figure.value} />
        <span className="text-[16px] font-medium tracking-normal text-(--muted)">Kz</span>
      </p>
      <p className="mt-2 flex h-4 items-center gap-1.5 text-[12px] text-(--muted)">
        <Change value={figure.change} />
        {figure.change !== null && note}
      </p>
    </div>
  );
}

export function Overview({ slug, stamp }: { slug: string; stamp: number }) {
  const [period, setPeriod] = useState<Period>("month");
  const [mode, setMode] = useState<"day" | "total">("day");
  const { data, error, reload } = useMetrics(slug, period, stamp);
  const stale = !!data && data.period !== period;
  const count = `${data?.period}-${stamp}`;
  const busiest = Math.max(1, ...(data?.hours.map((h) => h.orders) ?? []));

  return (
    <>
      <div className="mb-8">
        <PeriodSwitch value={period} onChange={setPeriod} />
      </div>
      <ErrorBar message={error} onRetry={reload} />
      {!data ? (
        !error && <div className="flex h-60 items-center justify-center"><NewtonsCradle color="var(--ink)" /></div>
      ) : (
        <div className={cn("space-y-6 transition-opacity duration-300", stale && "opacity-60")}>
          <div className="grid gap-8 px-1 sm:grid-cols-2">
            <Headline stamp={count} label="Vendas" figure={data.sales} note={BEFORE[data.period]} />
            <Headline stamp={count} label="Valor médio por pedido" figure={data.ticket} note={BEFORE[data.period]} />
          </div>

          <Card className="grid divide-(--line) max-sm:divide-y sm:grid-cols-3 sm:divide-x">
            {[
              { label: "Pedidos", figure: data.orders },
              { label: "Por cobrar", figure: data.unpaid, format: kz },
              { label: "Cancelados", figure: data.cancelled },
            ].map((s) => (
              <div key={s.label} className="flex items-center justify-between gap-2 px-6 py-5 sm:block">
                <p className="text-[12px] text-(--muted)">{s.label}</p>
                <p className="flex items-baseline gap-2 sm:mt-1.5">
                  <span className="text-[20px] font-semibold tracking-[-0.02em]"><CountUp key={count} value={s.figure.value} format={s.format} duration={1.3} /></span>
                  <Change value={s.figure.change} />
                </p>
              </div>
            ))}
          </Card>

          <Card className="p-6">
            <CardTitle title={data.granularity === "day" ? "Vendas por dia" : "Vendas por mês"}>
              <Segmented value={mode} options={[["day", data.granularity === "day" ? "Por dia" : "Por mês"], ["total", "Acumulado"]]} onChange={setMode} />
            </CardTitle>
            {data.series.some((s) => s.previous) && (
              <div className="mt-2 flex gap-4 text-[11px] text-(--muted)">
                {LEGEND[data.period].map((text, i) => (
                  <span key={text} className="flex items-center gap-1.5"><span className={cn("h-2 w-2 rounded-[2px]", i === 0 ? "bg-(--strong)" : "bg-(--ghost)")} />{text}</span>
                ))}
              </div>
            )}
            <BarChart key={`${count}-${mode}`} points={data.series} monthly={data.granularity === "month"} cumulative={mode === "total"} unit={["pedido", "pedidos"]} />
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-6">
              <CardTitle title="Mais vendidos" />
              {data.top.length === 0 ? (
                <Empty title="Ainda sem pedidos neste período" />
              ) : (
                <ul className="mt-3 divide-y divide-(--line)">
                  {data.top.map((t) => (
                    <li key={t.name} className="flex items-center gap-3 py-2.5">
                      <span className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-(--soft) text-(--muted)">
                        {t.image_url ? <Image src={mediaUrl(t.image_url)} alt="" fill unoptimized sizes="44px" className="object-cover" /> : <Utensils size={15} />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-medium">{t.name}</span>
                        <span className="block text-[12px] text-(--muted)">{num(t.quantity)} vendidos</span>
                      </span>
                      <span className="shrink-0 text-[13px] font-semibold tabular-nums">{kz(t.total)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <Card className="flex flex-col p-6">
              <CardTitle title="Horas de movimento" />
              {data.hours.length === 0 ? (
                <Empty title="Ainda sem pedidos neste período" />
              ) : (
                <div className="mt-4 flex min-h-44 flex-1 items-stretch gap-1">
                  {data.hours.map((h) => (
                    <div key={h.hour} title={`${h.hour}h: ${h.orders} ${h.orders === 1 ? "pedido" : "pedidos"}`} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-2">
                      <span className={cn("gc-bar w-full max-w-7 rounded-t-[4px]", h.orders === busiest ? "bg-(--strong)" : "bg-(--ghost)")} style={{ height: h.orders ? `${(h.orders / busiest) * 85}%` : 2 }} />
                      <span className="text-[11px] tabular-nums text-(--muted)">{h.hour}h</span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}
    </>
  );
}
