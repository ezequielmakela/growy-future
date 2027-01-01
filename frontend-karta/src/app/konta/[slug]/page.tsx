"use client";

import "@/app/control/_control/control.css";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowDownToLine, History, LayoutDashboard, LayoutGrid, LogOut, Moon, Receipt, Sun, Trash2, Utensils } from "lucide-react";
import { Dishes } from "@/app/admin/[slug]/_admin/Dishes";
import { Logo } from "@/app/control/_control/Logo";
import { Card, Empty, Segmented, iconButton, primary, secondary } from "@/app/control/_control/kit";
import { Confirm, GateScreen, Toast, useTheme } from "@/components/growy/shell";
import { FloatingInput } from "@/components/ui/floating-input";
import { NewtonsCradle } from "@/components/ui/newtons-cradle";
import { signOut, useAccess, type Role } from "@/lib/access";
import { api, kz } from "@/lib/admin";

/* o dono é quem entra; o servidor é que decide (o gerente recebe 403) */
const ROLES: readonly Role[] = ["owner", "manager"];
const CHANGES: Record<string, string> = {
  order_cancelled: "Pedido cancelado",
  order_refunded: "Pagamento devolvido",
  local_price: "Preço mudado",
  local_removed: "Prato removido",
  local_expense: "Despesa apagada",
};

type Month = { month: string; label: string; has_data: boolean; revenue: number; cost: number; expenses: number; profit: number; margin: number | null; uncosted: number; unpaid: number };
type Expense = { id: number; description: string; amount: number; date: string };
type Data = {
  name: string;
  month: string;
  current: boolean;
  today: number;
  days: { date: string; revenue: number }[];
  years: number[];
  months: Month[];
  reading: { happening: string[]; todo: string[] };
  expenses: Expense[];
  can_repeat: boolean;
  changes: { id: number; action: string; who: string; amount: number | null; notes: string; when: string }[];
};
type Tab = "resumo" | "despesas" | "pratos" | "mexidas";

const QUICK = ["Renda", "Salários", "Energia", "Água", "Gás", "Internet"];

const NAV = [["resumo", "Resumo", LayoutGrid], ["despesas", "Despesas", Receipt], ["pratos", "Pratos", Utensils], ["mexidas", "Alterações", History]] as const;
const short = new Intl.NumberFormat("pt-PT", { notation: "compact", maximumFractionDigits: 1 });
const PANEL = "rounded-2xl border border-(--line) bg-(--card)";
const CHIP = "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-(--line) bg-(--soft) text-(--muted)";

/* linhas de referência atrás das barras, com o valor à esquerda */
function Grid({ top }: { top: number }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {[1, 0.5, 0].map((f) => (
        <div key={f} className="absolute inset-x-0 flex -translate-y-1/2 items-center gap-2" style={{ top: `${(1 - f) * 100}%` }}>
          <span className="w-12 shrink-0 text-right text-[10px] tabular-nums text-(--muted)">{f ? short.format(top * f) : "0"}</span>
          <span className={`h-px flex-1 ${f ? "border-t border-dashed border-(--line)" : "bg-(--line)"}`} />
        </div>
      ))}
    </div>
  );
}

/* topo do gráfico num número redondo, para os valores ao lado se lerem */
const nice = (v: number) => {
  const step = 10 ** Math.floor(Math.log10(v));
  return ([1, 2, 4, 5, 6, 8, 10].find((n) => n * step >= v) ?? 10) * step;
};

const today = () => new Date().toLocaleDateString("en-CA");

export default function KontaPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const gate = useAccess(slug, ROLES);
  const [theme, toggleTheme] = useTheme("growy:admin-theme", "light");
  const [tab, setTab] = useState<Tab>("resumo");
  const [month, setMonth] = useState("");
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ description: "", amount: "", date: today() });
  const [removing, setRemoving] = useState<Expense | null>(null);
  const ready = gate.status === "ok";

  const load = useCallback(
    () => api<Data>(`${slug}/konta${month ? `?month=${month}` : ""}`).then((d) => { setData(d); setError(""); }).catch((e: Error) => setError(e.message)),
    [slug, month],
  );
  useEffect(() => {
    if (ready) void load();
  }, [ready, load]);

  if (gate.status !== "ok") return <GateScreen gate={gate} theme={theme} />;

  const run = async (task: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try {
      await task();
      setNotice(done);
      await load();
      return true;
    } catch (e) {
      setNotice((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const add = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await run(() => api(`${slug}/expenses`, "POST", { description: form.description, amount: Number(form.amount), date: form.date }), "Despesa registada.");
    if (ok) {
      setMonth(form.date.slice(0, 7));
      setForm({ description: "", amount: "", date: today() });
    }
  };

  const now = data?.months.find((m) => m.month === data.month);
  /* uma perda é certa mesmo com dados a meio (mais custos só a aumentam); um ganho só com os dados completos */
  const missing = now && (!now.expenses ? "despesas" : now.uncosted > 10 ? "custos" : "");
  const verdict = !now || (!now.revenue && !now.expenses) ? "empty" : now.profit < 0 ? "loss" : missing ? "unknown" : now.profit > 0 ? "gain" : "even";
  const year = data ? Number(data.month.slice(0, 4)) : 0;
  const pickYear = (y: number) => setMonth(y === new Date().getFullYear() ? today().slice(0, 7) : `${y}-12`);
  const best = nice(Math.max(1, ...(data?.days.map((d) => d.revenue) ?? [])));
  const peak = nice(Math.max(1, ...(data?.months.map((m) => Math.abs(m.profit)) ?? [])));
  const losses = data?.months.some((m) => m.profit < 0);
  const logout = () => void signOut().catch((e: Error) => setNotice(e.message));
  const current = NAV.find(([id]) => id === tab)!;
  const Current = current[2];
  const side = "flex h-10 w-full items-center gap-3 rounded-xl px-3 text-[13px] font-medium text-(--muted) transition-colors hover:bg-(--soft) hover:text-(--ink)";

  return (
    <div data-gc={theme} className="gc-root gc-control min-h-dvh bg-(--bg) text-(--ink) antialiased md:flex md:h-dvh md:overflow-hidden">
      <aside className="my-3 ml-3 hidden w-[224px] shrink-0 flex-col rounded-[24px] border border-(--line) bg-(--shell) p-2.5 md:flex">
        <div className="rounded-2xl border border-(--line) p-3">
          <Logo height={22} maxWidth={96} />
          <p className="mt-3 text-[14px] font-semibold leading-tight">Konta</p>
          <p className="truncate text-[11.5px] text-(--muted)">{data?.name ?? gate.access.name}</p>
        </div>
        <nav className="mt-4 space-y-1">
          {NAV.map(([id, label, Icon]) => (
            <button key={id} type="button" aria-current={tab === id ? "page" : undefined} onClick={() => setTab(id)} className={tab === id ? "flex h-10 w-full items-center gap-3 rounded-xl bg-(--strong) px-3 text-[13px] font-medium text-(--on-strong)" : side}>
              <Icon size={17} strokeWidth={1.6} /> {label}
            </button>
          ))}
        </nav>
        <div className="mt-auto space-y-1 border-t border-(--line) pt-2">
          <Link href={`/admin/${slug}`} className={side}><LayoutDashboard size={17} strokeWidth={1.6} /> Gerência</Link>
          <button type="button" onClick={toggleTheme} className={side}>{theme === "light" ? <Moon size={17} strokeWidth={1.6} /> : <Sun size={17} strokeWidth={1.6} />} Mudar o tema</button>
          <button type="button" onClick={logout} className={side}><LogOut size={17} strokeWidth={1.6} /> Terminar sessão</button>
        </div>
      </aside>

      <div className="min-w-0 flex-1 p-3 md:flex md:flex-col">
        <header className="mb-3 flex h-11 items-center gap-1 md:hidden">
          <Logo height={24} maxWidth={96} />
          <span className="ml-2 mr-auto min-w-0">
            <span className="block text-[14px] font-semibold leading-tight">Konta</span>
            <span className="block truncate text-[11px] text-(--muted)">{data?.name ?? gate.access.name}</span>
          </span>
          <Link href={`/admin/${slug}`} aria-label="Gerência" className={iconButton}><LayoutDashboard size={18} strokeWidth={1.6} /></Link>
          <button type="button" onClick={toggleTheme} aria-label="Mudar o tema" className={iconButton}>{theme === "light" ? <Moon size={18} strokeWidth={1.6} /> : <Sun size={18} strokeWidth={1.6} />}</button>
          <button type="button" onClick={logout} aria-label="Terminar sessão" className={iconButton}><LogOut size={18} strokeWidth={1.6} /></button>
        </header>
        <div className="mb-3 flex justify-center md:hidden">
          <Segmented value={tab} options={NAV.map(([id, label]) => [id, label])} onChange={setTab} />
        </div>

        <div className="md:flex md:min-h-0 md:flex-1 md:flex-col md:overflow-hidden md:rounded-[24px] md:border md:border-(--line) md:bg-(--shell)">
          <div className="hidden h-14 shrink-0 items-center gap-3 border-b border-(--line) px-5 md:flex">
            <Current size={17} strokeWidth={1.6} className="text-(--muted)" />
            <h1 className="text-[14px] font-semibold">{current[1]}</h1>
          </div>
          <main data-lenis-prevent className="gc-scroll pb-12 md:min-h-0 md:flex-1 md:overflow-y-auto md:p-4 lg:p-5">
            {error ? (
              <Card><Empty title="Não consegui abrir o Konta">{error}</Empty></Card>
            ) : !data || !now ? (
              <div className="flex h-60 items-center justify-center"><NewtonsCradle color="var(--ink)" /></div>
            ) : (
              <div className="mx-auto max-w-[1180px] space-y-4">
                {tab === "resumo" && (
                  <>
                    <section className={`${PANEL} grid overflow-hidden xl:grid-cols-[1.7fr_1fr_1fr_1fr]`}>
                      <div className={`p-5 sm:p-6 ${verdict === "gain" ? "bg-emerald-600/[0.06]" : verdict === "loss" ? "bg-red-600/[0.06]" : ""}`}>
                        <p className={`flex items-center gap-2 text-[14px] font-semibold ${verdict === "gain" ? "text-emerald-600" : verdict === "loss" ? "text-red-600" : "text-(--muted)"}`}>
                          <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-current" />
                          {verdict === "gain" ? (data.current ? "Estás a ganhar" : "Ganhaste") : verdict === "loss" ? (data.current ? "Estás a perder" : "Perdeste") : verdict === "even" ? "Nem ganho nem perda" : verdict === "empty" ? "Sem registos" : "Ainda não dá para saber"}
                        </p>
                        <p className="mt-3 whitespace-nowrap text-[40px] font-semibold leading-none tracking-[-0.045em] tabular-nums">{verdict === "unknown" ? "—" : kz(Math.abs(now.profit))}</p>
                        <p className="mt-2.5 text-[12.5px] text-(--muted)">
                          {now.label}{data.current ? ", até hoje" : ""}
                          {(verdict === "gain" || verdict === "loss") && now.margin !== null && ` · margem de ${now.margin}%`}
                        </p>
                        {verdict === "unknown" && (
                          <button type="button" onClick={() => (missing === "despesas" ? setTab("despesas") : router.push(`/admin/${slug}?v=menu`))} className={`${primary} mt-4`}>
                            {missing === "despesas" ? "Registar despesas" : "Preencher custos"}
                          </button>
                        )}
                      </div>
                      <dl className="grid divide-y divide-(--line) border-t border-(--line) sm:grid-cols-3 sm:divide-x sm:divide-y-0 xl:col-span-3 xl:border-l xl:border-t-0">
                        {([["Entrou", now.revenue, ArrowDownToLine], ["Custo dos pratos", -now.cost, Utensils], ["Despesas", -now.expenses, Receipt]] as const).map(([label, value, Icon]) => (
                          <div key={label} className="flex items-center justify-between gap-3 px-5 py-4 sm:flex-col sm:items-start sm:justify-center sm:py-5">
                            <dt className="flex items-center gap-3 text-[12.5px] text-(--muted) sm:flex-col sm:items-start"><span className={CHIP}><Icon size={16} strokeWidth={1.6} /></span>{label}</dt>
                            <dd className="whitespace-nowrap text-[19px] font-semibold tracking-[-0.02em] tabular-nums">{value < 0 ? "− " : ""}{kz(Math.abs(value))}</dd>
                          </div>
                        ))}
                      </dl>
                    </section>

                    <div className="grid gap-4 lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)]">
                      <div className="min-w-0 space-y-4">
                        <section className={PANEL}>
                          <div className="flex items-center justify-between gap-3 border-b border-(--line) px-5 py-3.5">
                            <h2 className="text-[13px] font-semibold">Lucro de Janeiro a Dezembro</h2>
                            {data.years.length > 1 ? (
                              <Segmented value={String(year)} options={data.years.slice(-3).map((y) => [String(y), String(y)])} onChange={(y) => pickYear(Number(y))} />
                            ) : <span className="text-[12px] text-(--muted)">{year}</span>}
                          </div>
                          <div className="px-3 pb-3 pt-5 sm:px-5">
                            <div className="relative h-44">
                              <Grid top={peak} />
                              <div className="absolute inset-y-0 left-14 right-0 flex gap-1 sm:gap-2">
                                {data.months.map((m) => {
                                  const on = m.month === data.month;
                                  const size = m.has_data && m.profit > 0 ? Math.max(2, (m.profit / peak) * 100) : 0;
                                  return (
                                    <button key={m.month} type="button" disabled={m.month > today().slice(0, 7)} onClick={() => setMonth(m.month)} aria-pressed={on} aria-label={`${m.label}: ${kz(m.profit)}`} title={`${m.label}: ${kz(m.profit)}`} className={`flex min-w-0 flex-1 items-end justify-center rounded-t-lg transition-colors hover:bg-(--soft) ${on ? "bg-(--soft)" : ""}`}>
                                      <span className={`w-full max-w-6 rounded-t-[5px] ${m.expenses && m.uncosted <= 10 ? "bg-emerald-600" : "bg-(--muted)"} ${on ? "" : "opacity-40"}`} style={{ height: `${size}%` }} />
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                            {losses && (
                              <div className="flex h-12 gap-1 pl-14 sm:gap-2">
                                {data.months.map((m) => (
                                  <button key={m.month} type="button" tabIndex={-1} aria-hidden onClick={() => setMonth(m.month)} className="flex min-w-0 flex-1 items-start justify-center">
                                    {m.profit < 0 && <span className={`w-full max-w-6 rounded-b-[5px] bg-red-600 ${m.month === data.month ? "" : "opacity-40"}`} style={{ height: `${Math.max(4, (Math.abs(m.profit) / peak) * 100)}%` }} />}
                                  </button>
                                ))}
                              </div>
                            )}
                            <div className="mt-2 flex gap-1 pl-14 sm:gap-2">
                              {data.months.map((m) => <span key={m.month} className={`min-w-0 flex-1 text-center text-[10.5px] ${m.month === data.month ? "font-semibold" : "text-(--muted)"}`}>{m.label.slice(0, 3)}</span>)}
                            </div>
                            {data.months.some((m) => m.profit > 0 && (!m.expenses || m.uncosted > 10)) && (
                              <p className="mt-3 text-[11.5px] text-(--muted)">A cinzento: meses sem despesas ou custos completos.</p>
                            )}
                          </div>
                        </section>

                        <section className={PANEL}>
                          <div className="flex items-center justify-between gap-3 border-b border-(--line) px-5 py-3.5">
                            <h2 className="text-[13px] font-semibold">Entradas por dia</h2>
                            {data.current && <span className="text-[12.5px] text-(--muted)">Hoje <b className="font-semibold tabular-nums text-(--ink)">{kz(data.today)}</b></span>}
                          </div>
                          <div className="px-3 pb-3 pt-5 sm:px-5">
                            <div className="relative h-36">
                              <Grid top={best} />
                              <div className="absolute inset-y-0 left-14 right-0 flex items-end gap-[2px] sm:gap-1">
                                {data.days.map((d) => (
                                  <span key={d.date} title={`${d.date.slice(8)}: ${kz(d.revenue)}`} className="group flex h-full min-w-0 flex-1 items-end rounded-t hover:bg-(--soft)">
                                    <span className="w-full rounded-t-[3px] bg-(--strong) opacity-85 group-hover:opacity-100" style={{ height: `${(d.revenue / best) * 100}%` }} />
                                  </span>
                                ))}
                              </div>
                            </div>
                            <p className="mt-2 flex justify-between pl-14 text-[10.5px] text-(--muted)"><span>Dia 1</span><span>Dia {data.days.length}</span></p>
                          </div>
                        </section>
                      </div>

                      <section className={`${PANEL} h-fit`}>
                        <h2 className="border-b border-(--line) px-5 py-3.5 text-[13px] font-semibold">O que está a acontecer</h2>
                        <div className="divide-y divide-dashed divide-(--line)">
                          {data.reading.happening.map((t) => <p key={t} className="px-5 py-3.5 text-[13.5px] leading-relaxed">{t}</p>)}
                        </div>
                        {data.reading.todo.length > 0 && (
                          <>
                            <h2 className="border-y border-(--line) bg-(--soft) px-5 py-2.5 text-[12px] font-semibold">O que fazer</h2>
                            <ol className="divide-y divide-dashed divide-(--line)">
                              {data.reading.todo.map((t, i) => (
                                <li key={t} className="flex gap-3 px-5 py-3.5 text-[13.5px] leading-snug">
                                  <b className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-(--strong) text-[11px] tabular-nums text-(--on-strong)">{i + 1}</b>{t}
                                </li>
                              ))}
                            </ol>
                          </>
                        )}
                      </section>
                    </div>
                  </>
                )}

                {tab === "despesas" && (
                  <div className="grid items-start gap-4 lg:grid-cols-[380px_minmax(0,1fr)]">
                    <div className="space-y-3">
                      <section className={`${PANEL} p-4 sm:p-5`}>
                        <form onSubmit={add} className="space-y-3 [--fi-surface:var(--card)]">
                          <p className="text-[13px] font-semibold">Coloca os dados. O Konta faz as contas.</p>
                          <div className="flex flex-wrap gap-2">
                            {QUICK.map((q) => (
                              <button key={q} type="button" aria-pressed={form.description === q} onClick={() => setForm({ ...form, description: q })} className={`rounded-lg border px-3 py-1.5 text-[12.5px] ${form.description === q ? "border-(--strong) bg-(--strong) text-(--on-strong)" : "border-(--line)"}`}>{q}</button>
                            ))}
                          </div>
                          <FloatingInput label="O que foi (renda, salários, gás...)" required maxLength={255} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                          <div className="grid grid-cols-2 gap-3">
                            <FloatingInput label="Valor (Kz)" required type="number" min={1} inputMode="numeric" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
                            <FloatingInput label="Data" required type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
                          </div>
                          <button disabled={busy} className={`${primary} w-full`}>Registar despesa</button>
                          <p className="text-[12px] leading-snug text-(--muted)">Não registes compras de ingredientes: já contam no custo dos pratos.</p>
                        </form>
                      </section>
                      {data.can_repeat && (
                        <button type="button" disabled={busy} onClick={() => run(() => api(`${slug}/expenses/repeat?month=${data.month}`, "POST"), "Despesas copiadas.")} className={`${secondary} w-full`}>
                          Repetir as despesas do mês anterior
                        </button>
                      )}
                    </div>
                    <section className={PANEL}>
                      <div className="flex items-center justify-between gap-3 border-b border-(--line) px-5 py-3.5">
                        <h2 className="text-[13px] font-semibold">{`Despesas de ${now.label.toLowerCase()}`}</h2>
                        <span className="text-[13px] font-semibold tabular-nums">{kz(now.expenses)}</span>
                      </div>
                      {data.expenses.length === 0 ? <Empty title="Sem despesas neste mês">Regista a renda e os salários para o lucro ser real.</Empty> : (
                        <ul className="divide-y divide-dashed divide-(--line)">
                          {data.expenses.map((x) => (
                            <li key={x.id} className="flex items-center gap-3 py-3 pl-5 pr-3 hover:bg-(--soft)">
                              <span className={CHIP}><Receipt size={16} strokeWidth={1.6} /></span>
                              <span className="min-w-0 flex-1 sm:flex sm:items-center sm:justify-between sm:gap-3">
                                <span className="block truncate text-[13.5px] font-medium">{x.description}</span>
                                <span className="block text-[12px] tabular-nums text-(--muted)">{x.date.split("-").reverse().join("/")}</span>
                              </span>
                              <span className="whitespace-nowrap text-right text-[13.5px] font-semibold tabular-nums sm:w-32">{kz(x.amount)}</span>
                              <button type="button" onClick={() => setRemoving(x)} aria-label={`Apagar ${x.description}`} className={iconButton}><Trash2 size={15} /></button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </section>
                  </div>
                )}

                {tab === "pratos" && <div className="mx-auto max-w-[860px] space-y-4"><Dishes slug={slug} stamp={0} onEdit={() => router.push(`/admin/${slug}?v=menu`)} /></div>}

                {tab === "mexidas" && (
                  <section className={PANEL}>
                    <h2 className="border-b border-(--line) px-5 py-3.5 text-[13px] font-semibold">Últimos 30 dias</h2>
                    {data.changes.length === 0 ? <Empty title="Nada foi anulado nem mudado">Cancelamentos, devoluções e preços mudados aparecem aqui.</Empty> : (
                      <ul className="divide-y divide-dashed divide-(--line)">
                        {data.changes.map((c) => (
                          <li key={c.id} className="flex items-start gap-3 px-5 py-3.5 hover:bg-(--soft)">
                            <span className={`${CHIP} ${c.action.startsWith("order_") ? "!text-red-600" : ""}`}><History size={16} strokeWidth={1.6} /></span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-[13.5px] font-medium">{CHANGES[c.action] ?? c.action}</span>
                              <span className="block break-words text-[12px] text-(--muted)">{c.notes}</span>
                              <span className="block text-[12px] text-(--muted)">{c.who} · {new Date(c.when).toLocaleString("pt-AO", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</span>
                            </span>
                            {c.amount !== null && <span className="shrink-0 text-[13.5px] font-semibold tabular-nums">{kz(c.amount)}</span>}
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                )}
              </div>
            )}
          </main>
        </div>
      </div>

      {removing && (
        <Confirm title={`Apagar "${removing.description}"?`} action="Apagar" onCancel={() => setRemoving(null)} onConfirm={() => { const x = removing; setRemoving(null); void run(() => api(`expenses/${x.id}`, "DELETE"), "Despesa apagada."); }}>
          {kz(removing.amount)} deixa de contar no lucro. Fica escrito em Alterações.
        </Confirm>
      )}
      <Toast message={notice} onClose={() => setNotice("")} />
    </div>
  );
}
