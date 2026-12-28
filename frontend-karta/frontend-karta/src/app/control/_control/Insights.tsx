"use client";

import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useData } from "./context";
import { METHODS, STATUS, date, dateTime, kz, month, num, parse, whatsappLink } from "./format";
import { Card, CardTitle, Empty, iconButton } from "./kit";
import type { Client, Page, Payment, Status } from "./types";

/* do mais saudável (mais claro) ao parado (mais apagado) */
const RING: [Status, number][] = [["active", 1], ["expiring", 0.72], ["grace", 0.55], ["pending", 0.4], ["expired", 0.24], ["suspended", 0.14]];

export function Portfolio({ clients }: { clients: Client[] }) {
  const total = clients.length;
  const parts = RING.map(([status, opacity]) => ({ status, opacity, count: clients.filter((c) => c.contract_status === status).length })).filter((p) => p.count);
  let start = 0;

  return (
    <Card className="p-5">
      <CardTitle title="Carteira de clientes" />
      {!total ? (
        <Empty title="Ainda sem clientes" />
      ) : (
        <div className="mt-4 flex items-center gap-6">
          <div className="relative h-32 w-32 shrink-0">
            <svg viewBox="0 0 120 120" aria-hidden className="h-full w-full -rotate-90 text-(--ink)">
              <circle cx="60" cy="60" r="50" fill="none" stroke="var(--soft)" strokeWidth="10" />
              {parts.map((p) => {
                const size = (p.count / total) * 100;
                const offset = start;
                start += size;
                return <circle key={p.status} className={cn(p.status === "active" && "gc-ring")} cx="60" cy="60" r="50" fill="none" stroke="currentColor" strokeOpacity={p.opacity} strokeWidth="10" pathLength={100} strokeDasharray={`${Math.max(0, size - (parts.length > 1 ? 1.2 : 0))} 100`} strokeDashoffset={-offset} />;
              })}
            </svg>
            <p className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[26px] font-semibold leading-none tracking-[-0.03em]">{num(total)}</span>
              <span className="mt-1 text-[11px] text-(--muted)">{total === 1 ? "cliente" : "clientes"}</span>
            </p>
          </div>
          <ul className="min-w-0 flex-1 space-y-2">
            {parts.map((p) => (
              <li key={p.status} className="flex items-center gap-2 text-[12px]">
                <span className="h-2 w-2 shrink-0 rounded-full bg-(--ink)" style={{ opacity: p.opacity }} />
                <span className="truncate text-(--muted)">{STATUS[p.status]}</span>
                <span className="ml-auto font-semibold tabular-nums">{num(p.count)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}

export function TopClients({ clients, hidden }: { clients: Client[]; hidden: boolean }) {
  const list = clients.filter((c) => c.total_paid > 0).sort((a, b) => b.total_paid - a.total_paid).slice(0, 5);
  const max = list[0]?.total_paid ?? 1;

  return (
    <Card className="p-5">
      <CardTitle title="Quem mais pagou" />
      {!list.length ? (
        <Empty title="Ainda sem pagamentos" />
      ) : (
        <ul className="mt-3 space-y-3.5">
          {list.map((c) => (
            <li key={c.slug}>
              <Link href={`/control/clientes/${c.slug}`} className="block transition-opacity hover:opacity-70">
                <span className="flex justify-between gap-3 text-[13px]">
                  <span className="truncate font-medium">{c.name}</span>
                  <span className="shrink-0 tabular-nums text-(--muted)">{hidden ? "••••" : kz(c.total_paid)}</span>
                </span>
                <span aria-hidden className="mt-1.5 block h-1.5 rounded-full bg-(--soft)">
                  <span className="gc-meter block h-full rounded-full bg-(--ink)" style={{ width: `${Math.max(3, (c.total_paid / max) * 100)}%` }} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/* quem contactar, pela ordem em que está a precisar */
export function Agenda({ clients }: { clients: Client[] }) {
  return (
    <Card className="flex flex-col overflow-hidden">
      <div className="px-5 pt-4 pb-1">
        <CardTitle title="Agenda">
          <Link href="/control/clientes/renovacoes" className="text-[12px] text-(--muted) underline-offset-4 hover:text-(--ink) hover:underline">Ver tudo</Link>
        </CardTitle>
      </div>
      {!clients.length ? (
        <Empty title="Está tudo em dia" />
      ) : (
        <ul className="divide-y divide-(--line)">
          {clients.slice(0, 6).map((c) => {
            const wa = whatsappLink(c.whatsapp, `Olá! É da Growy, sobre o contrato do ${c.name}.`);
            const when = c.contract_ends_at;
            return (
              <li key={c.slug} className="flex items-center gap-1 pr-2">
                <Link href={`/control/clientes/${c.slug}`} className="flex min-w-0 flex-1 items-center gap-3 py-2.5 pl-5 transition-opacity hover:opacity-70">
                  <span title={when ? date(when) : "Sem contrato"} className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl bg-(--soft)">
                    <span className="text-[14px] font-semibold leading-none tabular-nums">{when ? parse(when).getDate() : "–"}</span>
                    {when && <span className="mt-0.5 text-[10px] text-(--muted)">{month(when).replace(".", "")}</span>}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] font-medium">{c.name}</span>
                    <span className="block truncate text-[12px] text-(--muted)">{STATUS[c.contract_status]}</span>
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
  );
}

export function Entries({ hidden }: { hidden: boolean }) {
  const { data } = useData<Page<Payment>>("payments?page=1");
  const list = data?.items.slice(0, 5) ?? [];
  return (
    <Card className="p-5 lg:col-span-2 2xl:col-span-1">
      <CardTitle title="Últimas entradas">
        <Link href="/control/pagamentos" className="text-[12px] text-(--muted) underline-offset-4 hover:text-(--ink) hover:underline">Ver tudo</Link>
      </CardTitle>
      {!list.length ? (
        <Empty title="Ainda sem pagamentos" />
      ) : (
        <ul className="mt-1 divide-y divide-(--line)">
          {list.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-medium">{p.restaurant_name}</span>
                <span className="block text-[12px] text-(--muted)">{METHODS[p.method] ?? p.method} · {dateTime(p.received_at)}</span>
              </span>
              <span className="shrink-0 text-[13px] font-semibold tabular-nums">{hidden ? "••••" : `+${kz(p.amount)}`}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
