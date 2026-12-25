"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowDownRight, ArrowLeft, ArrowUpRight, LayoutGrid, Moon, Plus, Receipt, Sun, Trash2, UtensilsCrossed } from "lucide-react";
import { Bar, BarChart, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import { API } from "@/lib/api";
import { authFetch } from "@/lib/session";

type Numbers = { revenue: number; cmv: number; expenses: number; profit: number; margin: number; orders: number };
type Summary = {
  restaurant: string;
  year: number;
  today: Numbers;
  yesterday: Numbers;
  previous: Numbers;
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

const CARD = "rounded-3xl border border-[var(--line)] bg-[var(--card)]";

/* cores por tema: tudo o resto lê daqui */
const THEMES = {
  dark: { "--bg": "#080d16", "--card": "#111a2a", "--ink": "#f3f1eb", "--muted": "#8b9099", "--line": "rgba(243,241,235,0.09)", "--soft": "rgba(243,241,235,0.06)", "--up": "#5fce93", "--down": "#f0806c", "--bar": "#b89a62" },
  light: { "--bg": "#f3f1eb", "--card": "#ffffff", "--ink": "#080d16", "--muted": "#6b7280", "--line": "rgba(8,13,22,0.09)", "--soft": "rgba(8,13,22,0.05)", "--up": "#17794a", "--down": "#c2412d", "--bar": "#080d16" },
};
type Theme = keyof typeof THEMES;

function Change({ now, before }: { now: number; before: number }) {
  if (before <= 0) return null; // sem base de comparação não se inventa percentagem
  const pct = Math.round(((now - before) / before) * 100);
  const Icon = pct < 0 ? ArrowDownRight : ArrowUpRight;
  return (
    <span className="inline-flex items-center gap-0.5 text-xs font-semibold" style={{ color: pct < 0 ? "var(--down)" : "var(--up)" }}>
      <Icon size={13} /> {Math.abs(pct)}%
    </span>
  );
}

function localToday() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export default function KontaPage() {
  const { slug } = useParams<{ slug: string }>();
  const [data, setData] = useState<Summary | null>(null);
  const [view, setView] = useState<View>("resumo");
  const [theme, setTheme] = useState<Theme>("dark");
  const [metric, setMetric] = useState<"profit" | "revenue">("profit");
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ description: "", amount: "" });

  const load = useCallback(async () => {
    if (!slug) return;
    try {
      const res = await authFetch(`${API}/api/konta/${slug}/summary`);
      if (res.status === 403) return setError("As contas são só para o dono.");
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

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        if (localStorage.getItem("konta-theme") === "light") setTheme("light");
      } catch {}
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const toggleTheme = () => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    try {
      localStorage.setItem("konta-theme", next);
    } catch {}
  };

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
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#080d16] px-6 text-center text-[#f3f1eb]">
        {error ? (
          <>
            <p className="text-sm">{error}</p>
            <button onClick={load} className="h-11 rounded-full bg-[#f3f1eb] px-6 text-sm font-semibold !text-[#080d16]">Tentar de novo</button>
            <Link href="/entrar" className="text-sm text-white/50">Voltar</Link>
          </>
        ) : (
          <p role="status" className="animate-pulse text-sm text-white/50">A fazer as contas...</p>
        )}
      </main>
    );
  }

  const m = data.month;
  const empty = !m.revenue && !m.expenses;
  const losing = m.profit < 0;
  const tone = empty ? "var(--ink)" : losing ? "var(--down)" : "var(--up)";
  const verdict = empty ? "Ainda sem movimentos este mês" : losing ? "Estás a perder este mês" : m.profit === 0 ? "Estás no zero este mês" : "Estás a ganhar este mês";
  const ticket = m.orders ? m.revenue / m.orders : 0;
  const cards = [
    { label: "Vendas hoje", value: fmt(data.today.revenue), color: "var(--ink)", note: <span>Ontem {fmt(data.yesterday.revenue)}</span> },
    { label: "Vendas do mês", value: fmt(m.revenue), color: "var(--ink)", note: <Change now={m.revenue} before={data.previous.revenue} /> },
    { label: "Lucro do mês", value: fmt(m.profit), color: tone, note: data.previous.profit > 0 ? <Change now={m.profit} before={data.previous.profit} /> : null },
    { label: "Margem", value: `${String(m.margin).replace(".", ",")}%`, color: tone, note: <span>{empty ? "" : `De cada 100 Kz ficam ${Math.round(m.margin)}`}</span> },
  ];
  const details = [
    { label: "Pedidos", value: String(m.orders) },
    { label: "Ticket médio", value: fmt(ticket) },
    { label: "Custo dos pratos", value: fmt(m.cmv) },
    { label: "Despesas", value: fmt(m.expenses) },
  ];
  const chartName = metric === "profit" ? "Lucro" : "Vendas";

  return (
    <div style={THEMES[theme] as React.CSSProperties} className="min-h-screen bg-[var(--bg)] text-[var(--ink)] transition-colors lg:pl-60">
      {/* sidebar no computador, barra em baixo no telemóvel */}
      <aside className="fixed inset-x-3 bottom-3 z-30 flex gap-1 rounded-full bg-[#111a2a] p-1.5 text-white shadow-2xl ring-1 ring-white/10 lg:inset-y-0 lg:left-0 lg:right-auto lg:w-60 lg:flex-col lg:rounded-none lg:p-4 lg:shadow-none">
        <p className="hidden truncate px-3 pt-2 pb-6 text-lg font-semibold lg:block">{data.restaurant}</p>
        {VIEWS.map(({ key, label, Icon }) => (
          <button key={key} onClick={() => setView(key)} aria-current={view === key} className={`flex h-12 flex-1 items-center justify-center gap-2 rounded-full text-[13px] font-semibold lg:flex-none lg:justify-start lg:rounded-2xl lg:px-3 lg:text-sm ${view === key ? "bg-white text-[#080d16]" : "text-white/55"}`}>
            <Icon size={17} /> {label}
          </button>
        ))}
        <Link href="/entrar" className="hidden h-12 items-center gap-2 rounded-2xl px-3 text-sm font-semibold text-white/55 lg:mt-auto lg:flex">
          <ArrowLeft size={17} /> Voltar
        </Link>
      </aside>

      <main className="mx-auto max-w-5xl px-4 pt-5 pb-28 lg:px-8 lg:pt-8 lg:pb-12">
        <header className="flex items-center gap-3">
          <Link href="/entrar" aria-label="Voltar" className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--card)] lg:hidden">
            <ArrowLeft size={18} />
          </Link>
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-semibold tracking-tight">{VIEWS.find((v) => v.key === view)!.label}</h1>
            <p className="truncate text-xs text-[var(--muted)] lg:hidden">{data.restaurant}</p>
          </div>
          <button onClick={toggleTheme} aria-label={theme === "dark" ? "Modo claro" : "Modo escuro"} className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--card)]">
            {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
          </button>
        </header>

        {view === "resumo" && (
          <>
            <p className="mt-6 flex items-center gap-1.5 text-base font-semibold" style={{ color: tone }}>
              {!empty && (losing ? <ArrowDownRight size={20} /> : <ArrowUpRight size={20} />)}
              {verdict}
            </p>

            {/* um só bloco: os quatro números em cima, o resto em baixo */}
            <div className={`${CARD} mt-3 overflow-hidden`}>
              <dl className="grid grid-cols-2 gap-px bg-[var(--line)] xl:grid-cols-4">
                {cards.map((c) => (
                  <div key={c.label} className="min-w-0 bg-[var(--card)] p-4 sm:p-5">
                    <dt className="text-[13px] text-[var(--muted)]">{c.label}</dt>
                    <dd className="mt-2 text-[clamp(1.1rem,5.2vw,1.65rem)] font-semibold tracking-tight tabular-nums" style={{ color: c.color }}>{c.value}</dd>
                    <dd className="mt-1 min-h-4 text-xs text-[var(--muted)]">{c.note}</dd>
                  </div>
                ))}
              </dl>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-t border-[var(--line)] p-4 sm:grid-cols-4 sm:px-5">
                {details.map((d) => (
                  <div key={d.label} className="min-w-0">
                    <dt className="text-xs text-[var(--muted)]">{d.label}</dt>
                    <dd className="mt-0.5 truncate text-sm font-semibold tabular-nums">{d.value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <section className={`${CARD} mt-4 min-w-0 p-4 sm:p-5`}>
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-semibold">{data.year}</h2>
                <div className="flex gap-1 rounded-full bg-[var(--soft)] p-1">
                  {(["profit", "revenue"] as const).map((k) => (
                    <button key={k} onClick={() => setMetric(k)} aria-pressed={metric === k} className={`h-8 rounded-full px-4 text-xs font-semibold ${metric === k ? "bg-[var(--ink)] text-[var(--bg)]" : "text-[var(--muted)]"}`}>
                      {k === "profit" ? "Lucro" : "Vendas"}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-4 h-52 sm:h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.months} margin={{ top: 8, right: 0, left: 0, bottom: 0 }} barCategoryGap="22%">
                    <XAxis dataKey="name" tick={{ fill: "#8b9099", fontSize: 11 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                    <ReferenceLine y={0} stroke="#8b9099" strokeOpacity={0.35} />
                    <Tooltip
                      cursor={{ fill: "rgba(133,139,148,0.12)" }}
                      contentStyle={{ borderRadius: 14, border: "none", background: "#f3f1eb", color: "#080d16", fontSize: 12 }}
                      itemStyle={{ color: "#080d16" }}
                      formatter={(value) => [fmt(Number(value)), chartName]}
                    />
                    <Bar dataKey={metric} radius={[5, 5, 0, 0]} maxBarSize={44}>
                      {data.months.map((x) => (
                        <Cell key={x.name} fill={x[metric] < 0 ? "var(--down)" : "var(--bar)"} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="mt-4 rounded-3xl bg-[#111a2a] p-5 text-[#f3f1eb] ring-1 ring-white/10 sm:p-6">
              <h2 className="text-sm font-semibold text-[#b89a62]">O que está a acontecer</h2>
              <p className="mt-2 leading-relaxed">{data.happening}</p>
              <h2 className="mt-4 text-sm font-semibold text-[#b89a62]">O que fazer</h2>
              <p className="mt-2 leading-relaxed">{data.todo}</p>
            </section>
          </>
        )}

        {view === "despesas" && (
          <div className="mt-6">
        <section className={`${CARD} p-5`}>
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Despesas</h2>
            <button onClick={() => setAdding((a) => !a)} aria-expanded={adding} className="flex h-10 items-center gap-1.5 rounded-full bg-[var(--ink)] px-4 text-[13px] font-semibold text-[var(--bg)]">
              <Plus size={15} /> Registar
            </button>
          </div>

          {adding && (
            <form onSubmit={addExpense} className="mt-4 grid gap-2 sm:grid-cols-[2fr_1fr_auto]">
              <input required maxLength={255} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Em que gastaste?" aria-label="Descrição" className="h-12 rounded-2xl bg-[var(--soft)] px-4 text-base" />
              <input required type="number" min="1" step="any" inputMode="decimal" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="Valor em Kz" aria-label="Valor em kwanzas" className="h-12 rounded-2xl bg-[var(--soft)] px-4 text-base" />
              <button disabled={busy} className="h-12 rounded-full bg-[var(--ink)] px-6 text-sm font-semibold text-[var(--bg)] disabled:opacity-50">Guardar</button>
            </form>
          )}

          <ul className="mt-3 divide-y divide-[var(--line)]">
            {data.expenses.map((x) => (
              <li key={x.id} className="flex items-center gap-3 py-2 text-sm">
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{x.description}</span>
                  <span className="text-xs text-[var(--muted)]">{x.date.split("-").reverse().join("/")}</span>
                </span>
                <span className="font-semibold tabular-nums">{fmt(x.amount)}</span>
                <button onClick={() => removeExpense(x.id)} aria-label={`Apagar ${x.description}`} className="flex h-10 w-10 items-center justify-center text-[var(--muted)]">
                  <Trash2 size={15} />
                </button>
              </li>
            ))}
          </ul>
          {!data.expenses.length && <p className="py-3 text-sm text-[var(--muted)]">Sem despesas registadas, o lucro parece maior do que é.</p>}
        </section>
          </div>
        )}

        {view === "pratos" && (
          <section className={`${CARD} mt-6 p-5`}>
            <h2 className="font-semibold">Dão mais lucro este mês</h2>
            <ul className="mt-3 divide-y divide-[var(--line)]">
              {data.top.map((t) => (
                <li key={t.name} className="flex justify-between gap-3 py-3 text-sm">
                  <span className="min-w-0 truncate">{t.name} <span className="text-[var(--muted)]">{t.count}×</span></span>
                  <span className="shrink-0 font-semibold tabular-nums">{fmt(t.profit)}</span>
                </li>
              ))}
            </ul>
            {!data.top.length && <p className="py-3 text-sm text-[var(--muted)]">Aparecem depois das primeiras vendas pagas.</p>}
          </section>
        )}
      </main>
    </div>
  );
}
