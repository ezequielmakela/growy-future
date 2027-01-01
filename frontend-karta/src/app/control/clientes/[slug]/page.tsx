"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowUpRight, MessageCircle, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { call, post } from "../../_control/api";
import { ContractDialog } from "../../_control/ContractDialog";
import { DaySummary } from "../../_control/DaySummary";
import { useControl, useData } from "../../_control/context";
import { ACTIONS, eventNote, METHODS, ago, date, dateTime, daysUntil, kz, num, whatsappLink } from "../../_control/format";
import { Badge, Card, CardTitle, Empty, ErrorBar, Loading, primary, secondary } from "../../_control/kit";
import { FloatingInput } from "@/components/ui/floating-input";
import type { ClientDetail, ContractAction } from "../../_control/types";

const ROLES: Record<string, string> = { owner: "Dono", manager: "Gerente", kitchen: "Cozinha" };

export default function ClientPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data: c, error, reload } = useData<ClientDetail>(`restaurants/${encodeURIComponent(slug)}`);
  const { notify, refresh } = useControl();
  const [action, setAction] = useState<ContractAction | null>(null);
  const [note, setNote] = useState("");
  const [noteError, setNoteError] = useState("");
  const [saving, setSaving] = useState(false);

  if (!c)
    return error ? (
      <>
        <ErrorBar message={error} onRetry={reload} />
        <Link href="/control/clientes" className={secondary}>Voltar aos clientes</Link>
      </>
    ) : (
      <Loading />
    );

  const actions: ContractAction[] = [];
  if (c.contract_status === "suspended" && c.contract_ends_at) actions.push("reactivate");
  if (["pending", "expired", "grace"].includes(c.contract_status)) actions.push("activate");
  if (c.access_status === "active") actions.push("suspend");
  if (c.contract_status === "pending" && !c.contract_ends_at && c.payments.length === 0) actions.unshift("pilot");
  const label: Record<ContractAction, string> = { pilot: "Piloto de 14 dias", activate: "Activar", suspend: "Suspender", reactivate: "Reactivar" };
  const wa = whatsappLink(c.whatsapp, `Olá! É da Growy, sobre o ${c.name}.`);
  const days = daysUntil(c.contract_ends_at);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!note.trim()) return;
    setSaving(true);
    setNoteError("");
    try {
      await call(`restaurants/${encodeURIComponent(c.slug)}/notes`, post({ text: note.trim() }));
      setNote("");
      reload();
    } catch (err) {
      setNoteError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  /* o dia de decidir é o último do piloto: fica na agenda de quem vende */
  const pilot = c.payments.length === 0 && c.contract_ends_at && ["active", "expiring", "grace"].includes(c.contract_status);
  const calendar = () => {
    const day = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Africa/Luanda" }).replaceAll("-", "");
    const end = new Date(c.contract_ends_at!);
    const q = new URLSearchParams({ action: "TEMPLATE", text: `Growy: decisão do piloto, ${c.name}`, dates: `${day(end)}/${day(new Date(end.getTime() + 864e5))}` });
    return `https://calendar.google.com/calendar/render?${q}`;
  };

  const numbers = [
    ["Total pago", kz(c.total_paid)],
    ["Válido até", c.contract_ends_at ? date(c.contract_ends_at) : "—"],
    ["Pedidos em 30 dias", num(c.orders_30d)],
    ["Último pedido", ago(c.last_order_at)],
  ];
  const facts = [
    ["Dono", c.owner || "—"],
    ["WhatsApp", c.whatsapp || "—"],
    ["Cidade", c.city || "—"],
    ["Cliente desde", date(c.created_at)],
    ["Pratos no cardápio", num(c.products)],
    ["Prazo", days === null ? "Sem contrato" : days > 0 ? `Faltam ${days} dias` : "Terminou"],
  ];

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <h2 className="truncate text-[22px] font-semibold tracking-[-0.03em]">{c.name}</h2>
          <Badge status={c.contract_status} />
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={`/karta/${c.slug}`} target="_blank" rel="noopener noreferrer" className={secondary}>Cardápio <ArrowUpRight size={14} /></a>
          {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className={secondary}><MessageCircle size={15} /> WhatsApp</a>}
          {pilot && <a href={calendar()} target="_blank" rel="noopener noreferrer" className={secondary}>Marcar decisão <ArrowUpRight size={14} /></a>}
          {actions.map((a) => <button key={a} type="button" onClick={() => setAction(a)} className={secondary}>{label[a]}</button>)}
          <Link href={`/control/pagamentos/novo?cliente=${c.slug}`} className={primary}><Plus size={15} /> Registar pagamento</Link>
        </div>
      </div>
      <ErrorBar message={error} onRetry={reload} />

      <div className="space-y-4">
        <Card className="grid grid-cols-2 gap-y-5 p-5 lg:grid-cols-4">
          {numbers.map(([k, v]) => (
            <div key={k} className="min-w-0">
              <p className="text-[12px] text-(--muted)">{k}</p>
              <p className="mt-1.5 truncate text-[18px] font-semibold tracking-[-0.02em]">{v}</p>
            </div>
          ))}
        </Card>

        <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
          <div className="space-y-4">
            <Card className="overflow-hidden">
              <div className="px-5 pt-4 pb-2"><CardTitle title="Pagamentos" /></div>
              {c.payments.length === 0 ? (
                <Empty title="Ainda não pagou" />
              ) : (
                <ul className="divide-y divide-(--line)">
                  {c.payments.map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-3 px-5 py-3 text-[13px]">
                      <span className="min-w-0">
                        <span className="block">{METHODS[p.method] ?? p.method}</span>
                        <span className="block truncate text-[12px] text-(--muted)">{[dateTime(p.received_at), p.reference].filter(Boolean).join(" · ")}</span>
                      </span>
                      <span className="shrink-0 font-semibold tabular-nums">{kz(p.amount)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card className="p-5">
              <CardTitle title="Histórico e notas" />
              <form onSubmit={save} className="mt-3 flex gap-2">
                <FloatingInput label="Nova nota" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
                <button disabled={saving || !note.trim()} className={cn(secondary, "!h-11 shrink-0")}>Guardar</button>
              </form>
              <p role="alert" className="mt-2 text-[13px] empty:hidden">{noteError}</p>
              <ul className="mt-4 space-y-4 border-l border-(--line) pl-4">
                {c.history.length === 0 && <li className="text-[13px] text-(--muted)">Sem registos.</li>}
                {c.history.map((e) => (
                  <li key={e.id} className="text-[13px]">
                    <p className="font-medium">{ACTIONS[e.action] ?? e.action}{e.amount !== null && ` · ${kz(e.amount)}`}</p>
                    {e.notes && <p className="break-words text-(--muted)">{eventNote(e.action, e.notes)}</p>}
                    <p className="text-[12px] text-(--muted)">{dateTime(e.when)}{e.who && ` · ${e.who}`}</p>
                  </li>
                ))}
              </ul>
            </Card>
          </div>

          <div className="space-y-4">
            <DaySummary slug={c.slug} />
            <Card className="p-5">
              <CardTitle title="Dados" />
              <dl className="mt-2 divide-y divide-(--line) text-[13px]">
                {facts.map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-3 py-2.5">
                    <dt className="text-(--muted)">{k}</dt>
                    <dd className="min-w-0 truncate text-right">{v}</dd>
                  </div>
                ))}
              </dl>
            </Card>
            <Card className="p-5">
              <CardTitle title="Equipa do restaurante" />
              {c.team.length === 0 ? (
                <p className="mt-2 text-[13px] text-(--muted)">Ninguém associado.</p>
              ) : (
                <ul className="mt-2 divide-y divide-(--line) text-[13px]">
                  {c.team.map((m) => (
                    <li key={m.username} className="py-2.5">
                      <p className="flex justify-between gap-3"><span className="truncate">{m.username}</span><span className="shrink-0 text-(--muted)">{ROLES[m.role] ?? m.role}</span></p>
                      <p className="text-[12px] text-(--muted)">Última entrada: {ago(m.last_login).toLowerCase()}</p>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </div>
      </div>

      {action && (
        <ContractDialog
          slug={c.slug}
          name={c.name}
          action={action}
          onClose={() => setAction(null)}
          onDone={(m) => {
            setAction(null);
            notify(m);
            refresh();
          }}
        />
      )}
    </>
  );
}
