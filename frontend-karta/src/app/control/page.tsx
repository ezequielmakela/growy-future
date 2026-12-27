"use client";

import { useLayoutEffect, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, Info, MessageCircle, Plus } from "lucide-react";
import { CountUp } from "@/components/growy/CountUp";
import { cn } from "@/lib/utils";
import { BarChart } from "./_control/BarChart";
import { useControl, useData } from "./_control/context";
import { STATUS, date, percent, whatsappLink } from "./_control/format";
import { PeriodSwitch } from "./_control/PeriodSwitch";
import { Card, CardTitle, Change, Empty, ErrorBar, Loading, Segmented, iconButton, primary } from "./_control/kit";
import type { Client, Metrics, Period } from "./_control/types";

const LEGEND: Record<Period, [string, string]> = { today: ["Dia", "Dia anterior"], month: ["Este mês", "Mês anterior"], "30d": ["Estes 30 dias", "30 dias antes"], year: ["Este ano", "Ano anterior"], all: ["", ""] };
const BEFORE: Record<Period, string> = { today: "vs. ontem", month: "vs. mês anterior", "30d": "vs. 30 dias antes", year: "vs. ano anterior", all: "" };

function Headline({ label, value, change, note, hint, stamp, hidden }: { hidden: boolean; label: string; value: number; change?: number | null; note?: string; hint?: string; stamp: number }) {
  return (
    <div className="min-w-0">
      <p className="flex items-center gap-1.5 text-[13px] text-(--muted)">
        {label}
        {hint && (
          <span title={hint} aria-label={hint} role="img">
            <Info size={13} />
          </span>
        )}
      </p>
      <p className="mt-2 flex items-baseline gap-2 text-[40px] font-semibold leading-none tracking-[-0.045em] sm:text-[48px]">
        {hidden ? <span aria-label="Valor escondido" className="tracking-[0.08em] text-(--muted)">••••</span> : <CountUp key={stamp} value={value} />}
        <span className="text-[16px] font-medium tracking-normal text-(--muted)">Kz</span>
      </p>
      <p className="mt-2 flex h-4 items-center gap-1.5 text-[12px] text-(--muted)">
        <Change value={change} />
        {change !== null && change !== undefined && note}
      </p>
    </div>
  );
}

export default function HomePage() {
  const { period, setPeriod } = useControl();
  const metrics = useData<Metrics>(`metrics?period=${period}`);
  const clients = useData<Client[]>("clients");
  const [mode, setMode] = useState<"day" | "total">("day");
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
    { label: "Pagamentos", ...data.payments },
    { label: "Novos", ...data.new },
    { label: "Renovações", ...data.renewals },
    { label: "Churn", value: data.churn, change: null, format: percent, hint: "Dos que já tiveram contrato, quantos estão expirados ou suspensos." },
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
          <div className="grid gap-8 px-1 pb-4 sm:grid-cols-2">
            <Headline hidden={hidden} stamp={stamp} label="Receita" value={data.revenue.value} change={data.revenue.change} note={BEFORE[data.period]} />
            <Headline hidden={hidden} stamp={stamp} label="MRR" value={data.mrr} hint="Receita por mês dos clientes com acesso: o último pagamento de cada um, dividido pelos meses que cobre." />
          </div>

          <Card className="grid max-sm:divide-y sm:grid-cols-4 sm:divide-x divide-(--line)">
            {stats.map((s) => (
              <div key={s.label} title={"hint" in s ? s.hint : undefined} className="flex items-center justify-between gap-2 px-5 py-4 sm:block">
                <p className="text-[12px] text-(--muted)">{s.label}</p>
                <p className="flex items-baseline gap-2 sm:mt-1.5">
                  <span className="text-[20px] font-semibold tracking-[-0.02em]">
                    <CountUp key={stamp} value={s.value} format={"format" in s ? s.format : undefined} duration={1.3} />
                  </span>
                  <Change value={s.change} />
                </p>
              </div>
            ))}
          </Card>

          <Card className="p-5">
            <CardTitle title={data.granularity === "day" ? "Receita por dia" : "Receita por mês"}>
              <Segmented value={mode} options={[["day", data.granularity === "day" ? "Por dia" : "Por mês"], ["total", "Acumulado"]]} onChange={setMode} />
            </CardTitle>
            {data.series.some((s) => s.previous) && (
              <div className="mt-2 flex gap-4 text-[11px] text-(--muted)">
                {LEGEND[data.period].map((text, i) => (
                  <span key={text} className="flex items-center gap-1.5">
                    <span className={cn("h-2 w-2 rounded-[2px]", i === 0 ? "bg-(--strong)" : "bg-(--ghost)")} />
                    {text}
                  </span>
                ))}
              </div>
            )}
            <BarChart key={`${data.period}-${mode}-${stamp}`} points={data.series} monthly={data.granularity === "month"} cumulative={mode === "total"} hidden={hidden} />
          </Card>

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
