"use client";

import { useLayoutEffect, useState } from "react";
import Link from "next/link";
import { Banknote, Eye, EyeOff, Info, MessageCircle, Plus, RefreshCw, UserMinus, UserPlus } from "lucide-react";
import { CountUp } from "@/components/growy/CountUp";
import { cn } from "@/lib/utils";
import { useControl, useData } from "./_control/context";
import { STATUS, date, percent, whatsappLink } from "./_control/format";
import { Portfolio, TopClients } from "./_control/Insights";
import { PeriodSwitch } from "./_control/PeriodSwitch";
import { RevenueChart } from "./_control/RevenueChart";
import { Card, CardTitle, Change, Empty, ErrorBar, Loading, iconButton, primary } from "./_control/kit";
import type { Client, Metrics, Period } from "./_control/types";

const LEGEND: Record<Period, [string, string]> = { today: ["Dia", "Dia anterior"], month: ["Este mês", "Mês anterior"], "30d": ["Estes 30 dias", "30 dias antes"], year: ["Este ano", "Ano anterior"], all: ["", ""] };
const BEFORE: Record<Period, string> = { today: "vs. ontem", month: "vs. mês anterior", "30d": "vs. 30 dias antes", year: "vs. ano anterior", all: "" };

function Money({ value, stamp, hidden }: { value: number; stamp: number; hidden: boolean }) {
  return (
    <>
      {hidden ? <span aria-label="Valor escondido" className="tracking-[0.08em] opacity-60">••••</span> : <CountUp key={stamp} value={value} />}
      <span className="ml-2 text-[16px] font-medium tracking-normal opacity-55">Kz</span>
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

  const stats = data && [
    { label: "Pagamentos", Icon: Banknote, ...data.payments },
    { label: "Novos", Icon: UserPlus, ...data.new },
    { label: "Renovações", Icon: RefreshCw, ...data.renewals },
    { label: "Churn", Icon: UserMinus, value: data.churn, change: null, format: percent, hint: "Dos que já tiveram contrato, quantos estão expirados ou suspensos." },
  ];

  return (
    <>
      <div className="mb-8 flex items-center justify-between gap-3">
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

      {!data || !stats ? (
        !metrics.error && <Loading />
      ) : (
        <div className={cn("space-y-4 transition-opacity duration-300", metrics.loading && "opacity-60")}>
          <section className="gc-hero rounded-3xl p-5 sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-[13px] text-(--hero-muted)">Receita</p>
                <p className="gc-shine mt-2 text-[44px] font-semibold leading-none tracking-[-0.045em] sm:text-[56px]">
                  <Money hidden={hidden} stamp={stamp} value={data.revenue.value} />
                </p>
                <p className="mt-3 flex h-6 items-center gap-2 text-[12px] text-(--hero-muted)">
                  {data.revenue.change !== null && (
                    <>
                      <span className="rounded-full border border-white/15 bg-white/10 px-2 py-0.5 [&_span]:text-(--hero-ink)"><Change value={data.revenue.change} /></span>
                      {BEFORE[data.period]}
                    </>
                  )}
                </p>
              </div>
              <div className="flex gap-0.5 rounded-full border border-white/10 p-1">
                {([["total", "Acumulado"], ["day", data.granularity === "day" ? "Por dia" : "Por mês"]] as const).map(([key, label]) => (
                  <button key={key} type="button" aria-pressed={mode === key} onClick={() => setMode(key)} className={cn("h-7 rounded-full px-3 text-[12px] font-medium transition-colors duration-300", mode === key ? "bg-white/12 text-(--hero-ink)" : "text-(--hero-muted) hover:text-(--hero-ink)")}>
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <RevenueChart key={`${data.period}-${mode}-${stamp}`} points={data.series} monthly={data.granularity === "month"} cumulative={mode === "total"} hidden={hidden} />
            {data.series.some((s) => s.previous) && (
              <div className="mt-3 flex gap-4 text-[11px] text-(--hero-muted)">
                <span className="flex items-center gap-2"><span className="h-0.5 w-4 rounded bg-[#fbfaf6]" />{LEGEND[data.period][0]}</span>
                <span className="flex items-center gap-2"><span className="w-4 border-t border-dashed border-white/40" />{LEGEND[data.period][1]}</span>
              </div>
            )}
          </section>

          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-5">
            <Card className="col-span-2 p-5 xl:col-span-1">
              <p className="flex items-center gap-1.5 text-[12px] text-(--muted)">
                MRR
                <span role="img" title="Receita por mês dos clientes com acesso: o último pagamento de cada um, dividido pelos meses que cobre." aria-label="Receita por mês dos clientes com acesso"><Info size={13} /></span>
              </p>
              <p className="mt-4 whitespace-nowrap text-[24px] font-semibold leading-none tracking-[-0.035em]">
                <Money hidden={hidden} stamp={stamp} value={data.mrr} />
              </p>
            </Card>
            {stats.map((s) => (
              <Card key={s.label} className="p-5">
                <p className="flex items-center justify-between gap-2 text-[12px] text-(--muted)">
                  {s.label}
                  <s.Icon size={15} strokeWidth={1.6} />
                </p>
                <p title={"hint" in s ? s.hint : undefined} className="mt-4 flex items-baseline gap-2">
                  <span className="text-[24px] font-semibold leading-none tracking-[-0.035em]">
                    <CountUp key={stamp} value={s.value} format={"format" in s ? s.format : undefined} duration={1.3} />
                  </span>
                  <Change value={s.change} />
                </p>
              </Card>
            ))}
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Portfolio clients={clients.data ?? []} />
            <TopClients clients={clients.data ?? []} hidden={hidden} />
          </div>

          <Card className="overflow-hidden">
            <div className="px-5 pt-4 pb-2">
              <CardTitle title="A precisar de ti">
                <Link href="/control/clientes/renovacoes" className="text-[12px] text-(--muted) underline-offset-4 hover:text-(--ink) hover:underline">Ver renovações</Link>
              </CardTitle>
            </div>
            {todo.length === 0 ? (
              <Empty title="Está tudo em dia" />
            ) : (
              <ul className="divide-y divide-(--line)">
                {todo.slice(0, 5).map((c) => {
                  const wa = whatsappLink(c.whatsapp, `Olá! É da Growy, sobre o contrato do ${c.name}.`);
                  return (
                    <li key={c.slug} className="flex items-center gap-2 pr-3">
                      <Link href={`/control/clientes/${c.slug}`} className="flex min-w-0 flex-1 items-center justify-between gap-3 py-3 pl-5 transition-opacity hover:opacity-70">
                        <span className="truncate text-[13px] font-medium">{c.name}</span>
                        <span className="shrink-0 text-right text-[12px] text-(--muted)">
                          {STATUS[c.contract_status]}
                          {c.contract_ends_at && ` · ${date(c.contract_ends_at)}`}
                        </span>
                      </Link>
                      {wa && (
                        <a href={wa} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp de ${c.name}`} className={iconButton}>
                          <MessageCircle size={16} strokeWidth={1.6} />
                        </a>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>
      )}
    </>
  );
}
