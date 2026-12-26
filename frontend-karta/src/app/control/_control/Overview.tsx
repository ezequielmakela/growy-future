"use client";

import { useState, type ReactNode } from "react";
import { ArrowDownToLine, ArrowUpRight, Banknote, ChartNoAxesColumn, Filter, Info, LogOut, Receipt, RefreshCw, Store, TrendingDown, TrendingUp, type LucideIcon } from "lucide-react";
import { motion } from "framer-motion";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Art, type ArtName } from "@/components/growy/art";
import { CountUp } from "@/components/growy/CountUp";
import { cn } from "@/lib/utils";
import { STATUS, compact, date, kz, num } from "./format";
import { Card, CardTitle, EASE, Empty, Pills, primary } from "./ui";
import type { AuditEvent, Client, Overview as Data, PaymentEntry, Tab } from "./types";

type Period = "today" | "month" | "30d" | "year" | "all";
const PERIODS: [Period, string][] = [["today", "Hoje"], ["month", "Este mês"], ["30d", "Últimos 30 dias"], ["year", "Este ano"], ["all", "Todo o período"]];
const WITH_ACCESS = ["active", "expiring", "grace"];
/* cada pagamento abre 90 dias de contrato */
const CONTRACT_MONTHS = 3;

const time = (p: PaymentEntry) => (p.received_at ? new Date(p.received_at).getTime() : NaN);
const sum = (list: PaymentEntry[]) => list.reduce((s, p) => s + Number(p.amount), 0);

/* intervalo escolhido e o anterior, do mesmo tamanho */
function range(period: Period, payments: PaymentEntry[]) {
  const now = new Date();
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (period === "today") return { from: day, prev: new Date(day.getTime() - 864e5) };
  if (period === "month") return { from: new Date(now.getFullYear(), now.getMonth(), 1), prev: new Date(now.getFullYear(), now.getMonth() - 1, 1) };
  if (period === "30d") return { from: new Date(day.getTime() - 29 * 864e5), prev: new Date(day.getTime() - 59 * 864e5) };
  if (period === "year") return { from: new Date(now.getFullYear(), 0, 1), prev: new Date(now.getFullYear() - 1, 0, 1) };
  const first = Math.min(day.getTime(), ...payments.map(time).filter(Number.isFinite));
  return { from: new Date(first), prev: null };
}

/* o primeiro pagamento de cada restaurante é "novo"; os seguintes são renovações */
function firstPayments(payments: PaymentEntry[]) {
  const first = new Map<string, PaymentEntry>();
  [...payments].sort((a, b) => time(a) - time(b)).forEach((p) => {
    if (!first.has(p.restaurant_slug)) first.set(p.restaurant_slug, p);
  });
  return new Set([...first.values()].map((p) => p.id));
}

/* um ponto por dia; em períodos longos, um por mês */
function series(from: Date, payments: PaymentEntry[], isNew: Set<PaymentEntry["id"]>, byMonth = false) {
  const today = new Date();
  const monthly = byMonth || today.getTime() - from.getTime() > 92 * 864e5;
  const key = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${monthly ? 0 : d.getDate()}`;
  const points = new Map<string, { label: string; total: number; count: number; average: number; novos: number; renovacoes: number }>();
  for (let d = new Date(from.getFullYear(), from.getMonth(), monthly ? 1 : from.getDate()); d <= today; monthly ? d.setMonth(d.getMonth() + 1) : d.setDate(d.getDate() + 1)) {
    const label = new Intl.DateTimeFormat("pt-AO", monthly ? { month: "short" } : { day: "2-digit", month: "2-digit" }).format(d);
    points.set(key(d), { label, total: 0, count: 0, average: 0, novos: 0, renovacoes: 0 });
  }
  payments.forEach((p) => {
    const t = time(p);
    if (!(t >= from.getTime())) return;
    const point = points.get(key(new Date(t)));
    if (!point) return;
    point.total += Number(p.amount);
    point.count += 1;
    point.average = point.total / point.count;
    if (isNew.has(p.id)) point.novos += 1;
    else point.renovacoes += 1;
  });
  return [...points.values()];
}

function Tip({ active, payload, label, format }: { active?: boolean; payload?: { value?: number; name?: string }[]; label?: string; format: (v: number) => string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-(--line) bg-(--card) px-3 py-2 text-(--ink) shadow-(--shadow-up)">
      <p className="text-[12px] text-(--muted)">{label}</p>
      {payload.map((p) => (
        <p key={p.name} className="text-[13px] font-semibold tabular-nums">{format(p.value ?? 0)}{payload.length > 1 && <span className="ml-1.5 font-normal text-(--muted)">{p.name}</span>}</p>
      ))}
    </div>
  );
}

const axis = { tick: { fill: "var(--muted)", fontSize: 11 }, axisLine: false, tickLine: false } as const;

function Bars({ data, series: keys, format, height = "h-60" }: { data: object[]; series: { key: string; name: string; color: string }[]; format: (v: number) => string; height?: string }) {
  return (
    <div className={cn("mt-4", height)}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 4, right: 0, left: 0, bottom: 0 }} barGap={3}>
          <CartesianGrid vertical={false} stroke="var(--line)" />
          <XAxis dataKey="label" {...axis} tickMargin={10} minTickGap={16} />
          <YAxis {...axis} width={48} tickFormatter={compact} allowDecimals={false} />
          <Tooltip content={<Tip format={format} />} cursor={{ fill: "var(--soft)" }} />
          {keys.map((k) => (
            <Bar key={k.key} dataKey={k.key} name={k.name} fill={k.color} radius={[4, 4, 0, 0]} maxBarSize={32} animationDuration={1100} animationEasing="ease-out" />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function Change({ value, small }: { value: number | null; small?: boolean }) {
  if (value === null) return null;
  return (
    <span className={cn("inline-flex items-center gap-1 font-medium text-(--muted)", small ? "text-[11px]" : "text-[12px]")}>
      {value >= 0 ? <TrendingUp size={small ? 12 : 14} /> : <TrendingDown size={small ? 12 : 14} />}
      {Math.abs(value).toFixed(0)}%
    </span>
  );
}

function Headline({ label, value, change, hint, art }: { label: string; value: number | null; change: number | null; hint?: string; art: ArtName }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <div className="min-w-0">
        <p className="flex items-center gap-1.5 text-[13px] font-medium">
          {label}
          {hint && <span title={hint} aria-label={hint}><Info size={13} className="text-(--muted)" /></span>}
        </p>
        <p className="mt-2 flex flex-wrap items-baseline gap-x-2">
          <span className="text-[20px] font-semibold text-(--muted)">Kz</span>
          <span className="text-[36px] font-semibold leading-none tracking-[-0.035em] sm:text-[42px]">{value === null ? "—" : <CountUp value={value} />}</span>
          <Change value={change} />
        </p>
      </div>
      <Art name={art} size={104} className="shrink-0 max-[420px]:hidden" />
    </div>
  );
}

function Title({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <span className="flex items-center gap-2 text-[13px] font-medium">
      <Icon size={15} strokeWidth={1.7} />
      {children}
    </span>
  );
}

const grow = (width: number, delay: number) => ({ initial: { width: 0 }, animate: { width: `${width}%` }, transition: { duration: 1.2, delay, ease: EASE } });
const TONES = { active: "var(--ink)", expiring: "color-mix(in srgb, var(--ink) 62%, var(--card))", grace: "color-mix(in srgb, var(--ink) 46%, var(--card))", pending: "color-mix(in srgb, var(--ink) 32%, var(--card))", expired: "color-mix(in srgb, var(--ink) 20%, var(--card))", suspended: "color-mix(in srgb, var(--ink) 11%, var(--card))" };

export function Overview({
  data, clients, payments, audit, onTab, onPay,
}: {
  data: Data | null;
  clients: Client[];
  payments: PaymentEntry[];
  audit: AuditEvent[];
  onTab: (t: Tab) => void;
  onPay: (c?: Client) => void;
}) {
  const [period, setPeriod] = useState<Period>("month");
  const [evolution, setEvolution] = useState<"total" | "average">("total");

  const isNew = firstPayments(payments);
  const { from, prev } = range(period, payments);
  const current = payments.filter((p) => time(p) >= from.getTime());
  const before = prev ? payments.filter((p) => time(p) >= prev.getTime() && time(p) < from.getTime()) : [];
  const diff = (now: number, then: number) => (then > 0 ? ((now - then) / then) * 100 : null);
  const news = (list: PaymentEntry[]) => list.filter((p) => isNew.has(p.id)).length;
  const average = (list: PaymentEntry[]) => (list.length ? sum(list) / list.length : 0);

  const recurring = clients.filter((c) => WITH_ACCESS.includes(c.contract_status)).reduce((s, c) => s + Number(c.last_payment_amount ?? 0), 0) / CONTRACT_MONTHS;
  const lost = clients.filter((c) => c.contract_status === "expired" || c.contract_status === "suspended").length;

  const daily = series(period === "today" ? new Date(from.getTime() - 6 * 864e5) : from, payments, isNew);
  const months = series(new Date(new Date().getFullYear(), new Date().getMonth() - 6, 1), payments, isNew, true);

  const paid = clients.filter((c) => c.last_payment_at).length;
  const open = clients.filter((c) => WITH_ACCESS.includes(c.contract_status)).length;
  const unpaid = clients.length - paid;
  const share = (v: number) => (clients.length ? (v / clients.length) * 100 : 0);
  const statuses = (Object.keys(TONES) as (keyof typeof TONES)[]).map((s) => ({ status: s, count: clients.filter((c) => c.contract_status === s).length }));

  const names = new Map(clients.map((c) => [c.slug, c.name]));
  const todo = ["pending", "grace", "expired", "expiring"].flatMap((s) => clients.filter((c) => c.contract_status === s)).slice(0, 4);

  const stats: { icon: LucideIcon; label: string; value: number; format?: (v: number) => string; change: number | null }[] = [
    { icon: Receipt, label: "Pagamentos", value: current.length, change: diff(current.length, before.length) },
    { icon: ArrowDownToLine, label: "Novos", value: news(current), change: diff(news(current), news(before)) },
    { icon: RefreshCw, label: "Renovações", value: current.length - news(current), change: diff(current.length - news(current), before.length - news(before)) },
    { icon: Banknote, label: "Valor médio", value: Math.round(average(current)), format: kz, change: diff(average(current), average(before)) },
    { icon: LogOut, label: "Sem renovar", value: Math.round(share(lost)), format: (v) => `${num(v)}%`, change: null },
  ];

  return (
    <div className="space-y-4">
      <div id="gc-resumo" className="flex scroll-mt-4 gap-2 overflow-x-auto [scrollbar-width:none]">
        {PERIODS.map(([key, label]) => (
          <button key={key} type="button" onClick={() => setPeriod(key)} aria-pressed={period === key} className={cn("h-9 shrink-0 rounded-full border px-4 text-[12.5px] font-medium transition-colors duration-300", period === key ? "border-(--strong) bg-(--soft) text-(--ink)" : "border-(--line) text-(--muted) hover:bg-(--soft) hover:text-(--ink)")}>
            {label}
          </button>
        ))}
      </div>

      <div className="grid gap-x-8 lg:grid-cols-2 lg:divide-x lg:divide-(--line)">
        <Headline label="Recebido" value={data ? sum(current) : null} change={diff(sum(current), sum(before))} art="cash" />
        <div className="border-t border-(--line) pt-2 lg:border-t-0 lg:pl-8 lg:pt-0">
          <Headline label="Receita recorrente por mês" hint="Último pagamento de cada cliente com acesso, dividido pelos 3 meses do contrato." value={data ? Math.round(recurring) : null} change={null} art="calendar" />
        </div>
      </div>

      <Card className="grid grid-cols-2 gap-y-5 p-5 sm:grid-cols-3 xl:grid-cols-5">
        {stats.map((s) => (
          <div key={s.label} className="min-w-0 xl:justify-self-center xl:first:justify-self-start xl:last:justify-self-end">
            <Title icon={s.icon}>{s.label}</Title>
            <p className="mt-2 flex items-baseline gap-1.5">
              <span className="truncate text-[20px] font-semibold tracking-[-0.02em]">{data ? <CountUp value={s.value} format={s.format} duration={1.3} /> : "—"}</span>
              <Change value={s.change} small />
            </p>
          </div>
        ))}
      </Card>

      <Card className="p-5">
        <Title icon={TrendingUp}>Recebido por dia</Title>
        <Bars data={daily} series={[{ key: "total", name: "Recebido", color: "var(--strong)" }]} format={kz} height="h-64" />
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <Title icon={Filter}>Do registo ao acesso</Title>
          <p className="mt-3 text-[28px] font-semibold tracking-[-0.03em]"><CountUp value={Math.round(share(open))} format={(v) => `${v}%`} /></p>
          <p className="text-[12px] text-(--muted)">dos restaurantes registados têm acesso activo ({num(open)} de {num(clients.length)}).</p>
          <div className="mt-4 space-y-3">
            {([["Registaram", clients.length], ["Já pagaram", paid], ["Com acesso", open]] as const).map(([label, value], i) => (
              <div key={label} className="grid grid-cols-[84px_1fr_auto] items-center gap-3 text-[12px]">
                <span>{label}</span>
                <span className="h-2 overflow-hidden rounded-full bg-(--soft)">
                  <motion.span {...grow(share(value), i * 0.12)} className="block h-full rounded-full bg-(--strong)" />
                </span>
                <span className="w-16 text-right tabular-nums"><b>{num(value)}</b> <span className="text-(--muted)">{share(value).toFixed(0)}%</span></span>
              </div>
            ))}
          </div>
          <p className="mt-4 rounded-xl bg-(--soft) px-3 py-2.5 text-[12px]">
            {unpaid > 0 ? <>Onde mais perdes: <b>{num(unpaid)}</b> {unpaid === 1 ? "registou-se e ainda não pagou" : "registaram-se e ainda não pagaram"}.</> : "Todos os registados já pagaram."}
          </p>
        </Card>

        <Card className="p-5">
          <CardTitle title="Contratos">
            <button type="button" onClick={() => onTab("clients")} className="inline-flex items-center gap-1 text-[12px] font-medium text-(--muted) hover:text-(--ink)">Ver clientes <ArrowUpRight size={13} /></button>
          </CardTitle>
          <div className="mt-3 flex h-5 gap-px overflow-hidden rounded-md bg-(--soft)">
            {statuses.filter((s) => s.count).map((s, i) => (
              <motion.span key={s.status} {...grow(share(s.count), i * 0.08)} title={`${STATUS[s.status]}: ${s.count}`} style={{ background: TONES[s.status] }} />
            ))}
          </div>
          <dl className="mt-4 space-y-2.5">
            {statuses.map((s) => (
              <div key={s.status} className="flex items-center gap-2 text-[12.5px]">
                <span className="h-2 w-2 rounded-full" style={{ background: TONES[s.status] }} />
                <dt className="mr-auto">{STATUS[s.status]}</dt>
                <dd className="tabular-nums"><b>{num(s.count)}</b> <span className="inline-block w-10 text-right text-(--muted)">{share(s.count).toFixed(0)}%</span></dd>
              </div>
            ))}
          </dl>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card id="gc-evolucao" className="p-5">
          <CardTitle title="Evolução">
            <Pills value={evolution} options={[["total", "Recebido"], ["average", "Valor médio"]]} onChange={setEvolution} />
          </CardTitle>
          <Bars data={months} series={[{ key: evolution, name: evolution === "total" ? "Recebido" : "Valor médio", color: "var(--strong)" }]} format={kz} />
        </Card>
        <Card className="p-5">
          <CardTitle title="Novos e renovações">
            <span className="flex gap-3 text-[11.5px] text-(--muted)">
              <span className="flex items-center gap-1.5"><i className="h-1.5 w-1.5 rounded-full bg-(--strong)" />Novos</span>
              <span className="flex items-center gap-1.5"><i className="h-1.5 w-1.5 rounded-full bg-(--muted)" />Renovações</span>
            </span>
          </CardTitle>
          <Bars data={months} series={[{ key: "novos", name: "novos", color: "var(--strong)" }, { key: "renovacoes", name: "renovações", color: "var(--muted)" }]} format={num} />
        </Card>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card id="gc-atencao" className="p-5">
          <Title icon={Store}>A precisar de ti</Title>
          {todo.length === 0 ? (
            <Empty title="Está tudo em dia" />
          ) : (
            <ul className="mt-2 divide-y divide-(--line)">
              {todo.map((c) => (
                <li key={c.slug} className="flex items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium">{c.name}</p>
                    <p className="text-[12px] text-(--muted)">{STATUS[c.contract_status] ?? c.contract_status}</p>
                  </div>
                  <button type="button" onClick={() => onPay(c)} className={cn(primary, "!h-8 !px-3 !text-[12px]")}>Pagamento</button>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card className="p-5">
          <CardTitle title="Actividade recente">
            <button type="button" onClick={() => onTab("activity")} className="inline-flex items-center gap-1 text-[12px] font-medium text-(--muted) hover:text-(--ink)">Ver tudo <ArrowUpRight size={13} /></button>
          </CardTitle>
          {audit.length === 0 ? (
            <Empty title="Sem actividade" />
          ) : (
            <ul>
              {audit.slice(0, 5).map((e, i) => (
                <li key={`${e.when}-${i}`} className="py-2.5">
                  <p className="truncate text-[13px]"><span className="font-medium">{names.get(e.restaurant_slug) ?? "Operação interna"}</span> <span className="text-(--muted)">{e.action}</span></p>
                  <p className="text-[12px] text-(--muted)">{e.who} · {date(e.when, true)}{e.amount != null && ` · ${kz(e.amount)}`}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
      {!payments.length && data && <p className="flex items-center justify-center gap-2 text-[12px] text-(--muted)"><ChartNoAxesColumn size={14} /> Os gráficos enchem com o primeiro pagamento.</p>}
    </div>
  );
}
