"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  DollarSign,
  Percent,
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
import { API } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

interface MonthlyPoint {
  month: string;
  profit: number;
}

interface KontaData {
  revenue: number;
  cmv?: number;
  expenses: number;
  profit: number;
  margin: number;
  daily_revenue?: number;
  monthly_revenue?: number;
  monthly_series?: MonthlyPoint[];
  intelligence?: string;
}

const MONTHS = [
  "Jan",
  "Fev",
  "Mar",
  "Abr",
  "Mai",
  "Jun",
  "Jul",
  "Ago",
  "Set",
  "Out",
  "Nov",
  "Dez",
];

const fmt = (v?: number) =>
  new Intl.NumberFormat("pt-AO", {
    style: "currency",
    currency: "AOA",
    maximumFractionDigits: 0,
  }).format(v || 0);

function fallbackDiagnostic(d: KontaData): string {
  if (d.margin <= 0) {
    return "Estás a perder dinheiro: o CMV e as despesas estão acima do faturamento. Prioridade imediata: rever preços e cortar desperdício no menu antes de tentar vender mais.";
  }
  if (d.margin < 15) {
    return "Margem apertada. O restaurante está a trabalhar muito para sobrar pouco. Revê o CMV dos pratos mais vendidos e reduz despesas fixas não essenciais.";
  }
  if (d.margin < 30) {
    return "Margem razoável, mas ainda vulnerável. Foca no ticket médio (upsell no Karta) e na recorrência (Volta) para proteger o lucro.";
  }
  return "Margem saudável. Próximo passo: aumentar o ticket médio com upsell no Karta, ativar a recorrência no Volta e manter o CMV controlado no Admin.";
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
    <Card className="bg-[#0a1120] border-white/[0.08] rounded-2xl">
      <CardContent className="p-5">
        <div className="flex items-center gap-2 text-[#858b94] mb-3">
          <span className="text-[#b89a62]">{icon}</span>
          <span className="font-mono-tech text-[10px] uppercase tracking-[0.16em]">
            {label}
          </span>
        </div>
        <p
          className={`font-display text-2xl sm:text-3xl font-semibold tracking-tight tabular-nums ${valueColor}`}
        >
          {value}
        </p>
      </CardContent>
    </Card>
  );
}

export default function KontaPage() {
  const { slug } = useParams<{ slug: string }>();
  const [data, setData] = useState<KontaData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!slug) return;
    setError("");
    try {
      const res = await fetch(`${API}/api/konta/${slug}/profit`, {
        cache: "no-store",
      });
      if (!res.ok) throw new Error("Falha ao carregar o Konta.");
      const json: KontaData = await res.json();
      setData(json);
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

  const chartData = useMemo<MonthlyPoint[]>(() => {
    if (data?.monthly_series && data.monthly_series.length > 0) {
      return data.monthly_series;
    }
    return MONTHS.map((month) => ({ month, profit: 0 }));
  }, [data]);

  const hasSeries = Boolean(data?.monthly_series && data.monthly_series.length > 0);

  if (loading) {
    return (
      <main className="min-h-screen bg-[#050912] text-[#f3f1eb] px-4 sm:px-6 py-10">
        <div className="max-w-6xl mx-auto animate-pulse space-y-4">
          <div className="h-4 w-28 rounded bg-white/[0.06]" />
          <div className="h-9 w-44 rounded bg-white/[0.08]" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 pt-6">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-28 rounded-2xl bg-[#0a1120] border border-white/[0.06]"
              />
            ))}
          </div>
          <div className="h-72 rounded-2xl bg-[#0a1120] border border-white/[0.06]" />
          <div className="h-32 rounded-2xl bg-[#0a1120] border border-white/[0.06]" />
        </div>
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="min-h-screen bg-[#050912] text-[#f3f1eb] px-4 sm:px-6 py-16 flex items-center justify-center">
        <div className="max-w-md w-full text-center space-y-4">
          <h1 className="font-display text-2xl font-semibold">
            Konta indisponível
          </h1>
          <p className="text-sm text-[#858b94]">{error}</p>
          <div className="flex justify-center gap-3">
            <button
              onClick={() => void load()}
              className="px-5 py-2.5 rounded-full bg-[#b89a62] text-[#101b30] text-xs font-semibold"
            >
              Tentar novamente
            </button>
            <Link
              href="/"
              className="px-5 py-2.5 rounded-full border border-white/[0.12] text-xs font-medium text-[#f3f1eb]"
            >
              Voltar
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const daily = data.daily_revenue ?? data.revenue;
  const monthly = data.monthly_revenue ?? data.revenue;
  const intelligence = data.intelligence || fallbackDiagnostic(data);

  return (
    <main className="min-h-screen bg-[#050912] text-[#f3f1eb] px-4 sm:px-6 py-10 sm:py-12 selection:bg-[#b89a62] selection:text-[#101b30]">
      <div className="max-w-6xl mx-auto">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-[#858b94] hover:text-[#f3f1eb] transition-colors"
        >
          <ArrowLeft size={14} /> Voltar ao portal
        </Link>

        <header className="mt-6 mb-8">
          <div className="flex items-center gap-3">
            <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">
              Konta
            </h1>
            <Badge
              variant="outline"
              className="font-mono-tech text-[9px] uppercase tracking-[0.16em] border-white/[0.12] text-[#858b94]"
            >
              Diagnóstico
            </Badge>
          </div>
          <p className="text-sm text-[#858b94] mt-1.5">
            Faturamento é ego. Lucro é rei.
          </p>
        </header>

        {/* 4 cards — só o essencial */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <KpiCard
            label="Faturamento diário"
            value={fmt(daily)}
            icon={<TrendingUp size={15} />}
          />
          <KpiCard
            label="Faturamento mensal"
            value={fmt(monthly)}
            icon={<TrendingUp size={15} />}
          />
          <KpiCard
            label="Lucro"
            value={fmt(data.profit)}
            tone={data.profit >= 0 ? "positive" : "negative"}
            icon={<DollarSign size={15} />}
          />
          <KpiCard
            label="Margem"
            value={`${Number(data.margin || 0).toFixed(1)}%`}
            tone={data.margin >= 10 ? "gold" : "negative"}
            icon={<Percent size={15} />}
          />
        </section>

        {/* Gráfico Lucro Jan–Dez */}
        <Card className="mt-4 bg-[#0a1120] border-white/[0.08] rounded-2xl">
          <CardContent className="p-5 sm:p-6">
            <div className="flex items-start justify-between gap-4 mb-5">
              <div>
                <p className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#858b94]">
                  Evolução
                </p>
                <h2 className="font-display text-lg sm:text-xl font-semibold mt-0.5">
                  Lucro · Janeiro a Dezembro
                </h2>
              </div>
              <Badge
                variant="outline"
                className="font-mono-tech text-[9px] uppercase tracking-[0.14em] border-white/[0.12] text-[#858b94] shrink-0"
              >
                {hasSeries ? "Histórico real" : "Sem histórico"}
              </Badge>
            </div>

            <div className="h-56 sm:h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={chartData}
                  margin={{ top: 8, right: 4, left: -18, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="kontaProfit" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#b89a62" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#b89a62" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    vertical={false}
                    stroke="rgba(243,241,235,0.06)"
                  />
                  <XAxis
                    dataKey="month"
                    tick={{ fill: "#858b94", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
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
                  <Area
                    type="monotone"
                    dataKey="profit"
                    stroke="#b89a62"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#kontaProfit)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {!hasSeries && (
              <p className="text-[11px] text-[#858b94] mt-2">
                O gráfico enche à medida que fechas os meses no Growy OS.
              </p>
            )}
          </CardContent>
        </Card>

        {/* Growy Intelligence */}
        <Card className="mt-4 bg-[#0a1120] border-[#b89a62]/25 rounded-2xl">
          <CardContent className="p-5 sm:p-6 flex gap-4 items-start">
            <div className="w-9 h-9 rounded-xl bg-[#b89a62]/15 flex items-center justify-center shrink-0">
              <Activity size={18} className="text-[#b89a62]" />
            </div>
            <div>
              <p className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#b89a62] mb-1">
                Growy Intelligence
              </p>
              <h2 className="font-display text-lg font-semibold mb-1.5">
                O que está a acontecer e o que fazer
              </h2>
              <p className="text-sm text-[#f3f1eb]/80 leading-relaxed">
                {intelligence}
              </p>
              <p className="text-[11px] text-[#858b94] mt-3">
                Os números são calculados por código; a IA explica — nunca
                inventa dados.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
