"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  DollarSign,
  Percent,
  Receipt,
  TrendingUp,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppShell } from "@/components/AppShell";
import { API } from "@/lib/api";
import { authFetch } from "@/lib/session";

interface MonthPoint {
  month: string;
  revenue: number;
  profit: number;
}

interface KontaData {
  revenue: number;
  daily_revenue: number;
  monthly_revenue: number;
  cmv: number;
  cmv_pct: number;
  expenses: number;
  prime_cost: number;
  orders_count: number;
  ticket_medium: number;
  profit: number;
  margin: number;
  monthly_series: MonthPoint[];
  intelligence: string;
  actions: string[];
}

const fmt = (v?: number) =>
  new Intl.NumberFormat("pt-AO", {
    style: "currency",
    currency: "AOA",
    maximumFractionDigits: 0,
  }).format(v || 0);

export default function KontaPage() {
  const { slug } = useParams<{ slug: string }>();
  const [data, setData] = useState<KontaData | null>(null);
  const [loading, setLoading] = useState(true);
  const [denied, setDenied] = useState(false);
  const [mode, setMode] = useState<"profit" | "revenue">("profit");

  const load = useCallback(async () => {
    if (!slug) return;
    const res = await authFetch(`/api/konta/${slug}/profit`);
    if (res.status === 403 || res.status === 401) {
      setDenied(true);
      setLoading(false);
      return;
    }
    if (res.ok) setData(await res.json());
    setLoading(false);
  }, [slug]);

  useEffect(() => {
    void load();
  }, [load]);

  const chart = useMemo(() => data?.monthly_series ?? [], [data]);

  if (loading) {
    return (
      <AppShell slug={slug} name="..." role="owner" active="konta">
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-40 rounded bg-white/[0.06]" />
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-28 rounded-2xl bg-[#0a1120] border border-white/[0.06]" />
            ))}
          </div>
        </div>
      </AppShell>
    );
  }

  if (denied || !data) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#050912] px-4 text-[#f3f1eb]">
        <div className="max-w-md text-center">
          <h1 className="font-display text-2xl font-semibold">Konta exclusivo do dono</h1>
          <p className="mt-2 text-sm text-[#858b94]">
            O lucro e a margem só podem ser vistos pela conta do dono.
          </p>
          <Link href="/entrar" className="mt-5 inline-flex rounded-full border border-white/[0.12] px-5 py-2.5 text-xs">
            Voltar
          </Link>
        </div>
      </main>
    );
  }

  return (
    <AppShell slug={slug} name="Konta" role="owner" active="konta">
      <div className="space-y-5">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#b89a62]">
              Painel financeiro
            </p>
            <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight">Konta</h1>
            <p className="mt-1 text-sm text-[#858b94]">Faturamento é ego. Lucro é rei.</p>
          </div>
          <span className="rounded-full border border-[#b89a62]/30 bg-[#b89a62]/10 px-3 py-1 text-[11px] font-medium text-[#b89a62]">
            Visão do dono
          </span>
        </header>

        {/* 4 cards principais */}
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Kpi label="Faturamento diário" value={fmt(data.daily_revenue)} icon={<TrendingUp size={14} />} />
          <Kpi label="Faturamento mensal" value={fmt(data.monthly_revenue)} icon={<Receipt size={14} />} />
          <Kpi
            label="Lucro líquido"
            value={fmt(data.profit)}
            icon={<DollarSign size={14} />}
            tone={data.profit >= 0 ? "positive" : "negative"}
          />
          <Kpi
            label="Margem líquida"
            value={`${data.margin.toFixed(1)}%`}
            icon={<Percent size={14} />}
            tone={data.margin >= 10 ? "gold" : "negative"}
          />
        </section>

        {/* Faixa secundária de custos */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Mini label="CMV" value={`${fmt(data.cmv)} (${data.cmv_pct}%)`} />
          <Mini label="Despesas" value={fmt(data.expenses)} />
          <Mini label="Prime Cost" value={`${data.prime_cost}%`} />
          <Mini label="Ticket médio · pedidos" value={`${fmt(data.ticket_medium)} · ${data.orders_count}`} />
        </section>

        {/* Gráfico */}
        <section className="rounded-2xl border border-white/[0.08] bg-[#0a1120] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#858b94]">
                Evolução anual
              </p>
              <h2 className="mt-0.5 font-display text-lg font-semibold">
                {mode === "profit" ? "Lucro · Janeiro a Dezembro" : "Faturamento · Janeiro a Dezembro"}
              </h2>
            </div>
            <div className="flex rounded-full border border-white/[0.08] bg-[#050912] p-1 text-xs">
              <button
                onClick={() => setMode("profit")}
                className={`rounded-full px-3 py-1.5 ${mode === "profit" ? "bg-[#b89a62] text-[#101b30] font-semibold" : "text-[#858b94]"}`}
              >
                Lucro
              </button>
              <button
                onClick={() => setMode("revenue")}
                className={`rounded-full px-3 py-1.5 ${mode === "revenue" ? "bg-[#b89a62] text-[#101b30] font-semibold" : "text-[#858b94]"}`}
              >
                Faturamento
              </button>
            </div>
          </div>

          <div className="mt-5 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chart} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="kontaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#b89a62" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#b89a62" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="rgba(243,241,235,0.06)" />
                <XAxis dataKey="month" tick={{ fill: "#858b94", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis hide />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#101b30",
                    border: "1px solid rgba(243,241,235,0.1)",
                    borderRadius: 12,
                    color: "#f3f1eb",
                    fontSize: 12,
                  }}
                  formatter={(v) => [fmt(Number(v)), mode === "profit" ? "Lucro" : "Faturamento"]}
                />
                <Area
                  type="monotone"
                  dataKey={mode}
                  stroke="#b89a62"
                  strokeWidth={2.2}
                  fillOpacity={1}
                  fill="url(#kontaGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Diagnóstico automático */}
        <section className="rounded-2xl border border-[#b89a62]/25 bg-[#0a1120] p-5 sm:p-6 flex items-start gap-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#b89a62]/15">
            <Activity size={18} className="text-[#b89a62]" />
          </div>
          <div>
            <p className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#b89a62]">
              Leitura Growy
            </p>
            <h2 className="mt-1 font-display text-lg font-semibold">O que está a acontecer</h2>
            <p className="mt-1 text-sm text-[#f3f1eb]/85">{data.intelligence}</p>
            <ul className="mt-4 space-y-1.5">
              {data.actions.map((a) => (
                <li key={a} className="flex items-start gap-2 text-xs text-[#858b94]">
                  <ArrowUpRight size={13} className="text-[#b89a62] shrink-0 mt-0.5" />
                  {a}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[11px] text-[#858b94]/70">
              Cálculo determinístico sobre os teus dados reais. Sem números inventados.
            </p>
          </div>
        </section>
      </div>
    </AppShell>
  );
}

function Kpi({
  label,
  value,
  icon,
  tone = "neutral",
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  tone?: "neutral" | "positive" | "negative" | "gold";
}) {
  const color =
    tone === "positive"
      ? "text-[#6fc495]"
      : tone === "negative"
      ? "text-[#e08274]"
      : tone === "gold"
      ? "text-[#b89a62]"
      : "text-[#f3f1eb]";

  return (
    <div className="rounded-2xl border border-white/[0.08] bg-[#0a1120] p-5">
      <div className="mb-3 flex items-center gap-2 text-[#858b94]">
        <span className="text-[#b89a62]">{icon}</span>
        <span className="font-mono-tech text-[10px] uppercase tracking-[0.16em]">{label}</span>
      </div>
      <p className={`font-display text-2xl font-semibold tabular-nums sm:text-3xl ${color}`}>
        {value}
      </p>
    </div>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/[0.06] bg-[#0a1120]/70 px-4 py-3">
      <p className="font-mono-tech text-[9px] uppercase tracking-[0.14em] text-[#858b94]">{label}</p>
      <p className="mt-1 text-sm font-medium tabular-nums text-[#f3f1eb]">{value}</p>
    </div>
  );
}
