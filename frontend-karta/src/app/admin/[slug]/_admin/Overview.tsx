"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Utensils } from "lucide-react";
import { PeriodSwitch } from "@/app/control/_control/PeriodSwitch";
import { Card, CardTitle, Empty, ErrorBar } from "@/app/control/_control/kit";
import { num } from "@/app/control/_control/format";
import type { Period, Point } from "@/app/control/_control/types";
import { Orders } from "./Orders";
import { kz } from "@/lib/admin";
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

const day = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString("pt-AO", { day: "numeric", month: "short" });

/* barras simples: o gerente quer ver a subida ou a queda, e mostrar ao dono */
function Chart({ series, title }: { series: Point[]; title: string }) {
  const points = series.filter((p) => !p.future);
  const max = Math.max(1, ...points.map((p) => p.value));
  const [picked, setPicked] = useState<number | null>(null);
  const shown = points[picked ?? points.length - 1];
  if (!shown) return null;
  return (
    <Card className="p-5">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[13px] font-semibold">{title}</p>
        <p className="text-[12px] text-(--muted)">{day(shown.date)}: <b className="text-(--ink)">{kz(shown.value)}</b></p>
      </div>
      <div className="mt-4 flex h-32 items-end gap-[3px] border-b border-(--line)" onPointerLeave={() => setPicked(null)}>
        {points.map((p, i) => (
          <button key={p.date} type="button" aria-label={`${day(p.date)}: ${kz(p.value)}`} onPointerEnter={() => setPicked(i)} onClick={() => setPicked(i)} className="flex h-full min-w-0 flex-1 items-end">
            <span className={cn("block w-full rounded-t-[3px]", p === shown ? "bg-(--ink)" : "bg-(--ink)/15")} style={{ height: `${Math.max(p.value ? 4 : 1, (p.value / max) * 100)}%` }} />
          </button>
        ))}
      </div>
    </Card>
  );
}

export function Overview({ slug, stamp }: { slug: string; stamp: number }) {
  const [period, setPeriod] = useState<Period>("today");
  const [touched, setTouched] = useState(0);
  const { data, error, read, reload } = useMetrics(slug, period, stamp + touched);
  const stale = !!data && data.period !== period;
  const when = data?.period === "today" ? "de hoje" : "do mês";
  const margin = data?.margin;
  const known = !!margin && (margin.base > 0 || !data?.sales.value);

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
          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              { label: `Faturamento ${when}`, value: kz(data.sales.value), change: data.sales.change },
              { label: `Lucro bruto ${when}`, value: known ? kz(margin.value) : "—", note: !known ? "Falta o custo dos pratos" : margin.complete ? "Depois do custo dos pratos" : "Só pratos com custo" },
              { label: `Pedidos ${when}`, value: num(data.orders.value), change: data.orders.change },
              { label: "Falta cobrar", value: kz(data.unpaid.value) },
            ].map((f) => (
              <div key={f.label} className="rounded-2xl border border-(--line) bg-(--card) p-4 sm:p-5">
                <dt className="text-[12.5px] text-(--muted)">{f.label}</dt>
                <dd className="mt-2 text-[20px] font-semibold leading-tight tracking-[-0.035em] tabular-nums sm:text-[26px]">{f.value}</dd>
                {f.note && <dd className="mt-1.5 text-[11.5px] text-(--muted)">{f.note}</dd>}
                {typeof f.change === "number" && <dd className={cn("mt-1.5 text-[11.5px] font-semibold", f.change >= 0 ? "text-[#1d6b45]" : "text-[#a33a2b]")}>{f.change >= 0 ? "↗ subiu" : "↘ desceu"} {num(Math.abs(f.change))}%</dd>}
              </div>
            ))}
          </dl>
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <Chart key={data.period} series={data.series} title={data.period === "today" ? "Últimos dias" : "Dia a dia"} />
            <Card className="p-5">
              <CardTitle title="Pratos mais pedidos" />
              {data.top.length === 0 ? (
                <Empty title="Ainda sem pedidos" />
              ) : (
                <ul className="mt-2 divide-y divide-(--line)">
                  {data.top.slice(0, 3).map((t) => (
                    <li key={t.name} className="flex items-center gap-3 py-2.5">
                      <span className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-(--soft) text-(--muted)">
                        {t.image_url ? <Image src={mediaUrl(t.image_url)} alt="" fill unoptimized sizes="40px" className="object-cover" /> : <Utensils size={15} />}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[14px] font-medium">{t.name}</span>
                      <span className="shrink-0 text-[14px] font-semibold tabular-nums">{num(t.quantity)}×</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
          <Orders slug={slug} stamp={stamp} onChange={() => setTouched((n) => n + 1)} />
        </div>
      )}
    </>
  );
}
