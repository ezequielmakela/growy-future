"use client";

import { useState, type ReactNode, type Ref } from "react";
import { Plus, Search, ShieldCheck, ShieldOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { METHODS, STATUS, date, kz } from "./format";
import { Badge, Card, Empty, Pills, iconButton, input, secondary } from "./ui";
import type { AuditEvent, Client, ContractAction, PaymentEntry } from "./types";

export const actionFor = (status: string): ContractAction =>
  status === "suspended" ? "reactivate" : ["pending", "expired", "grace"].includes(status) ? "activate" : "suspend";

const LABEL: Record<ContractAction, string> = { activate: "Activar contrato", suspend: "Suspender acesso", reactivate: "Reactivar acesso" };

/* tabela no computador, lista no telemóvel */
function Table({ head, rows }: { head: string[]; rows: { key: string; cells: ReactNode[] }[] }) {
  return (
    <>
      <table className="hidden w-full text-left text-[13px] lg:table">
        <thead className="border-b border-(--line) text-[12px] text-(--muted)">
          <tr>{head.map((h, i) => <th key={h || i} className="px-5 py-3 font-medium">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-(--line)">
          {rows.map((r) => (
            <tr key={r.key} className="hover:bg-(--soft)">{r.cells.map((c, i) => <td key={i} className="px-5 py-3.5 align-middle">{c}</td>)}</tr>
          ))}
        </tbody>
      </table>
      <ul className="divide-y divide-(--line) lg:hidden">
        {rows.map((r) => (
          <li key={r.key} className="p-4 text-[13px]">
            <div className="mb-2">{r.cells[0]}</div>
            {r.cells.slice(1).map((c, i) => (
              <div key={i} className="flex items-center justify-between gap-3 py-1">
                <span className="text-(--muted)">{head[i + 1]}</span>
                <span className="text-right">{c}</span>
              </div>
            ))}
          </li>
        ))}
      </ul>
    </>
  );
}

export function Clients({
  clients, searchRef, onPay, onContract,
}: {
  clients: Client[];
  searchRef: Ref<HTMLInputElement>;
  onPay: (c: Client) => void;
  onContract: (c: Client, a: ContractAction) => void;
}) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const needle = search.trim().toLocaleLowerCase("pt-AO");
  const shown = clients.filter(
    (c) => (status === "all" || c.contract_status === status) && (!needle || [c.name, c.slug, c.owner, c.whatsapp].join(" ").toLocaleLowerCase("pt-AO").includes(needle)),
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <label className="relative block xl:w-80">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-(--muted)" />
          <input ref={searchRef} aria-label="Procurar clientes" placeholder="Restaurante, dono ou WhatsApp" value={search} onChange={(e) => setSearch(e.target.value)} className={cn(input, "!pl-10")} />
        </label>
        <Pills value={status} options={[["all", "Todos"], ...Object.entries(STATUS)]} onChange={setStatus} />
      </div>
      <Card className="overflow-hidden">
        {shown.length === 0 ? (
          <Empty title={clients.length ? "Nenhum resultado" : "Ainda sem clientes"} />
        ) : (
          <Table
            head={["Restaurante", "Dono", "Estado", "Último pagamento", "Válido até", ""]}
            rows={shown.map((c) => {
              const action = actionFor(c.contract_status);
              return {
                key: c.slug,
                cells: [
                  <div key="n"><p className="font-semibold">{c.name}</p><p className="text-[12px] text-(--muted)">{c.slug}</p></div>,
                  <div key="o"><p>{c.owner || "—"}</p><p className="text-[12px] text-(--muted)">{c.whatsapp || "Sem contacto"}</p></div>,
                  <Badge key="s" status={c.contract_status} />,
                  <div key="p"><p className="font-semibold tabular-nums">{c.last_payment_amount != null ? kz(c.last_payment_amount) : "—"}</p><p className="text-[12px] text-(--muted)">{date(c.last_payment_at)}</p></div>,
                  <span key="e" className="text-(--muted)">{date(c.contract_ends_at)}</span>,
                  <div key="a" className="flex justify-end gap-1">
                    <button type="button" onClick={() => onPay(c)} className={cn(secondary, "!h-8 !px-3 !text-[12px]")}><Plus size={14} /> Pagamento</button>
                    <button type="button" onClick={() => onContract(c, action)} title={LABEL[action]} aria-label={`${LABEL[action]}: ${c.name}`} className={cn(iconButton, "!h-8 !w-8")}>
                      {action === "suspend" ? <ShieldOff size={15} /> : <ShieldCheck size={15} />}
                    </button>
                  </div>,
                ],
              };
            })}
          />
        )}
      </Card>
    </div>
  );
}

export function Payments({ payments }: { payments: PaymentEntry[] }) {
  return (
    <Card className="overflow-hidden">
      {payments.length === 0 ? (
        <Empty title="Ainda sem pagamentos">Os pagamentos registados aparecem aqui.</Empty>
      ) : (
        <Table
          head={["Restaurante", "Método", "Data", "Referência", "Montante"]}
          rows={payments.map((p) => ({
            key: String(p.id),
            cells: [
              <p key="n" className="font-semibold">{p.restaurant_name || p.restaurant_slug || "—"}</p>,
              METHODS[p.method] ?? (p.method || "—"),
              <span key="d" className="text-(--muted)">{date(p.received_at, true)}</span>,
              <span key="r" className="break-all text-(--muted)">{p.reference || p.notes || "—"}</span>,
              <span key="a" className="text-[15px] font-semibold tabular-nums">{kz(p.amount)}</span>,
            ],
          }))}
        />
      )}
    </Card>
  );
}

export function ActivityList({ audit, clients }: { audit: AuditEvent[]; clients: Client[] }) {
  const names = new Map(clients.map((c) => [c.slug, c.name]));
  return (
    <Card className="overflow-hidden">
      {audit.length === 0 ? (
        <Empty title="Ainda não existem registos" />
      ) : (
        <Table
          head={["Restaurante", "Operação", "Por", "Data", "Montante"]}
          rows={audit.map((e, i) => ({
            key: `${e.when}-${i}`,
            cells: [
              <p key="n" className="font-semibold">{names.get(e.restaurant_slug) ?? (e.restaurant_slug || "Operação interna")}</p>,
              <span key="o">{e.action}{e.notes && <span className="block text-[12px] text-(--muted)">{e.notes}</span>}</span>,
              e.who,
              <span key="d" className="text-(--muted)">{date(e.when, true)}</span>,
              <span key="a" className="font-semibold tabular-nums">{e.amount != null ? kz(e.amount) : "—"}</span>,
            ],
          }))}
        />
      )}
    </Card>
  );
}
