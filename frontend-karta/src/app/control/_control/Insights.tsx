"use client";

import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { useData } from "./context";
import { METHODS, STATUS, date, dateTime, kz, month, parse, whatsappLink } from "./format";
import { Card, CardTitle, Empty, iconButton } from "./kit";
import type { Client, Page, Payment } from "./types";

/* quem contactar, pela ordem em que está a precisar */
export function Agenda({ clients }: { clients: Client[] }) {
  return (
    <Card className="flex flex-col overflow-hidden">
      <div className="px-5 pt-4 pb-1">
        <CardTitle title="Para fazer">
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
    <Card className="p-5">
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
