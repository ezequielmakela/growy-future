"use client";

import { useLayoutEffect, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, Plus } from "lucide-react";
import { CountUp } from "@/components/growy/CountUp";
import { cn } from "@/lib/utils";
import { useControl, useData } from "./_control/context";
import { Agenda, Entries } from "./_control/Insights";
import { PeriodSwitch } from "./_control/PeriodSwitch";
import { RevenueChart } from "./_control/RevenueChart";
import { Card, Change, ErrorBar, Loading, iconButton, primary } from "./_control/kit";
import type { Client, Metrics, Period } from "./_control/types";

const LEGEND: Record<Period, [string, string]> = { today: ["Dia", "Dia anterior"], month: ["Este mês", "Mês anterior"], "30d": ["Estes 30 dias", "30 dias antes"], year: ["Este ano", "Ano anterior"], all: ["", ""] };
const BEFORE: Record<Period, string> = { today: "vs. ontem", month: "vs. mês anterior", "30d": "vs. 30 dias antes", year: "vs. ano anterior", all: "" };

function Money({ value, stamp, hidden }: { value: number; stamp: number; hidden: boolean }) {
  return (
    <>
      {hidden ? <span aria-label="Valor escondido" className="tracking-[0.08em] opacity-60">••••</span> : <CountUp key={stamp} value={value} />}
      <span className="ml-2 text-[14px] font-medium tracking-normal opacity-55">Kz</span>
    </>
  );
}

export default function HomePage() {
  const { period, setPeriod } = useControl();
  const metrics = useData<Metrics>(`metrics?period=${period}`);
  const clients = useData<Client[]>("clients");
  const [mode, setMode] = useState<"day" | "total">("total");
  const [hidden, setHidden] = useState(false);
  useLayoutEffect(() => {
    try {
      setHidden(localStorage.getItem("growy:hide-money") === "1");
    } catch {}
  }, []);
  const toggleMoney = () => {
    setHidden(!hidden);
    try {
      localStorage.setItem("growy:hide-money", hidden ? "0" : "1");
    } catch {}
  };
  const data = metrics.data;
  const stamp = metrics.stamp;
  const todo = ["grace", "expired", "pending", "expiring"].flatMap((s) => (clients.data ?? []).filter((c) => c.contract_status === s));

  const count = (...states: string[]) => (clients.data ?? []).filter((c) => states.includes(c.contract_status)).length;
  const tiles = [
    { label: "Activos", value: count("active", "expiring"), note: "com acesso agora", href: "/control/clientes" },
    { label: "Por activar", value: count("pending"), note: "registados, à espera", href: "/control/clientes/renovacoes" },
    { label: "A renovar", value: count("expiring", "grace", "expired"), note: "a expirar ou já fora de prazo", href: "/control/clientes/renovacoes" },
  ];

  return (
    <>
      <div className="mb-5 flex items-center justify-between gap-3">
        <PeriodSwitch value={period} onChange={setPeriod} />
        <button type="button" onClick={toggleMoney} aria-pressed={hidden} aria-label={hidden ? "Mostrar valores" : "Esconder valores"} title={hidden ? "Mostrar valores" : "Esconder valores"} className={cn(iconButton, "ml-auto shrink-0")}>
          {hidden ? <EyeOff size={17} strokeWidth={1.6} /> : <Eye size={17} strokeWidth={1.6} />}
        </button>
        <Link href="/control/pagamentos/novo" className={cn(primary, "shrink-0")}>
          <Plus size={16} /> <span className="hidden sm:inline">Registar pagamento</span>
          <span className="sm:hidden">Registar</span>
        </Link>
      </div>

      <ErrorBar message={metrics.error || clients.error} onRetry={() => { metrics.reload(); clients.reload(); }} />

      {!data ? (
        !metrics.error && <Loading />
      ) : (
        <div className={cn("space-y-4 transition-opacity duration-300", metrics.loading && "opacity-60")}>
          <div className="grid grid-cols-2 gap-4 px-1">
            <div>
              <p className="text-[13px] text-(--muted)">Receita</p>
              <p className="mt-1 text-[28px] font-semibold leading-none tracking-[-0.045em] sm:text-[42px]">
                <Money hidden={hidden} stamp={stamp} value={data.revenue.value} />
              </p>
              <p className="mt-2 flex h-5 items-center gap-2 text-[12px] text-(--muted)">
                {data.revenue.change !== null && (<><Change value={data.revenue.change} /> {BEFORE[data.period]}</>)}
              </p>
            </div>
            <div className="border-l border-(--line) pl-4 sm:pl-8">
              <p className="text-[13px] text-(--muted)">Por mês <span className="hidden sm:inline">(clientes com acesso)</span></p>
              <p className="mt-1 text-[28px] font-semibold leading-none tracking-[-0.045em] sm:text-[42px]">
                <Money hidden={hidden} stamp={stamp} value={data.mrr} />
              </p>
            </div>
          </div>

          <Card className="grid grid-cols-3 divide-x divide-(--line)">
            {tiles.map((t) => (
              <Link key={t.label} href={t.href} className="px-4 py-4 transition-colors hover:bg-(--soft) sm:px-5">
                <p className="text-[12px] text-(--muted) sm:text-[13px]">{t.label}</p>
                <p className="mt-1 text-[22px] font-semibold tracking-[-0.03em]">{clients.data ? t.value : "–"}</p>
              </Link>
            ))}
          </Card>

          <Card className="p-5 [--hero-ink:var(--ink)] [--hero-muted:var(--muted)]">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[13px] font-semibold">Evolução da receita</p>
              <div className="flex gap-1">
                {([["total", "Acumulado"], ["day", data.granularity === "day" ? "Por dia" : "Por mês"]] as const).map(([key, label]) => (
                  <button key={key} type="button" aria-pressed={mode === key} onClick={() => setMode(key)} className={cn("h-7 rounded-full border px-3 text-[12px] font-medium", mode === key ? "border-(--strong) bg-(--strong) text-(--on-strong)" : "border-(--line) text-(--muted)")}>{label}</button>
                ))}
              </div>
            </div>
            <RevenueChart key={`${data.period}-${mode}-${stamp}`} points={data.series} monthly={data.granularity === "month"} cumulative={mode === "total"} hidden={hidden} />
            {data.series.some((x) => x.previous) && (
              <div className="mt-3 flex gap-4 text-[11px] text-(--muted)">
                <span className="flex items-center gap-2"><span className="h-0.5 w-4 rounded bg-(--ink)" />{LEGEND[data.period][0]}</span>
                <span className="flex items-center gap-2"><span className="w-4 border-t border-dashed border-(--muted)" />{LEGEND[data.period][1]}</span>
              </div>
            )}
          </Card>

          <div className="grid items-start gap-4 xl:grid-cols-2">
            <Agenda clients={todo} />
            <Entries hidden={hidden} />
          </div>
        </div>
      )}
    </>
  );
}
