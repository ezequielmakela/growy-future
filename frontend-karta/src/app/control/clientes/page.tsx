"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { useData } from "../_control/context";
import { STATUS, ago, date, kz, num } from "../_control/format";
import { Avatar, Badge, Card, Empty, ErrorBar, Loading, PageHead, Segmented, field } from "../_control/kit";
import type { Client, Status } from "../_control/types";

const COLUMNS = "lg:grid lg:grid-cols-[minmax(0,2fr)_1fr_1fr_1fr_1fr_16px] lg:items-center lg:gap-4";

export default function ClientsPage() {
  const { data, error, reload } = useData<Client[]>("clients");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"all" | Status>("all");
  const needle = search.trim().toLocaleLowerCase("pt-AO");
  const shown = (data ?? []).filter(
    (c) => (status === "all" || c.contract_status === status) && (!needle || [c.name, c.slug, c.owner, c.whatsapp, c.city].join(" ").toLocaleLowerCase("pt-AO").includes(needle)),
  );

  return (
    <>
      <PageHead title="Clientes" note={data ? `${num(data.length)} restaurantes` : undefined} />
      <ErrorBar message={error} onRetry={reload} />
      {!data ? (
        !error && <Loading />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <input type="search" aria-label="Filtrar clientes" placeholder="Restaurante, dono, cidade ou WhatsApp" value={search} onChange={(e) => setSearch(e.target.value)} className={`${field} xl:!w-80`} />
            <Segmented value={status} options={[["all", "Todos"], ...(Object.entries(STATUS) as [Status, string][])]} onChange={setStatus} />
          </div>

          <Card className="overflow-hidden">
            {shown.length === 0 ? (
              <Empty title={data.length ? "Nenhum resultado" : "Ainda sem clientes"} />
            ) : (
              <>
                <div className={`hidden border-b border-(--line) px-5 py-3 text-[12px] text-(--muted) ${COLUMNS}`}>
                  <span>Restaurante</span>
                  <span>Estado</span>
                  <span>Válido até</span>
                  <span>Total pago</span>
                  <span>Último pedido</span>
                </div>
                <ul className="divide-y divide-(--line)">
                  {shown.map((c) => (
                    <li key={c.slug}>
                      <Link href={`/control/clientes/${c.slug}`} className={`flex items-center justify-between gap-3 px-4 py-3.5 text-[13px] transition-colors hover:bg-(--soft) lg:px-5 ${COLUMNS}`}>
                        <span className="flex min-w-0 items-center gap-3">
                          <Avatar name={c.name} />
                          <span className="min-w-0">
                            <span className="block truncate font-semibold">{c.name}</span>
                            <span className="block truncate text-[12px] text-(--muted)">{[c.owner, c.city].filter(Boolean).join(" · ") || c.slug}</span>
                          </span>
                        </span>
                        <span className="shrink-0"><Badge status={c.contract_status} /></span>
                        <span className="hidden text-(--muted) lg:block">{date(c.contract_ends_at)}</span>
                        <span className="hidden font-medium tabular-nums lg:block">{kz(c.total_paid)}</span>
                        <span className="hidden text-(--muted) lg:block">{ago(c.last_order_at)}</span>
                        <ChevronRight size={15} className="hidden text-(--muted) lg:block" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Card>
        </div>
      )}
    </>
  );
}
