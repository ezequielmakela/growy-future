"use client";

import { useState, type ReactNode, type Ref } from "react";

import {
  Plus,
  Search,
  ShieldCheck,
  ShieldOff,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { METHODS, STATUS, date, kz } from "./format";

import {
  Badge,
  Card,
  Empty,
  Pills,
  iconButton,
  input,
  secondary,
} from "./ui";

import type {
  AuditEvent,
  Client,
  ContractAction,
  PaymentEntry,
} from "./types";

/* -------------------------------------------------------
   ACÇÃO DE CONTRATO
------------------------------------------------------- */

export const actionFor = (
  status: string,
): ContractAction =>
  status === "suspended"
    ? "reactivate"
    : ["pending", "expired", "grace"].includes(status)
      ? "activate"
      : "suspend";

const LABEL: Record<ContractAction, string> = {
  activate: "Activar contrato",
  suspend: "Suspender acesso",
  reactivate: "Reactivar acesso",
};

/* -------------------------------------------------------
   TABELA RESPONSIVA
------------------------------------------------------- */

function Table({
  head,
  rows,
}: {
  head: string[];
  rows: {
    key: string;
    cells: ReactNode[];
  }[];
}) {
  return (
    <>
      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full text-left text-[13px]">
          <thead className="border-b border-(--line) text-[11px] text-(--muted)">
            <tr>
              {head.map((h, i) => (
                <th
                  key={h || i}
                  className="px-5 py-4 font-medium"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-(--line)">
            {rows.map((r) => (
              <tr
                key={r.key}
                className="transition-colors hover:bg-(--soft)"
              >
                {r.cells.map((c, i) => (
                  <td
                    key={i}
                    className="px-5 py-4 align-middle"
                  >
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="divide-y divide-(--line) lg:hidden">
        {rows.map((r) => (
          <li
            key={r.key}
            className="p-4 text-[13px]"
          >
            <div className="mb-3">
              {r.cells[0]}
            </div>

            {r.cells.slice(1).map((c, i) => (
              <div
                key={i}
                className="flex items-center justify-between gap-3 py-1.5"
              >
                <span className="text-[11px] text-(--muted)">
                  {head[i + 1]}
                </span>

                <span className="text-right">
                  {c}
                </span>
              </div>
            ))}
          </li>
        ))}
      </ul>
    </>
  );
}

/* -------------------------------------------------------
   CLIENTES
------------------------------------------------------- */

export function Clients({
  clients,
  searchRef,
  onPay,
  onContract,
}: {
  clients: Client[];
  searchRef: Ref<HTMLInputElement>;
  onPay: (client: Client) => void;
  onContract: (
    client: Client,
    action: ContractAction,
  ) => void;
}) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");

  const needle = search
    .trim()
    .toLocaleLowerCase("pt-AO");

  const shown = clients.filter(
    (c) =>
      (status === "all" ||
        c.contract_status === status) &&
      (!needle ||
        [
          c.name,
          c.slug,
          c.owner,
          c.whatsapp,
        ]
          .join(" ")
          .toLocaleLowerCase("pt-AO")
          .includes(needle)),
  );

  return (
    <div className="space-y-5">
      {/* FILTROS */}

      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="gc-inputGroup gc-inputGroup--search xl:w-[340px]">
          <div className="gc-inputGroup__control">
            <Search
              size={16}
              strokeWidth={1.7}
              className="pointer-events-none absolute left-4 top-1/2 z-[1] -translate-y-1/2 text-(--muted)"
            />

            <input
              ref={searchRef}
              required
              placeholder=" "
              aria-label="Procurar clientes"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={input}
            />
          </div>

          <label className="gc-inputGroup__label">
            Procurar restaurante ou dono
          </label>
        </div>

        <Pills
          value={status}
          options={[
            ["all", "Todos"],
            ...Object.entries(STATUS),
          ]}
          onChange={setStatus}
        />
      </div>

      {/* LISTA */}

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-(--line) px-5 py-4">
          <div>
            <p className="text-[13px] font-semibold">
              Clientes
            </p>

            <p className="mt-1 text-[11px] text-(--muted)">
              {shown.length} de {clients.length} registos
            </p>
          </div>
        </div>

        {shown.length === 0 ? (
          <Empty
            title={
              clients.length
                ? "Nenhum resultado"
                : "Ainda sem clientes"
            }
          />
        ) : (
          <Table
            head={[
              "Restaurante",
              "Dono",
              "Estado",
              "Último pagamento",
              "Válido até",
              "",
            ]}
            rows={shown.map((c) => {
              const action = actionFor(
                c.contract_status,
              );

              return {
                key: c.slug,

                cells: [
                  <div key="n">
                    <p className="font-semibold">
                      {c.name}
                    </p>

                    <p className="mt-1 text-[11px] text-(--muted)">
                      {c.slug}
                    </p>
                  </div>,

                  <div key="o">
                    <p>{c.owner || "—"}</p>

                    <p className="mt-1 text-[11px] text-(--muted)">
                      {c.whatsapp || "Sem contacto"}
                    </p>
                  </div>,

                  <Badge
                    key="s"
                    status={c.contract_status}
                  />,

                  <div key="p">
                    <p className="font-semibold tabular-nums">
                      {c.last_payment_amount != null
                        ? kz(c.last_payment_amount)
                        : "—"}
                    </p>

                    <p className="mt-1 text-[11px] text-(--muted)">
                      {date(c.last_payment_at)}
                    </p>
                  </div>,

                  <span
                    key="e"
                    className="text-(--muted)"
                  >
                    {date(c.contract_ends_at)}
                  </span>,

                  <div
                    key="a"
                    className="flex justify-end gap-1.5"
                  >
                    <button
                      type="button"
                      onClick={() => onPay(c)}
                      className={cn(
                        secondary,
                        "!h-8 !rounded-lg !px-3 !text-[11px]",
                      )}
                    >
                      <Plus size={13} />
                      Pagamento
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onContract(c, action)
                      }
                      title={LABEL[action]}
                      aria-label={`${LABEL[action]}: ${c.name}`}
                      className={cn(
                        iconButton,
                        "!h-8 !w-8 !rounded-lg",
                        "border border-(--line)",
                      )}
                    >
                      {action === "suspend" ? (
                        <ShieldOff size={15} />
                      ) : (
                        <ShieldCheck size={15} />
                      )}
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

/* -------------------------------------------------------
   PAGAMENTOS
------------------------------------------------------- */

export function Payments({
  payments,
}: {
  payments: PaymentEntry[];
}) {
  return (
    <Card className="overflow-hidden">
      {payments.length === 0 ? (
        <Empty title="Ainda sem pagamentos">
          Os pagamentos registados aparecem aqui.
        </Empty>
      ) : (
        <Table
          head={[
            "Restaurante",
            "Método",
            "Data",
            "Referência",
            "Montante",
          ]}
          rows={payments.map((p) => ({
            key: String(p.id),

            cells: [
              <p
                key="n"
                className="font-semibold"
              >
                {p.restaurant_name ||
                  p.restaurant_slug ||
                  "—"}
              </p>,

              METHODS[p.method] ??
                (p.method || "—"),

              <span
                key="d"
                className="text-(--muted)"
              >
                {date(p.received_at, true)}
              </span>,

              <span
                key="r"
                className="break-all text-(--muted)"
              >
                {p.reference || p.notes || "—"}
              </span>,

              <span
                key="a"
                className="text-[14px] font-semibold tabular-nums"
              >
                {kz(p.amount)}
              </span>,
            ],
          }))}
        />
      )}
    </Card>
  );
}

/* -------------------------------------------------------
   ACTIVIDADE
------------------------------------------------------- */

export function ActivityList({
  audit,
  clients,
}: {
  audit: AuditEvent[];
  clients: Client[];
}) {
  const names = new Map(
    clients.map((c) => [c.slug, c.name]),
  );

  return (
    <Card className="overflow-hidden">
      {audit.length === 0 ? (
        <Empty title="Ainda não existem registos" />
      ) : (
        <Table
          head={[
            "Restaurante",
            "Operação",
            "Por",
            "Data",
            "Montante",
          ]}
          rows={audit.map((e, i) => ({
            key: `${e.when}-${i}`,

            cells: [
              <p
                key="n"
                className="font-semibold"
              >
                {names.get(e.restaurant_slug) ??
                  (e.restaurant_slug ||
                    "Operação interna")}
              </p>,

              <span key="o">
                {e.action}

                {e.notes && (
                  <span className="mt-1 block text-[11px] text-(--muted)">
                    {e.notes}
                  </span>
                )}
              </span>,

              e.who,

              <span
                key="d"
                className="text-(--muted)"
              >
                {date(e.when, true)}
              </span>,

              <span
                key="a"
                className="font-semibold tabular-nums"
              >
                {e.amount != null
                  ? kz(e.amount)
                  : "—"}
              </span>,
            ],
          }))}
        />
      )}
    </Card>
  );
}
