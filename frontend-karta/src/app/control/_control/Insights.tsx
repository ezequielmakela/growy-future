"use client";

import { useState } from "react";
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { useData } from "./context";
import { METHODS, STATUS, dateTime, kz, whatsappLink } from "./format";
import { Card, CardTitle, Empty, iconButton } from "./kit";
import type { Client, Page, Payment } from "./types";

const since = (iso: string) => Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);

/* o que precisa de nós em cada restaurante: primeiro o contrato, depois os sinais de que está a deixar de usar */
export function needs(c: Client): { rank: number; why: string[]; message: string } | null {
  const why: [number, string, string][] = [];
  const hello = `Olá! É da Growy, sobre o ${c.name}.`;
  if (c.contract_status === "expired" || c.contract_status === "grace") why.push([0, STATUS[c.contract_status], `${hello} O contrato passou do prazo, vamos renovar?`]);
  if (c.contract_status === "pending") why.push([1, "Por activar", `${hello} Vamos activar o teu acesso?`]);
  if (c.contract_status === "expiring") why.push([2, "A renovar", `${hello} O contrato está quase a terminar, vamos renovar?`]);
  if (c.contract_status === "active" || c.contract_status === "expiring") {
    const quiet = c.last_order_at ? since(c.last_order_at) : null;
    if (quiet === null) why.push([3, "Ainda sem pedidos", `${hello} Precisas de ajuda para começar a receber pedidos?`]);
    else if (quiet >= 3) why.push([3, `Sem pedidos há ${quiet} dias`, `${hello} Reparámos que não entram pedidos há ${quiet} dias. Está tudo bem?`]);
    if (c.owner_login_at && since(c.owner_login_at) >= 14) why.push([4, `Dono não entra há ${since(c.owner_login_at)} dias`, `${hello} Queres que te mostremos os números deste mês?`]);
    if (c.dishes_without_cost > 0) why.push([5, `${c.dishes_without_cost} ${c.dishes_without_cost === 1 ? "prato" : "pratos"} sem custo`, `${hello} Faltam custos em alguns pratos. Vamos preencher juntos?`]);
    if (!c.expenses_this_month && new Date().getDate() >= 10) why.push([6, "Sem despesas este mês", `${hello} Falta registar as despesas deste mês no Konta.`]);
  }
  return why.length ? { rank: why[0][0], why: why.map((w) => w[1]), message: why[0][2] } : null;
}

export function Agenda({ clients }: { clients: Client[] }) {
  const [all, setAll] = useState(false);
  const list = clients
    .flatMap((c) => {
      const n = needs(c);
      return n ? [{ c, ...n }] : [];
    })
    .sort((a, b) => a.rank - b.rank);
  return (
    <Card className="flex flex-col overflow-hidden">
      <div className="px-5 pt-4 pb-1">
        <CardTitle title="Precisam de nós">
          <span className="text-[12px] tabular-nums text-(--muted)">{list.length}</span>
        </CardTitle>
      </div>
      {!list.length ? (
        <Empty title="Está tudo em dia" />
      ) : (
        <ul className="divide-y divide-(--line)">
          {(all ? list : list.slice(0, 6)).map(({ c, why, message }) => {
            const wa = whatsappLink(c.whatsapp, message);
            return (
              <li key={c.slug} className="flex items-center gap-1 pr-2">
                <Link href={`/control/clientes/${c.slug}`} className="min-w-0 flex-1 py-3 pl-5 transition-opacity hover:opacity-70">
                  <span className="block truncate text-[13.5px] font-medium">{c.name}</span>
                  <span className="block text-[12px] text-(--muted)">{why.slice(0, 3).join(" · ")}</span>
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
      {list.length > 6 && <button type="button" onClick={() => setAll(!all)} className="h-10 text-[12px] text-(--muted) hover:text-(--ink)">{all ? "Ver menos" : `Ver os ${list.length}`}</button>}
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
