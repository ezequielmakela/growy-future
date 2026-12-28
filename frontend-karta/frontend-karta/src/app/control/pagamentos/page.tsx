"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { useData } from "../_control/context";
import { METHODS, dateTime, kz, num } from "../_control/format";
import { Card, Empty, ErrorBar, Loading, PageHead, Pager, field, primary } from "../_control/kit";
import type { Page, Payment } from "../_control/types";

const COLUMNS = "lg:grid lg:grid-cols-[minmax(0,1.6fr)_1fr_1fr_1.2fr_1fr] lg:items-center lg:gap-4";

export default function PaymentsPage() {
  const [query, setQuery] = useState("");
  const [q, setQ] = useState("");
  const [method, setMethod] = useState("");
  const [page, setPage] = useState(1);

  /* espera o fim da escrita antes de perguntar ao servidor */
  useEffect(() => {
    const t = setTimeout(() => {
      setQ(query.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [query]);

  const { data, error, loading, reload } = useData<Page<Payment>>(`payments?page=${page}&q=${encodeURIComponent(q)}&method=${method}`);

  return (
    <>
      <PageHead title="Pagamentos" note={data ? `${num(data.count)} pagamentos · ${kz(data.amount)}` : undefined}>
        <Link href="/control/pagamentos/novo" className={primary}><Plus size={15} /> Registar pagamento</Link>
      </PageHead>
      <ErrorBar message={error} onRetry={reload} />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <input type="search" aria-label="Procurar pagamentos" placeholder="Restaurante ou referência" value={query} onChange={(e) => setQuery(e.target.value)} className={`${field} sm:!w-80`} />
        <select aria-label="Método" value={method} onChange={(e) => { setMethod(e.target.value); setPage(1); }} className={`${field} bg-(--shell) sm:!w-48`}>
          <option value="">Todos os métodos</option>
          {Object.entries(METHODS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>

      {!data ? (
        !error && <Loading />
      ) : (
        <div className={loading ? "opacity-60" : ""}>
          <Card className="overflow-hidden">
            {data.items.length === 0 ? (
              <Empty title={q || method ? "Nenhum resultado" : "Ainda sem pagamentos"} />
            ) : (
              <>
                <div className={`hidden border-b border-(--line) px-5 py-3 text-[12px] text-(--muted) ${COLUMNS}`}>
                  <span>Restaurante</span><span>Data</span><span>Método</span><span>Referência</span><span className="text-right">Valor</span>
                </div>
                <ul className="divide-y divide-(--line)">
                  {data.items.map((p) => (
                    <li key={p.id}>
                      <Link href={`/control/clientes/${p.restaurant_slug}`} className={`flex items-center justify-between gap-3 px-4 py-3.5 text-[13px] transition-colors hover:bg-(--soft) lg:px-5 ${COLUMNS}`}>
                        <span className="min-w-0">
                          <span className="block truncate font-semibold">{p.restaurant_name}</span>
                          <span className="block truncate text-[12px] text-(--muted) lg:hidden">{METHODS[p.method] ?? p.method} · {dateTime(p.received_at)}</span>
                        </span>
                        <span className="hidden text-(--muted) lg:block">{dateTime(p.received_at)}</span>
                        <span className="hidden lg:block">{METHODS[p.method] ?? p.method}</span>
                        <span className="hidden truncate text-(--muted) lg:block">{p.reference || p.notes || "—"}</span>
                        <span className="shrink-0 text-right font-semibold tabular-nums">{kz(p.amount)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Card>
          <Pager page={data.page} pages={data.pages} onPage={setPage} />
        </div>
      )}
    </>
  );
}
