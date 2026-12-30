"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Utensils } from "lucide-react";
import { PeriodSwitch } from "@/app/control/_control/PeriodSwitch";
import { Card, CardTitle, Empty, ErrorBar } from "@/app/control/_control/kit";
import { num } from "@/app/control/_control/format";
import type { Period, Point } from "@/app/control/_control/types";
import { SalesPanel } from "@/components/growy/SalesPanel";
import { NewtonsCradle } from "@/components/ui/newtons-cradle";
import { API, mediaUrl } from "@/lib/api";
import { authFetch } from "@/lib/session";
import { cn } from "@/lib/utils";

interface Figure {
  value: number;
  change: number | null;
}
interface Metrics {
  cancelled?: Figure;
  period: Period;
  granularity: "day" | "month";
  sales: Figure;
  orders: Figure;
  ticket: Figure;
  unpaid: Figure;
  margin?: { value: number; base: number; complete: boolean };
  series: Point[];
  top: { name: string; image_url: string | null; quantity: number; total: number }[];
}

function useMetrics(slug: string, period: Period, stamp: number) {
  const [data, setData] = useState<Metrics | null>(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [read, setRead] = useState({ stamp, at: "" });
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await authFetch(`${API}/api/admin/${slug}/metrics?period=${period}`, { cache: "no-store" });
        const body = await res.json().catch(() => null);
        if (!res.ok) throw new Error(typeof body?.detail === "string" ? body.detail : "Não foi possível ler as vendas.");
        if (active) {
          setData(body);
          setRead({ stamp, at: new Date().toLocaleTimeString("pt-AO", { hour: "2-digit", minute: "2-digit", second: "2-digit" }) });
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
  return { data, error, read, reload: () => setRetry((r) => r + 1) };
}

export function Overview({ slug, stamp }: { slug: string; stamp: number }) {
  const [period, setPeriod] = useState<Period>("today");
  const { data, error, read, reload } = useMetrics(slug, period, stamp);
  const stale = !!data && data.period !== period;

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <PeriodSwitch value={period} onChange={setPeriod} only={["today", "month"]} />
        {read.at && <p role="status" className="text-[12px] tabular-nums text-(--muted)">Actualizado às {read.at}</p>}
      </div>
      <ErrorBar message={error} onRetry={reload} />
      {!data ? (
        !error && <div className="flex h-60 items-center justify-center"><NewtonsCradle color="var(--ink)" /></div>
      ) : (
        <div className={cn("space-y-4 transition-opacity duration-300", stale && "opacity-60")}>
          <SalesPanel
            key={data.period}
            replay={read.stamp}
            data={{ period: data.period === "today" ? "today" : "month", sales: data.sales, orders: data.orders, ticket: data.ticket.value, unpaid: data.unpaid.value, margin: data.margin, cancelled: data.cancelled?.value, top: data.top[0]?.name, series: data.series }}
          >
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
          </SalesPanel>
        </div>
      )}
    </>
  );
}
