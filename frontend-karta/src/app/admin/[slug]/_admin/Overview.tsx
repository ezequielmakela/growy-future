"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Utensils } from "lucide-react";
import { PeriodSwitch } from "@/app/control/_control/PeriodSwitch";
import { RevenueChart } from "@/app/control/_control/RevenueChart";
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
  ticket: Figure;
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

/* seta e número: lê-se sem pensar */
function Delta({ change }: { change: number | null }) {
  if (change === null) return <span className="w-14" />;
  return (
    <span className="inline-flex w-14 items-center justify-end gap-1 text-[13px] font-medium tabular-nums text-(--muted)">
      <span aria-hidden className="text-[9px]">{change >= 0 ? "▲" : "▼"}</span>
      <span className="sr-only">{change >= 0 ? "subiu" : "desceu"}</span>
      {num(Math.abs(change))}%
    </span>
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
          <div className="px-1">
            <p className="text-[13px] text-(--muted)">Total de vendas</p>
            <p className="mt-1 flex flex-wrap items-baseline gap-x-3">
              <span className="text-[34px] font-semibold leading-none tracking-[-0.045em] sm:text-[42px]">
                <CountUp key={count} value={data.sales.value} />
                <span className="ml-2 text-[15px] font-medium tracking-normal text-(--muted)">Kz</span>
              </span>
              <Delta change={data.sales.change} />
              <span className="text-[12px] text-(--muted)">{data.period === "today" ? "vs. ontem" : "vs. mês passado"}</span>
            </p>
          </div>

          <Card className="grid divide-y divide-(--line) sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {[
              { label: "Pedidos", value: num(data.orders.value), change: data.orders.change },
              { label: "Média por pedido", value: kz(data.ticket.value), change: data.ticket.change },
              { label: "Falta cobrar", value: kz(data.unpaid.value), change: null },
            ].map((m) => (
              <div key={m.label} className="flex items-center justify-between gap-3 px-5 py-4 sm:block">
                <p className="text-[13px] text-(--muted)">{m.label}</p>
                <p className="flex items-baseline gap-1 sm:mt-1">
                  <span className="text-[20px] font-semibold tabular-nums tracking-[-0.03em]">{m.value}</span>
                  <Delta change={m.change} />
                </p>
              </div>
            ))}
          </Card>

          <Card className="p-5">
            <p className="text-[13px] font-semibold">{data.period === "today" ? "Vendas nos últimos 14 dias" : "Vendas ao longo do mês"}</p>
            <div className="[--hero-ink:var(--ink)] [--hero-muted:var(--muted)]">
              <RevenueChart key={count} points={data.series} monthly={data.granularity === "month"} cumulative={false} hidden={false} />
            </div>
            <div className="mt-3 flex gap-4 text-[11px] text-(--muted)">
              <span className="flex items-center gap-2"><span className="h-0.5 w-4 rounded bg-(--ink)" />{data.period === "today" ? "No dia" : "Este mês"}</span>
              <span className="flex items-center gap-2"><span className="w-4 border-t border-dashed border-(--muted)" />{data.period === "today" ? "Dia anterior" : "Mês passado"}</span>
            </div>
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
