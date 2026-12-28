"use client";

import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useData } from "../../_control/context";
import { date, daysUntil, kz, num, whatsappLink } from "../../_control/format";
import { Card, CardTitle, Empty, ErrorBar, Loading, PageHead, iconButton, secondary } from "../../_control/kit";
import type { Client } from "../../_control/types";

const within = (c: Client, from: number, to: number) => {
  const days = daysUntil(c.contract_ends_at);
  return (c.contract_status === "active" || c.contract_status === "expiring") && days !== null && days > from && days <= to;
};

const GROUPS: { title: string; match: (c: Client) => boolean; message: (c: Client) => string }[] = [
  { title: "Fora de prazo", match: (c) => c.contract_status === "grace" || c.contract_status === "expired", message: (c) => `Olá! O contrato Growy do ${c.name} terminou a ${date(c.contract_ends_at)}. Vamos renovar?` },
  { title: "Por activar", match: (c) => c.contract_status === "pending", message: (c) => `Olá! Vimos o registo do ${c.name} na Growy. Podemos avançar com a activação?` },
  { title: "Nos próximos 7 dias", match: (c) => within(c, -1, 7), message: (c) => `Olá! O contrato Growy do ${c.name} termina a ${date(c.contract_ends_at)}. Queres renovar já?` },
  { title: "Em 8 a 30 dias", match: (c) => within(c, 7, 30), message: (c) => `Olá! Só para avisar: o contrato Growy do ${c.name} termina a ${date(c.contract_ends_at)}.` },
  { title: "Em 31 a 90 dias", match: (c) => within(c, 30, 90), message: (c) => `Olá! Como está a correr a Growy no ${c.name}?` },
];

export default function RenewalsPage() {
  const { data, error, reload } = useData<Client[]>("clients");
  const groups = GROUPS.map((g) => ({
    ...g,
    list: (data ?? []).filter(g.match).sort((a, b) => (a.contract_ends_at ?? "").localeCompare(b.contract_ends_at ?? "")),
  })).filter((g) => g.list.length);

  return (
    <>
      <PageHead title="Renovações" note="Quem contactar primeiro, de cima para baixo." />
      <ErrorBar message={error} onRetry={reload} />
      {!data ? (
        !error && <Loading />
      ) : groups.length === 0 ? (
        <Card><Empty title="Nada para renovar" /></Card>
      ) : (
        <div className="space-y-4">
          {groups.map((g) => (
            <Card key={g.title} className="overflow-hidden">
              <div className="px-5 pt-4 pb-2">
                <CardTitle title={g.title}>
                  <span className="text-[12px] text-(--muted)">{num(g.list.length)}</span>
                </CardTitle>
              </div>
              <ul className="divide-y divide-(--line)">
                {g.list.map((c) => {
                  const wa = whatsappLink(c.whatsapp, g.message(c));
                  return (
                    <li key={c.slug} className="flex items-center gap-2 py-2 pl-5 pr-3">
                      <Link href={`/control/clientes/${c.slug}`} className="min-w-0 flex-1 py-1 transition-opacity hover:opacity-70">
                        <span className="block truncate text-[13px] font-semibold">{c.name}</span>
                        <span className="block truncate text-[12px] text-(--muted)">
                          {c.contract_ends_at ? `${date(c.contract_ends_at)} · ` : ""}
                          {c.last_payment_amount !== null ? `último: ${kz(c.last_payment_amount)}` : "sem pagamentos"}
                        </span>
                      </Link>
                      {wa ? (
                        <a href={wa} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp de ${c.name}`} title="Abrir WhatsApp com a mensagem pronta" className={iconButton}>
                          <MessageCircle size={16} strokeWidth={1.6} />
                        </a>
                      ) : (
                        <span className="text-[12px] text-(--muted)">Sem WhatsApp</span>
                      )}
                      <Link href={`/control/pagamentos/novo?cliente=${c.slug}`} className={cn(secondary, "!h-9 !px-3 !text-[12px]")}>Registar</Link>
                    </li>
                  );
                })}
              </ul>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
