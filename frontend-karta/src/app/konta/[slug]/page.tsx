"use client";

import "@/app/control/_control/control.css";
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { LayoutDashboard, LogOut, Moon, Sun, Trash2 } from "lucide-react";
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

function CardHead({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="flex items-center justify-between gap-3 px-4 pt-4 pb-2 sm:px-5"><h2 className="text-[13px] font-semibold">{title}</h2>{children}</div>;
}

const QUICK = ["Renda", "Salários", "Energia", "Água", "Gás", "Internet"];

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
  const best = Math.max(1, ...(data?.days.map((d) => d.revenue) ?? []));
  const peak = Math.max(1, ...(data?.months.map((m) => Math.abs(m.profit)) ?? []));

  return (
    <div data-gc={theme} className="gc-root gc-control min-h-dvh bg-(--bg) text-(--ink) antialiased">
      <div className="mx-auto max-w-[1120px] space-y-4 p-3 pb-16 sm:p-6">
        <header className="flex h-11 items-center gap-1">
          <Logo height={24} maxWidth={96} />
          <span className="ml-2 mr-auto min-w-0">
            <span className="block text-[14px] font-semibold leading-tight">Konta</span>
            <span className="block truncate text-[11px] text-(--muted)">{data?.name ?? gate.access.name}</span>
          </span>
          <Link href={`/admin/${slug}`} aria-label="Gerência" className={iconButton}><LayoutDashboard size={18} strokeWidth={1.6} /></Link>
          <button type="button" onClick={toggleTheme} aria-label="Mudar o tema" className={iconButton}>{theme === "light" ? <Moon size={18} strokeWidth={1.6} /> : <Sun size={18} strokeWidth={1.6} />}</button>
          <button type="button" onClick={() => signOut().catch((e: Error) => setNotice(e.message))} aria-label="Terminar sessão" className={iconButton}><LogOut size={18} strokeWidth={1.6} /></button>
        </header>

        {error ? (
          <Card><Empty title="Não consegui abrir o Konta">{error}</Empty></Card>
        ) : !data || !now ? (
          <div className="flex h-60 items-center justify-center"><NewtonsCradle color="var(--ink)" /></div>
        ) : (
          <>
            <div className="flex justify-center">
              <Segmented value={tab} options={[["resumo", "Resumo"], ["despesas", "Despesas"], ["pratos", "Pratos"], ["mexidas", "Alterações"]]} onChange={setTab} />
            </div>

            {tab === "resumo" && (
              <div className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
                <div className="space-y-4">
                  <Card className="p-5 sm:p-7">
                    <p className={`flex items-center gap-2 text-[15px] font-semibold ${verdict === "gain" ? "text-emerald-600" : verdict === "loss" ? "text-red-600" : "text-(--muted)"}`}>
                      <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-current" />
                      {verdict === "gain" ? (data.current ? "Estás a ganhar" : "Ganhaste") : verdict === "loss" ? (data.current ? "Estás a perder" : "Perdeste") : verdict === "even" ? "Nem ganho nem perda" : verdict === "empty" ? "Sem registos" : "Ainda não dá para saber"}
                    </p>
                    <p className="mt-3 text-[44px] font-semibold leading-none tracking-[-0.04em] tabular-nums">{verdict === "unknown" ? "—" : kz(Math.abs(now.profit))}</p>
                    <p className="mt-2 text-[13px] text-(--muted)">
                      {now.label}{data.current ? ", até hoje" : ""}
                      {(verdict === "gain" || verdict === "loss") && now.margin !== null && ` · margem de ${now.margin}%`}
                    </p>
                    {verdict === "unknown" && (
                      <button type="button" onClick={() => (missing === "despesas" ? setTab("despesas") : router.push(`/admin/${slug}?v=menu`))} className={`${primary} mt-4`}>
                        {missing === "despesas" ? "Registar despesas" : "Preencher custos"}
                      </button>
                    )}
                    <dl className="mt-6 divide-y divide-(--line) border-t border-(--line) text-[14px]">
                      {([["Entrou", now.revenue], ["Custo dos pratos", -now.cost], ["Despesas", -now.expenses]] as const).map(([label, value]) => (
                        <div key={label} className="flex justify-between py-3">
                          <dt className="text-(--muted)">{label}</dt>
                          <dd className="font-semibold tabular-nums">{value < 0 ? "− " : ""}{kz(Math.abs(value))}</dd>
                        </div>
                      ))}
                    </dl>
                  </Card>

                  <Card className="p-5">
                    <p className="text-[13px] font-semibold">O que está a acontecer</p>
                    {data.reading.happening.map((t) => <p key={t} className="mt-2 text-[14px] leading-relaxed">{t}</p>)}
                    {data.reading.todo.length > 0 && (
                      <>
                        <p className="mt-5 text-[13px] font-semibold">O que fazer</p>
                        <ol className="mt-2 space-y-2">
                          {data.reading.todo.map((t, i) => (
                            <li key={t} className="flex gap-3 rounded-2xl bg-(--soft) p-3.5 text-[13.5px] leading-snug"><b className="tabular-nums">{i + 1}</b>{t}</li>
                          ))}
                        </ol>
                      </>
                    )}
                  </Card>
                </div>

                <div className="space-y-4">
                  <Card>
                    <CardHead title={`Lucro de Janeiro a Dezembro`}>
                      {data.years.length > 1 ? (
                        <Segmented value={String(year)} options={data.years.slice(-3).map((y) => [String(y), String(y)])} onChange={(y) => pickYear(Number(y))} />
                      ) : <span className="text-[12px] text-(--muted)">{year}</span>}
                    </CardHead>
                    <div className="flex gap-1 px-3 pb-4 pt-2 sm:gap-2 sm:px-5">
                      {data.months.map((m) => {
                        const on = m.month === data.month;
                        const size = m.has_data ? Math.max(3, (Math.abs(m.profit) / peak) * 100) : 0;
                        return (
                          <button key={m.month} type="button" disabled={m.month > today().slice(0, 7)} onClick={() => setMonth(m.month)} aria-pressed={on} aria-label={`${m.label}: ${kz(m.profit)}`} className="flex min-w-0 flex-1 flex-col items-center disabled:opacity-40">
                            <span className="flex h-32 w-full items-end justify-center">
                              {m.profit > 0 && <span className={`w-full max-w-7 rounded-t-md ${m.expenses && m.uncosted <= 10 ? "bg-emerald-600" : "bg-(--muted)"} ${on ? "" : "opacity-30"}`} style={{ height: `${size}%` }} />}
                            </span>
                            <span className="h-px w-full bg-(--line)" />
                            <span className="flex h-10 w-full items-start justify-center">
                              {m.profit < 0 && <span className={`w-full max-w-7 rounded-b-md bg-red-600 ${on ? "" : "opacity-30"}`} style={{ height: `${size}%` }} />}
                            </span>
                            <span className={`text-[10.5px] ${on ? "font-semibold" : "text-(--muted)"}`}>{m.label.slice(0, 3)}</span>
                          </button>
                        );
                      })}
                    </div>
                    {data.months.some((m) => m.profit > 0 && (!m.expenses || m.uncosted > 10)) && (
                      <p className="px-5 pb-4 text-[11.5px] text-(--muted)">A cinzento: meses sem despesas ou custos completos.</p>
                    )}
                  </Card>

                  <Card>
                    <CardHead title="Entradas por dia">
                      {data.current && <span className="text-[13px] text-(--muted)">Hoje <b className="font-semibold tabular-nums text-(--ink)">{kz(data.today)}</b></span>}
                    </CardHead>
                    <div className="flex h-36 items-end gap-[2px] px-4 pb-1 pt-2 sm:gap-1 sm:px-5">
                      {data.days.map((d) => (
                        <span key={d.date} title={`${d.date.slice(8)}: ${kz(d.revenue)}`} className="flex h-full min-w-0 flex-1 items-end">
                          <span className="w-full rounded-t-[3px] bg-(--strong)" style={{ height: `${(d.revenue / best) * 100}%` }} />
                        </span>
                      ))}
                    </div>
                    <p className="flex justify-between px-4 pb-4 text-[11px] text-(--muted) sm:px-5"><span>Dia 1</span><span>Dia {data.days.length}</span></p>
                  </Card>
                </div>
              </div>
            )}

            {tab === "despesas" && (
              <div className="mx-auto max-w-[760px] space-y-4">
                <Card className="p-4 sm:p-5">
                  <form onSubmit={add} className="space-y-3 [--fi-surface:var(--card)]">
                    <p className="text-[13px] font-semibold">Coloca os dados. O Konta faz as contas.</p>
                    <div className="flex flex-wrap gap-2">
                      {QUICK.map((q) => (
                        <button key={q} type="button" aria-pressed={form.description === q} onClick={() => setForm({ ...form, description: q })} className={`rounded-full border px-3.5 py-1.5 text-[13px] ${form.description === q ? "border-(--strong) bg-(--strong) text-(--on-strong)" : "border-(--line)"}`}>{q}</button>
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
                </Card>
                {data.can_repeat && (
                  <button type="button" disabled={busy} onClick={() => run(() => api(`${slug}/expenses/repeat?month=${data.month}`, "POST"), "Despesas copiadas.")} className={`${secondary} w-full`}>
                    Repetir as despesas do mês anterior
                  </button>
                )}
                <Card>
                  <CardHead title={`Despesas de ${now.label.toLowerCase()}`}><span className="text-[13px] font-semibold tabular-nums">{kz(now.expenses)}</span></CardHead>
                  {data.expenses.length === 0 ? <Empty title="Sem despesas neste mês">Regista a renda e os salários para o lucro ser real.</Empty> : (
                    <ul className="divide-y divide-(--line)">
                      {data.expenses.map((x) => (
                        <li key={x.id} className="flex items-center gap-3 py-2 pl-4 pr-2">
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[14px] font-medium">{x.description}</span>
                            <span className="block text-[12px] text-(--muted)">{x.date.split("-").reverse().join("/")}</span>
                          </span>
                          <span className="text-[14px] font-semibold tabular-nums">{kz(x.amount)}</span>
                          <button type="button" onClick={() => setRemoving(x)} aria-label={`Apagar ${x.description}`} className={iconButton}><Trash2 size={15} /></button>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
              </div>
            )}

            {tab === "pratos" && <div className="mx-auto max-w-[760px] space-y-4"><Dishes slug={slug} stamp={0} onEdit={() => router.push(`/admin/${slug}?v=menu`)} /></div>}

            {tab === "mexidas" && (
              <Card className="mx-auto max-w-[760px]">
                <CardHead title="Últimos 30 dias" />
                {data.changes.length === 0 ? <Empty title="Nada foi anulado nem mudado">Cancelamentos, devoluções e preços mudados aparecem aqui.</Empty> : (
                  <ul className="divide-y divide-(--line)">
                    {data.changes.map((c) => (
                      <li key={c.id} className="flex items-start justify-between gap-3 px-4 py-3">
                        <span className="min-w-0">
                          <span className="block text-[14px] font-medium">{CHANGES[c.action] ?? c.action}</span>
                          <span className="block break-words text-[12px] text-(--muted)">{c.notes}</span>
                          <span className="block text-[12px] text-(--muted)">{c.who} · {new Date(c.when).toLocaleString("pt-AO", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</span>
                        </span>
                        {c.amount !== null && <span className="shrink-0 text-[14px] font-semibold tabular-nums">{kz(c.amount)}</span>}
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            )}
          </>
        )}
      </div>

      {removing && (
        <Confirm title={`Apagar "${removing.description}"?`} action="Apagar" onCancel={() => setRemoving(null)} onConfirm={() => { const x = removing; setRemoving(null); void run(() => api(`${slug}/expenses/${x.id}`, "DELETE"), "Despesa apagada."); }}>
          {kz(removing.amount)} deixa de contar no lucro. Fica escrito em Alterações.
        </Confirm>
      )}
      <Toast message={notice} onClose={() => setNotice("")} />
    </div>
  );
}
