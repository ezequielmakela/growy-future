"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { ChefHat, CheckCircle, Clock, Loader2, RotateCcw } from "lucide-react";
import type { Order } from "@/types";
import { API } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

interface WebkitAudioWindow {
  AudioContext?: typeof AudioContext;
  webkitAudioContext?: typeof AudioContext;
}

export default function KDSPage() {
  const { slug } = useParams<{ slug: string }>();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const prevIds = useRef<Set<number>>(new Set());
  const pendingStatus = useRef<Map<number, string>>(new Map());
  const pendingPayment = useRef<Set<number>>(new Set());

  const playChime = () => {
    try {
      const win = window as unknown as WebkitAudioWindow;
      const Ctx = win.AudioContext || win.webkitAudioContext;
      if (!Ctx) return;

      const ctx = new Ctx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = 660;
      gain.gain.value = 0.08;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
      osc.onended = () => void ctx.close();
    } catch {
      // áudio bloqueado pelo browser
    }
  };

  const fetchOrders = useCallback(async () => {
    if (!slug) return;
    try {
      const res = await fetch(`${API}/api/kds/${slug}/orders`);
      if (!res.ok) return;
      const data: Order[] = await res.json();

      const newIds = new Set(data.map((o) => o.id));
      let hasNew = false;
      for (const id of newIds) {
        if (!prevIds.current.has(id)) {
          hasNew = true;
          break;
        }
      }
      if (hasNew && prevIds.current.size > 0) playChime();
      prevIds.current = newIds;

      const merged = data.map((o) => ({
        ...o,
        status: pendingStatus.current.get(o.id) ?? o.status,
        payment_status: pendingPayment.current.has(o.id)
          ? "paid"
          : o.payment_status,
      }));
      setOrders(merged);
    } catch {
      // falha pontual de rede
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    const run = async () => {
      await Promise.resolve();
      if (active) await fetchOrders();
    };
    void run();
    const t = setInterval(() => {
      void run();
    }, 4000);
    return () => {
      active = false;
      clearInterval(t);
    };
  }, [slug, fetchOrders]);

  const updateStatus = async (id: number, status: string) => {
    pendingStatus.current.set(id, status);
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));
    try {
      await fetch(`${API}/api/kds/orders/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      setTimeout(() => pendingStatus.current.delete(id), 5000);
    } catch {
      pendingStatus.current.delete(id);
      await fetchOrders();
    }
  };

  const markPaid = async (id: number) => {
    pendingPayment.current.add(id);
    setOrders((prev) =>
      prev.map((o) => (o.id === id ? { ...o, payment_status: "paid" } : o))
    );
    try {
      await fetch(`${API}/api/kds/orders/${id}/payment`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payment_status: "paid" }),
      });
      setTimeout(() => pendingPayment.current.delete(id), 5000);
    } catch {
      pendingPayment.current.delete(id);
      await fetchOrders();
    }
  };

  const refund = async (id: number) => {
    if (!confirm("Reembolsar este pedido? Sai do faturamento e do Konta."))
      return;
    setOrders((prev) => prev.filter((o) => o.id !== id));
    await fetch(`${API}/api/kds/orders/${id}/refund`, { method: "PATCH" });
  };

  const columnOf = (o: Order) => {
    if (o.payment_status === "paid") return "paid";
    if (o.status === "delivered") return "delivered";
    if (o.status === "preparing") return "preparing";
    return "received";
  };

  const byColumn = (col: string) => orders.filter((o) => columnOf(o) === col);

  const columns = [
    { key: "received", label: "Recebidos", accent: "#b89a62" },
    { key: "preparing", label: "Em preparo", accent: "#f3f1eb" },
    { key: "delivered", label: "Prontos", accent: "#5a9e77" },
    { key: "paid", label: "Pagos", accent: "#7c9cff" },
  ];

  return (
    <div className="min-h-screen bg-[#101b30] text-[#f3f1eb]">
      <header className="px-6 py-5 border-b border-[#f3f1eb]/10 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#f3f1eb]/5 flex items-center justify-center">
            <ChefHat size={20} className="text-[#b89a62]" strokeWidth={1.5} />
          </div>
          <div>
            <h1 className="font-display text-lg font-semibold tracking-tight">
              Cozinha
            </h1>
            <p className="text-[10px] uppercase tracking-[0.16em] text-[#f3f1eb]/50">
              KDS · 4 estados
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-[#5a9e77] bg-[#5a9e77]/10 border border-[#5a9e77]/20 px-3 py-1.5 rounded-full">
          <span className="w-1.5 h-1.5 rounded-full bg-[#5a9e77] animate-pulse" />
          Em linha
        </div>
      </header>

      {loading ? (
        <div className="flex justify-center mt-32">
          <Loader2 size={28} className="animate-spin text-[#f3f1eb]/40" />
        </div>
      ) : (
        <div className="p-6 grid grid-cols-1 md:grid-cols-4 gap-6 max-w-[1600px] mx-auto">
          {columns.map((col) => {
            const list = byColumn(col.key);

            return (
              <div key={col.key}>
                <div className="flex items-center gap-2 mb-4">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: col.accent }}
                  />
                  <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#f3f1eb]/80">
                    {col.label}
                  </h2>
                  <span className="text-[10px] text-[#f3f1eb]/40 font-medium ml-auto">
                    {list.length}
                  </span>
                </div>

                <div className="space-y-3">
                  {list.length === 0 && (
                    <div className="text-xs text-[#f3f1eb]/30 py-8 text-center border border-dashed border-[#f3f1eb]/10 rounded-2xl">
                      Sem pedidos
                    </div>
                  )}

                  {list.map((o) => {
                    const paid = o.payment_status === "paid";
                    const time = new Date(o.created_at).toLocaleTimeString(
                      "pt-AO",
                      { hour: "2-digit", minute: "2-digit" }
                    );

                    return (
                      <Card
                        key={o.id}
                        className="bg-[#f3f1eb]/5 border-[#f3f1eb]/10 text-[#f3f1eb]"
                      >
                        <CardContent className="p-5">
                          <div className="flex items-start justify-between mb-4">
                            <div>
                              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#f3f1eb]/40 mb-1">
                                {o.order_code}
                              </p>
                              <h3 className="font-display text-2xl font-semibold leading-none">
                                Mesa {o.table_number}
                              </h3>
                            </div>

                            <Badge
                              className={`text-[9px] font-semibold uppercase tracking-[0.12em] px-2 py-1 rounded-full flex items-center gap-1 ${
                                paid
                                  ? "bg-[#5a9e77]/15 text-[#5a9e77] hover:bg-[#5a9e77]/15"
                                  : "bg-[#c76b5e]/15 text-[#c76b5e] hover:bg-[#c76b5e]/15"
                              }`}
                            >
                              {paid ? (
                                <CheckCircle size={10} />
                              ) : (
                                <Clock size={10} />
                              )}
                              {paid ? "Pago" : "Pendente"}
                            </Badge>
                          </div>

                          <div className="space-y-1.5 mb-4">
                            {o.items.map((it) => (
                              <div key={it.id} className="text-sm">
                                <span className="text-[#b89a62] font-semibold mr-2">
                                  {it.quantity}×
                                </span>
                                <span className="text-[#f3f1eb]/85">
                                  {it.product_name}
                                </span>
                                {it.notes && (
                                  <p className="text-[11px] text-[#c76b5e]/90 mt-0.5 pl-6">
                                    — {it.notes}
                                  </p>
                                )}
                              </div>
                            ))}
                          </div>

                          <div className="text-xs text-[#f3f1eb]/50 mb-4 flex items-center justify-between">
                            <span>{time}</span>
                            <span className="font-semibold text-[#f3f1eb]/80">
                              {new Intl.NumberFormat("pt-AO", {
                                style: "currency",
                                currency: "AOA",
                                maximumFractionDigits: 0,
                              }).format(o.total_amount)}
                            </span>
                          </div>

                          <div className="space-y-2">
                            {col.key === "received" && (
                              <Button
                                onClick={() => updateStatus(o.id, "preparing")}
                                className="w-full py-5 bg-[#f3f1eb] text-[#101b30] hover:bg-[#f3f1eb]/90 rounded-xl text-xs font-semibold"
                              >
                                Iniciar preparação
                              </Button>
                            )}

                            {col.key === "preparing" && (
                              <Button
                                onClick={() => updateStatus(o.id, "delivered")}
                                className="w-full py-5 bg-[#b89a62] text-[#101b30] hover:bg-[#b89a62]/90 rounded-xl text-xs font-semibold"
                              >
                                Pronto
                              </Button>
                            )}

                            {col.key === "delivered" && (
                              <Button
                                onClick={() => markPaid(o.id)}
                                className="w-full py-5 bg-[#5a9e77]/15 text-[#5a9e77] border border-[#5a9e77]/30 hover:bg-[#5a9e77]/25 rounded-xl text-xs font-semibold"
                              >
                                Marcar como pago
                              </Button>
                            )}

                            {col.key === "paid" && (
                              <Button
                                onClick={() => refund(o.id)}
                                variant="outline"
                                className="w-full py-5 bg-transparent text-[#c76b5e]/70 border-[#c76b5e]/20 hover:bg-[#c76b5e]/10 rounded-xl text-[11px] font-medium flex items-center justify-center gap-1.5"
                              >
                                <RotateCcw size={12} /> Reembolsar
                              </Button>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
