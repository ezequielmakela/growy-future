"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { ChefHat, CheckCircle, Clock, Loader2, RotateCcw } from "lucide-react";
import type { Order } from "@/types";
import { authFetch } from "@/lib/session";
import { API } from "@/lib/api";
import { AnimatePresence, motion } from "framer-motion";

interface WebkitAudioWindow {
  AudioContext?: typeof AudioContext;
  webkitAudioContext?: typeof AudioContext;
}

export default function KDSPage() {
  const { slug } = useParams<{ slug: string }>();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [mobileCol, setMobileCol] = useState("received"); // coluna visível no telemóvel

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
      const res = await authFetch(`${API}/api/kds/${slug}/orders`);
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
      await authFetch(`${API}/api/kds/orders/${id}/status`, {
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
      await authFetch(`${API}/api/kds/orders/${id}/payment`, {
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
    const res = await authFetch(`${API}/api/kds/orders/${id}/refund`, { method: "PATCH" });
    if (!res.ok) {
      alert("Não foi possível reembolsar. Só o dono ou gerente podem.");
      await fetchOrders();
    }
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

  const money = (v: number) =>
    new Intl.NumberFormat("pt-AO", {
      style: "currency",
      currency: "AOA",
      maximumFractionDigits: 0,
    }).format(v);

  const action = (o: Order, col: string) => {
    const base = "h-12 w-full rounded-full text-sm font-semibold transition active:scale-[0.97]";
    if (col === "received")
      return (
        <button onClick={() => updateStatus(o.id, "preparing")} className={`${base} bg-[#f3f1eb] text-[#101b30]`}>
          Iniciar preparação
        </button>
      );
    if (col === "preparing")
      return (
        <button onClick={() => updateStatus(o.id, "delivered")} className={`${base} bg-[#b89a62] text-[#101b30]`}>
          Pronto
        </button>
      );
    if (col === "delivered")
      return (
        <button onClick={() => markPaid(o.id)} className={`${base} bg-[#5a9e77] text-[#06130c]`}>
          Marcar como pago
        </button>
      );
    return (
      <button onClick={() => refund(o.id)} className="flex h-10 w-full items-center justify-center gap-2 text-xs text-white/40 transition hover:text-[#e08b7e]">
        <RotateCcw size={13} /> Reembolsar
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-[#070c16] bg-[radial-gradient(80%_35%_at_50%_0%,rgba(29,74,138,0.28),transparent)] text-[#f3f1eb]">
      <header className="flex items-center justify-between px-5 py-5 md:px-8">
        <div className="flex items-center gap-3">
          <ChefHat size={24} className="text-[#b89a62]" strokeWidth={1.5} />
          <h1 className="font-display text-2xl font-semibold tracking-[-0.02em]">Cozinha</h1>
        </div>
        <div className="flex items-center gap-2 text-sm text-white/50">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#5a9e77] shadow-[0_0_10px_#5a9e77]" />
          Em linha
        </div>
      </header>

      {/* telemóvel: uma coluna de cada vez */}
      <div className="sticky top-0 z-10 bg-[#070c16]/90 px-3 py-2 backdrop-blur-xl md:hidden">
        <div className="grid grid-cols-4 gap-1 rounded-full bg-white/[0.05] p-1">
          {columns.map((col) => (
            <button
              key={col.key}
              onClick={() => setMobileCol(col.key)}
              aria-pressed={mobileCol === col.key}
              className={`rounded-full py-2 text-[11px] font-semibold transition-colors ${
                mobileCol === col.key ? "bg-[#f3f1eb] text-[#101b30]" : "text-white/50"
              }`}
            >
              {col.label.replace("Em preparo", "Preparo")} {byColumn(col.key).length}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="mt-32 flex justify-center">
          <Loader2 size={28} className="animate-spin text-white/40" />
        </div>
      ) : (
        <div className="mx-auto grid max-w-[1600px] gap-4 p-3 md:grid-cols-4 md:px-6">
          {columns.map((col) => {
            const list = byColumn(col.key);

            return (
              <section key={col.key} className={mobileCol === col.key ? "block" : "hidden md:block"}>
                <div className="mb-4 hidden border-t-2 pt-3 md:flex md:items-baseline md:justify-between" style={{ borderColor: col.accent }}>
                  <h2 className="text-sm font-semibold">{col.label}</h2>
                  <span className="font-display text-2xl font-semibold tabular-nums text-white/35">{list.length}</span>
                </div>

                <div className="space-y-3">
                  {list.length === 0 && <p className="py-12 text-center text-sm text-white/25">Sem pedidos</p>}

                  <AnimatePresence initial={false}>
                    {list.map((o) => {
                      const paid = o.payment_status === "paid";
                      const time = new Date(o.created_at).toLocaleTimeString("pt-AO", {
                        hour: "2-digit",
                        minute: "2-digit",
                      });

                      return (
                        <motion.article
                          key={o.id}
                          layout
                          initial={{ opacity: 0, y: 24, scale: 0.97 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.95 }}
                          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                          className="rounded-3xl bg-white/[0.05] p-5"
                        >
                          <div className="flex items-start justify-between">
                            <div>
                              <p className="text-xs text-white/35">
                                {o.order_code} · {time}
                              </p>
                              <h3 className="mt-1 font-display text-3xl font-semibold leading-none tracking-tight">
                                Mesa {o.table_number}
                              </h3>
                            </div>
                            <span className={`flex items-center gap-1 text-xs font-medium ${paid ? "text-[#5a9e77]" : "text-[#e08b7e]"}`}>
                              {paid ? <CheckCircle size={13} /> : <Clock size={13} />}
                              {paid ? "Pago" : "Pendente"}
                            </span>
                          </div>

                          <ul className="my-5 space-y-2.5">
                            {o.items.map((it) => (
                              <li key={it.id} className="flex gap-3 text-base">
                                <span className="w-7 shrink-0 font-semibold tabular-nums text-[#b89a62]">{it.quantity}×</span>
                                <span>
                                  {it.product_name}
                                  {it.notes && <span className="mt-0.5 block text-sm text-[#e08b7e]">{it.notes}</span>}
                                </span>
                              </li>
                            ))}
                          </ul>

                          <p className="mb-3 text-right text-sm font-semibold tabular-nums text-white/60">
                            {money(o.total_amount)}
                          </p>
                          {action(o, col.key)}
                        </motion.article>
                      );
                    })}
                  </AnimatePresence>
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
