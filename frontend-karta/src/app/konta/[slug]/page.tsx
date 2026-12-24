"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowDownRight, ArrowLeft, ArrowUpRight, LayoutGrid, Plus, Receipt, Trash2, UtensilsCrossed } from "lucide-react";
import { Area, AreaChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import { API } from "@/lib/api";
import { authFetch } from "@/lib/session";

type Numbers = { revenue: number; cmv: number; expenses: number; profit: number; margin: number; orders: number };
type Summary = {
  restaurant: string;
  year: number;
  today: Numbers;
  month: Numbers;
  months: (Numbers & { name: string })[];
  happening: string;
  todo: string;
  top: { name: string; count: number; profit: number }[];
  expenses: { id: number; description: string; amount: number; date: string }[];
};
type View = "resumo" | "despesas" | "pratos";

const VIEWS = [
  { key: "resumo" as const, label: "Resumo", Icon: LayoutGrid },
  { key: "despesas" as const, label: "Despesas", Icon: Receipt },
  { key: "pratos" as const, label: "Pratos", Icon: UtensilsCrossed },
];

const fmt = (v: number) =>
  `${v < 0 ? "−" : ""}${String(Math.abs(Math.round(v))).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0")}\u00a0Kz`;

const CARD = "rounded-3xl border border-[#101b30]/[0.08] bg-white";

function localToday() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export default function KontaPage() {
  const { slug } = useParams<{ slug: string }>();
  const [data, setData] = useState<Summary | null>(null);
  const [view, setView] = useState<View>("resumo");
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ description: "", amount: "" });

  const load = useCallback(async () => {
    if (!slug) return;
    try {
      const res = await authFetch(`${API}/api/konta/${slug}/summary`);
      if (!res.ok) throw new Error();
      setData(await res.json());
      setError("");
    } catch {
      setError("Não foi possível carregar as contas.");
    }
  }, [slug]);

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, [load]);

  const addExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await authFetch(`${API}/api/konta/${slug}/expenses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: form.description.trim(), amount: Number(form.amount), date: localToday() }),
      });
      if (!res.ok) throw new Error();
      setForm({ description: "", amount: "" });
      setAdding(false);
      await load();
    } catch {
      alert("Não foi possível guardar a despesa.");
    } finally {
      setBusy(false);
    }
  };

  const removeExpense = async (id: number) => {
    if (!confirm("Apagar esta despesa?")) return;
    const res = await authFetch(`${API}/api/konta/expenses/${id}`, { method: "DELETE" });
    if (!res.ok) alert("Não foi possível apagar.");
    await load();
  };

  if (!data) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#f7f6f2] px-6 text-center text-[#101b30]">
        {error ? (
          <>
            <p className="text-sm">{error}</p>
            <button onClick={load} className="h-11 rounded-full bg-[#101b30] px-6 text-sm font-semibold text-white">Tentar de novo</button>
            <Link href="/entrar" className="text-sm text-[#101b30]/50">Voltar</Link>
          </>
        ) : (
          <p role="status" className="animate-pulse text-sm text-[#101b30]/50">A fazer as contas...</p>
        )}
      </main>
    );
  }

  const m = data.month;
  const empty = !m.revenue && !m.expenses;
  const losing = m.profit < 0;
  const tone = empty ? "#101b30" : losing ? "#c2412d" : "#17794a";
  const verdict = empty ? "Ainda sem movimentos este mês" : losing ? "Estás a perder este mês" : m.profit === 0 ? "Estás no zero este mês" : "Estás a ganhar este mês";
  const cards = [
    { label: "Vendas hoje", value: fmt(data.today.revenue), color: "#101b30" },
    { label: "Vendas do mês", value: fmt(m.revenue), color: "#101b30" },
    { label: "Lucro do mês", value: fmt(m.profit), color: tone },
    { label: "Margem", value: `${String(m.margin).replace(".", ",")}%`, color: tone },
  ];

  // ponto onde o gráfico passa de verde (ganho) a vermelho (perda)
  const max = Math.max(0, ...data.months.map((m) => m.profit));
  const min = Math.min(0, ...data.months.map((m) => m.profit));
  const zero = max === min ? 1 : max / (max - min);

  return (
    <div className="min-h-screen bg-[#f7f6f2] text-[#101b30] lg:pl-60">
      {/* sidebar no computador, barra em baixo no telemóvel */}
      <aside className="fixed inset-x-3 bottom-3 z-30 flex gap-1 rounded-full bg-[#101b30] p-1.5 text-white shadow-2xl lg:inset-y-0 lg:left-0 lg:right-auto lg:w-60 lg:flex-col lg:rounded-none lg:p-4 lg:shadow-none">
        <p className="hidden truncate px-3 pt-2 pb-6 font-display text-lg font-semibold lg:block">{data.restaurant}</p>
        {VIEWS.map(({ key, label, Icon }) => (
          <button key={key} onClick={() => setView(key)} aria-current={view === key} className={`flex h-12 flex-1 items-center justify-center gap-2 rounded-full text-[13px] font-semibold lg:flex-none lg:justify-start lg:rounded-2xl lg:px-3 lg:text-sm ${view === key ? "bg-white text-[#101b30]" : "text-white/55"}`}>
            <Icon size={17} /> {label}
          </button>
        ))}
        <Link href="/entrar" className="hidden h-12 items-center gap-2 rounded-2xl px-3 text-sm font-semibold text-white/55 lg:mt-auto lg:flex">
          <ArrowLeft size={17} /> Voltar
        </Link>
      </aside>

      <main className="mx-auto max-w-5xl px-4 pt-5 pb-28 lg:px-8 lg:pt-8 lg:pb-12">
        <header className="flex items-center gap-3">
          <Link href="/entrar" aria-label="Voltar" className="flex h-11 w-11 items-center justify-center rounded-full border border-[#101b30]/10 bg-white lg:hidden">
            <ArrowLeft size={18} />
          </Link>
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-semibold tracking-tight">{VIEWS.find((v) => v.key === view)!.label}</h1>
            <p className="truncate text-xs text-[#101b30]/45 lg:hidden">{data.restaurant}</p>
          </div>
        </header>

        {view === "resumo" && (
          <>
            <p className="mt-6 flex items-center gap-1.5 text-base font-semibold" style={{ color: tone }}>
              {!empty && (losing ? <ArrowDownRight size={20} /> : <ArrowUpRight size={20} />)}
              {verdict}
            </p>

            <dl className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
              {cards.map((c) => (
                <div key={c.label} className={`${CARD} min-w-0 p-4 sm:p-5`}>
                  <dt className="text-[13px] text-[#101b30]/50">{c.label}</dt>
                  <dd className="mt-2 font-display text-[clamp(1.15rem,5.5vw,1.65rem)] font-semibold tracking-tight tabular-nums" style={{ color: c.color }}>{c.value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 px-1 text-sm text-[#101b30]/55">
              <span>Custo dos pratos <strong className="font-semibold text-[#101b30]">{fmt(m.cmv)}</strong></span>
              <span>Despesas <strong className="font-semibold text-[#101b30]">{fmt(m.expenses)}</strong></span>
            </p>

            <section className={`${CARD} mt-4 min-w-0 p-5`}>
              <h2 className="font-semibold">Lucro por mês em {data.year}</h2>
            <div className="mt-4 h-52 sm:h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.months} margin={{ top: 8, right: 6, left: 6, bottom: 0 }}>
                  <defs>
                    <linearGradient id="kLine" x1="0" y1="0" x2="0" y2="1">
                      <stop offset={zero} stopColor="#101b30" />
                      <stop offset={zero} stopColor="#c2412d" />
                    </linearGradient>
                    <pattern id="kStripes" width="6" height="6" patternUnits="userSpaceOnUse">
                      <rect width="1.5" height="6" fill="#101b30" opacity="0.14" />
                    </pattern>
                  </defs>
                  <XAxis dataKey="name" tick={{ fill: "#858b94", fontSize: 11 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                  <ReferenceLine y={0} stroke="#101b30" strokeOpacity={0.2} />
                  <Tooltip
                    cursor={{ stroke: "#101b30", strokeWidth: 1 }}
                    contentStyle={{ borderRadius: 14, border: "1px solid rgba(16,27,48,0.08)", fontSize: 12 }}
                    formatter={(value) => [fmt(Number(value)), "Lucro"]}
                  />
                  <Area type="monotone" dataKey="profit" stroke={min < 0 ? "url(#kLine)" : "#101b30"} strokeWidth={2} fill="url(#kStripes)" activeDot={{ r: 5, fill: "#fff", stroke: "#101b30", strokeWidth: 2 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            </section>

            <section className="mt-4 rounded-3xl bg-[#101b30] p-5 text-[#f3f1eb] sm:p-6">
              <h2 className="text-sm font-semibold text-[#d0b175]">O que está a acontecer</h2>
              <p className="mt-2 leading-relaxed">{data.happening}</p>
              <h2 className="mt-4 text-sm font-semibold text-[#d0b175]">O que fazer</h2>
              <p className="mt-2 leading-relaxed">{data.todo}</p>
            </section>
          </>
        )}

        {view === "despesas" && (
          <div className="mt-6">
        <section className={`${CARD} p-5`}>
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Despesas</h2>
            <button onClick={() => setAdding((a) => !a)} aria-expanded={adding} className="flex h-10 items-center gap-1.5 rounded-full bg-[#101b30] px-4 text-[13px] font-semibold text-white">
              <Plus size={15} /> Registar
            </button>
          </div>

          {adding && (
            <form onSubmit={addExpense} className="mt-4 grid gap-2 sm:grid-cols-[2fr_1fr_auto]">
              <input required maxLength={255} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Em que gastaste?" aria-label="Descrição" className="h-12 rounded-2xl bg-[#101b30]/[0.05] px-4 text-base" />
              <input required type="number" min="1" step="any" inputMode="decimal" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="Valor em Kz" aria-label="Valor em kwanzas" className="h-12 rounded-2xl bg-[#101b30]/[0.05] px-4 text-base" />
              <button disabled={busy} className="h-12 rounded-full bg-[#101b30] px-6 text-sm font-semibold text-white disabled:opacity-50">Guardar</button>
            </form>
          )}

          <ul className="mt-3 divide-y divide-[#101b30]/[0.06]">
            {data.expenses.map((x) => (
              <li key={x.id} className="flex items-center gap-3 py-2 text-sm">
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{x.description}</span>
                  <span className="text-xs text-[#101b30]/40">{x.date.split("-").reverse().join("/")}</span>
                </span>
                <span className="font-semibold tabular-nums">{fmt(x.amount)}</span>
                <button onClick={() => removeExpense(x.id)} aria-label={`Apagar ${x.description}`} className="flex h-10 w-10 items-center justify-center text-[#101b30]/35">
                  <Trash2 size={15} />
                </button>
              </li>
            ))}
          </ul>
          {!data.expenses.length && <p className="py-3 text-sm text-[#101b30]/45">Sem despesas registadas, o lucro parece maior do que é.</p>}
        </section>
          </div>
        )}

        {view === "pratos" && (
          <section className={`${CARD} mt-6 p-5`}>
            <h2 className="font-semibold">Dão mais lucro este mês</h2>
            <ul className="mt-3 divide-y divide-[#101b30]/[0.06]">
              {data.top.map((t) => (
                <li key={t.name} className="flex justify-between gap-3 py-3 text-sm">
                  <span className="min-w-0 truncate">{t.name} <span className="text-[#101b30]/40">{t.count}×</span></span>
                  <span className="shrink-0 font-semibold tabular-nums">{fmt(t.profit)}</span>
                </li>
              ))}
            </ul>
            {!data.top.length && <p className="py-3 text-sm text-[#101b30]/45">Aparecem depois das primeiras vendas pagas.</p>}
          </section>
        )}
      </main>
    </div>
  );
}
