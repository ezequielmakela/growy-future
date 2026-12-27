"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Utensils } from "lucide-react";
import { BarChart } from "@/app/control/_control/BarChart";
import { PeriodSwitch } from "@/app/control/_control/PeriodSwitch";
import { Card, CardTitle, Empty, ErrorBar } from "@/app/control/_control/kit";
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
  unpaid: Figure;
  series: Point[];
  top: { name: string; image_url: string | null; quantity: number; total: number }[];
}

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

/* em palavras, não em siglas: "18% mais que ontem" */
function compare(change: number | null, period: Period) {
  if (change === null) return "";
  const before = period === "today" ? "que ontem" : "que no mês passado";
  if (Math.round(change) === 0) return period === "today" ? "Igual a ontem" : "Igual ao mês passado";
  return `${num(Math.abs(change))}% ${change > 0 ? "mais" : "menos"} ${before}`;
}

function Headline({ label, figure, unit, period, stamp }: { label: string; figure: Figure; unit?: string; period: Period; stamp: string }) {
  return (
    <Card className="p-6">
      <p className="text-[13px] text-(--muted)">{label}</p>
      <p className="mt-3 flex items-baseline gap-2 text-[40px] font-semibold leading-none tracking-[-0.045em] sm:text-[48px]">
        <CountUp key={stamp} value={figure.value} />
        {unit && <span className="text-[16px] font-medium tracking-normal text-(--muted)">{unit}</span>}
      </p>
      <p className="mt-3 h-4 text-[13px] text-(--muted)">{compare(figure.change, period)}</p>
    </Card>
  );
}

export function Overview({ slug, stamp }: { slug: string; stamp: number }) {
  const [period, setPeriod] = useState<Period>("today");
  const { data, error, reload } = useMetrics(slug, period, stamp);
  const stale = !!data && data.period !== period;
  const count = `${data?.period}-${stamp}`;

  return (
    <>
      <div className="mb-6">
        <PeriodSwitch value={period} onChange={setPeriod} only={["today", "month"]} />
      </div>
      <ErrorBar message={error} onRetry={reload} />
      {!data ? (
        !error && <div className="flex h-60 items-center justify-center"><NewtonsCradle color="var(--ink)" /></div>
      ) : (
        <div className={cn("space-y-4 transition-opacity duration-300", stale && "opacity-60")}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Headline stamp={count} label="Vendas" unit="Kz" figure={data.sales} period={data.period} />
            <Headline stamp={count} label="Pedidos" figure={data.orders} period={data.period} />
          </div>

          {data.unpaid.value > 0 && (
            <Card className="flex items-center justify-between gap-3 px-6 py-4">
              <p className="text-[13px] font-medium">Falta cobrar</p>
              <p className="text-[18px] font-semibold tabular-nums">{kz(data.unpaid.value)}</p>
            </Card>
          )}

          <Card className="p-6">
            <CardTitle title={data.period === "today" ? "Vendas nos últimos 14 dias" : "Vendas por dia"} />
            <BarChart key={count} points={data.series.map((p) => ({ ...p, previous: null }))} monthly={data.granularity === "month"} unit={["pedido", "pedidos"]} />
          </Card>

          <Card className="p-6">
            <CardTitle title="Mais vendidos" />
            {data.top.length === 0 ? (
              <Empty title="Ainda sem pedidos" />
            ) : (
              <ul className="mt-3 divide-y divide-(--line)">
                {data.top.slice(0, 3).map((t) => (
                  <li key={t.name} className="flex items-center gap-3 py-3">
                    <span className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-(--soft) text-(--muted)">
                      {t.image_url ? <Image src={mediaUrl(t.image_url)} alt="" fill unoptimized sizes="48px" className="object-cover" /> : <Utensils size={16} />}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[14px] font-medium">{t.name}</span>
                    <span className="shrink-0 text-[14px] font-semibold tabular-nums">{num(t.quantity)}×</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}
    </>
  );
}
