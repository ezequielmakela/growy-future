"use client";

import { useCallback, useEffect, useState } from "react";
import { Card, CardTitle, Empty } from "@/app/control/_control/kit";
import { Confirm } from "@/components/growy/shell";
import { API } from "@/lib/api";
import { kz } from "@/lib/admin";
import { authFetch } from "@/lib/session";
import type { Order } from "@/types";

const STAGE: Record<string, string> = { received: "Novo", preparing: "Em preparo", delivered: "Pronto" };
const time = (iso: string) => new Date(iso).toLocaleTimeString("pt-AO", { hour: "2-digit", minute: "2-digit" });
const link = "text-[12px] font-medium text-(--muted) hover:text-(--ink) disabled:opacity-40";

/* o que se paga na cozinha ou na mesa aparece aqui; quem gere também confirma, anula e devolve */
export function Orders({ slug, stamp, onChange }: { slug: string; stamp: number; onChange: () => void }) {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [all, setAll] = useState(false);
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState("");
  const [asking, setAsking] = useState<{ order: Order; kind: "cancel" | "refund" } | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await authFetch(`${API}/api/kds/${slug}/orders`, { cache: "no-store" });
      if (!res.ok) throw new Error();
      setOrders(await res.json());
    } catch {
      /* mantém a última leitura */
    }
  }, [slug]);

  useEffect(() => {
    void load();
    const t = setInterval(() => document.visibilityState === "visible" && void load(), 8000);
    return () => clearInterval(t);
  }, [load, stamp]);

  const patch = async (order: Order, path: string, body?: object) => {
    setBusy(order.id);
    setError("");
    try {
      const res = await authFetch(`${API}/api/kds/orders/${order.id}/${path}`, {
        method: "PATCH",
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(typeof data?.detail === "string" ? data.detail : "Não foi possível actualizar o pedido.");
      }
    } catch {
      setError("Sem ligação. O pedido não mudou.");
    }
    await load();
    onChange();
    setBusy(0);
  };

  if (!orders) return null;
  const newest = [...orders].reverse();
  const shown = all ? newest : newest.slice(0, 6);

  return (
    <Card className="p-5">
      <CardTitle title="Pedidos de hoje" />
      {error && <p role="alert" className="mt-2 text-[12px] text-[#a33a2b]">{error}</p>}
      {orders.length === 0 ? (
        <Empty title="Ainda sem pedidos" />
      ) : (
        <ul className="mt-2 divide-y divide-(--line)">
          {shown.map((o) => {
            const paid = o.payment_status === "paid";
            return (
              <li key={o.id} className="flex items-center gap-3 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-medium">Mesa {o.table_number} · {o.items.map((i) => `${i.quantity}× ${i.product_name}`).join(", ")}</span>
                  <span className="block text-[12px] text-(--muted)">{time(o.created_at)} · {paid ? "Pago" : `${STAGE[o.status] ?? "Novo"}, por pagar`}</span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block text-[14px] font-semibold tabular-nums">{kz(o.total_amount)}</span>
                  {paid ? (
                    <button type="button" disabled={busy === o.id} onClick={() => setAsking({ order: o, kind: "refund" })} className={link}>Devolver</button>
                  ) : (
                    <span className="flex justify-end gap-3">
                      {o.status !== "delivered" && <button type="button" disabled={busy === o.id} onClick={() => setAsking({ order: o, kind: "cancel" })} className={link}>Anular</button>}
                      {/* pagar fecha o pedido: só depois de pronto, para não sair da fila da cozinha */}
                      {o.status === "delivered" && <button type="button" disabled={busy === o.id} onClick={() => patch(o, "payment", { payment_status: "paid" })} className={`${link} !text-(--ink) underline underline-offset-4`}>Marcar pago</button>}
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {orders.length > 6 && <button type="button" onClick={() => setAll(!all)} className={`${link} mt-2`}>{all ? "Ver menos" : `Ver os ${orders.length}`}</button>}
      {asking && (
        <Confirm
          title={asking.kind === "refund" ? `Devolver o pagamento da mesa ${asking.order.table_number}?` : `Anular o pedido da mesa ${asking.order.table_number}?`}
          action={asking.kind === "refund" ? "Devolver" : "Anular"}
          onCancel={() => setAsking(null)}
          onConfirm={() => {
            const { order, kind } = asking;
            setAsking(null);
            void (kind === "refund" ? patch(order, "refund") : patch(order, "status", { status: "cancelled" }));
          }}
        >
          {kz(asking.order.total_amount)} não conta no faturamento.
        </Confirm>
      )}
    </Card>
  );
}
