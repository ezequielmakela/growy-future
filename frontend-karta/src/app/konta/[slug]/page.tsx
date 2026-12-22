// frontend-karta/src/app/konta/[slug]/page.tsx
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Activity, ArrowLeft, DollarSign, Percent, TrendingUp } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { API } from "@/lib/api";
import { authFetch } from "@/lib/session";

interface MonthlyPoint {
  month: string;
  profit: number;
}

interface KontaData {
  revenue: number;
  daily_revenue: number;
  monthly_revenue: number;
  cmv: number;
  expenses: number;
  profit: number;
  margin: number;
  monthly_series: MonthlyPoint[];
  intelligence: string;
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
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!slug) return;
    setError("");
    try {
      const res = await authFetch(`${API}/api/konta/${slug}/profit`);
      if (!res.ok) throw new Error("Falha ao carregar Konta");
      setData(await res.json());
    } catch {
      setError("Não foi possível carregar o diagnóstico financeiro.");
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    let active = true;
    const run = async () => {
      await Promise.resolve();
      if (active) await load();
    };
    void run();
    return () => {
      active = false;
    };
  }, [load]);

  const chartData = useMemo<MonthlyPoint[]>(() => data?.monthly_series ?? [], [data]);

  if (loading) {
    return (
      <main className="min-h-screen bg-[#050912] px-4 py-10 text-[#f3f1eb] sm:px-6">
        <div className="mx-auto max-w-6xl animate-pulse space-y-4">
          <div className="h-4 w-28 rounded bg-white/[0.06]" />
          <div className="h-9 w-44 rounded bg-white/[0.08]" />
          <div className="grid grid-cols-2 gap-3 pt-6 sm:gap-4 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-28 rounded-2xl border border-white/[0.06] bg-[#0a1120]" />
            ))}
          </div>
          <div className="h-72 rounded-2xl border border-white/[0.06] bg-[#0a1120]" />
        </div>
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#050912] px-4 py-16 text-[#f3f1eb]">
        <div className="w-full max-w-md space-y-4 text-center">
          <h1 className="font-display text-2xl font-semibold">Konta indisponível</h1>
          <p className="text-sm text-[#858b94]">{error}</p>
          <div className="flex justify-center gap-3">
            <button
              onClick={() => void load()}
              className="rounded-full bg-[#b89a62] px-5 py-2.5 text-xs font-semibold text-[#101b30]"
            >
              Tentar novamente
            </button>
            <Link
              href="/entrar"
              className="rounded-full border border-white/[0.12] px-5 py-2.5 text-xs font-medium text-[#f3f1eb]"
            >
              Voltar
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#050912] px-4 py-10 text-[#f3f1eb] sm:px-6 sm:py-12">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/entrar"
          className="inline-flex items-center gap-1.5 text-xs text-[#858b94] transition-colors hover:text-[#f3f1eb]"
        >
          <ArrowLeft size={14} /> Voltar
        </Link>

        <header className="mb-8 mt-6">
          <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">Konta</h1>
          <p className="mt-1.5 text-sm text-[#858b94]">Faturamento é ego, Lucro é rei.</p>
        </header>

        <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <KpiCard label="Faturamento diário" value={fmt(data.daily_revenue)} icon={<TrendingUp size={15} />} />
          <KpiCard label="Faturamento mensal" value={fmt(data.monthly_revenue)} icon={<TrendingUp size={15} />} />
          <KpiCard
            label="Lucro"
            value={fmt(data.profit)}
            tone={data.profit >= 0 ? "positive" : "negative"}
            icon={<DollarSign size={15} />}
          />
          <KpiCard
            label="Margem"
            value={`${data.margin.toFixed(1)}%`}
            tone={data.margin >= 10 ? "gold" : "negative"}
            icon={<Percent size={15} />}
          />
        </section>

        <section className="mt-4 rounded-2xl border border-white/[0.08] bg-[#0a1120] p-5 sm:p-6">
          <div className="mb-5">
            <p className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#858b94]">Evolução</p>
            <h2 className="mt-0.5 font-display text-lg font-semibold sm:text-xl">Lucro · Janeiro a Dezembro</h2>
          </div>

          <div className="h-56 w-full sm:h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="kontaProfit" x1="0" y1="0" x2="0" y2="1">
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
                  formatter={(value) => [fmt(Number(value)), "Lucro"]}
                />
                <Area type="monotone" dataKey="profit" stroke="#b89a62" strokeWidth={2} fillOpacity={1} fill="url(#kontaProfit)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="mt-4 flex items-start gap-4 rounded-2xl border border-[#b89a62]/25 bg-[#0a1120] p-5 sm:p-6">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#b89a62]/15">
            <Activity size={18} className="text-[#b89a62]" />
          </div>
          <div>
            <p className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#b89a62]">Growy Intelligence</p>
            <h2 className="mb-1.5 mt-1 font-display text-lg font-semibold">
              O que está a acontecer e o que fazer
            </h2>
            <p className="text-sm leading-relaxed text-[#f3f1eb]/80">{data.intelligence}</p>
            <p className="mt-3 text-[11px] text-[#858b94]">
              Números calculados por código. A leitura é determinística e não inventa dados.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}

function KpiCard({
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
  const valueColor =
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
      <p className={`font-display text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl ${valueColor}`}>
        {value}
      </p>
    </div>
  );
}
