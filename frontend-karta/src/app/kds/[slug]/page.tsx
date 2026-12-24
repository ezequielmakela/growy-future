"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ChefHat, CheckCircle, Clock, Loader2, RotateCcw } from "lucide-react";
import type { Order } from "@/types";
import { authFetch } from "@/lib/session";
import { AnimatePresence, motion } from "framer-motion";

export default function KDSPage() {
  const { slug } = useParams<{ slug: string }>();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [mobileCol, setMobileCol] = useState("received");
  const [online, setOnline] = useState(true);
  const prevIds = useRef<Set<number>>(new Set());
  const pendingStatus = useRef<Map<number, string>>(new Map());
  const pendingPayment = useRef<Set<number>>(new Set());

  const playChime = () => {
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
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
    } catch {}
  };

  const fetchOrders = useCallback(async () => {
    if (!slug) return;
    try {
      const res = await authFetch(`/api/kds/${slug}/orders`);
      if (!res.ok) return;
      setOnline(true);
      const data: Order[] = await res.json();
      const newIds = new Set(data.map((o) => o.id));
      let hasNew = false;
      for (const id of newIds) if (!prevIds.current.has(id)) { hasNew = true; break; }
      if (hasNew && prevIds.current.size > 0) playChime();
      prevIds.current = newIds;
      setOrders(data.map((o) => ({
        ...o,
        status: pendingStatus.current.get(o.id) ?? o.status,
        payment_status: pendingPayment.current.has(o.id) ? "paid" : o.payment_status,
      })));
    } catch {
      setOnline(false);
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void fetchOrders();
    const t = setInterval(() => void fetchOrders(), 4000);
    return () => clearInterval(t);
  }, [fetchOrders]);

  const updateStatus = async (id: number, status: string) => {
    pendingStatus.current.set(id, status);
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));
    try {
      await authFetch(`/api/kds/orders/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) });
      setTimeout(() => pendingStatus.current.delete(id), 5000);
    } catch { pendingStatus.current.delete(id); await fetchOrders(); }
  };

  const markPaid = async (id: number) => {
    pendingPayment.current.add(id);
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, payment_status: "paid" } : o)));
    try {
      await authFetch(`/api/kds/orders/${id}/payment`, { method: "PATCH", body: JSON.stringify({ payment_status: "paid" }) });
      setTimeout(() => pendingPayment.current.delete(id), 5000);
    } catch { pendingPayment.current.delete(id); await fetchOrders(); }
  };

  const refund = async (id: number) => {
    if (!confirm("Reembolsar este pedido?")) return;
    setOrders((prev) => prev.filter((o) => o.id !== id));
    await authFetch(`/api/kds/orders/${id}/refund`, { method: "PATCH" });
  };

  const columnOf = (o: Order) => o.payment_status === "paid" ? "paid" : o.status === "delivered" ? "delivered" : o.status === "preparing" ? "preparing" : "received";
  const byColumn = (c: string) => orders.filter((o) => columnOf(o) === c);
  const columns = [
    { key: "received", label: "Recebidos", accent: "#b89a62" },
    { key: "preparing", label: "Em preparo", accent: "#f3f1eb" },
    { key: "delivered", label: "Prontos", accent: "#5a9e77" },
    { key: "paid", label: "Pagos", accent: "#7c9cff" },
  ];
  const money = (v: number) => new Intl.NumberFormat("pt-AO", { style: "currency", currency: "AOA", maximumFractionDigits: 0 }).format(v);

  return (
    <div className="min-h-screen bg-[#070c16] text-[#f3f1eb]">
      <header className="flex items-center justify-between px-5 py-5 md:px-8">
        <div className="flex items-center gap-3">
          <Link href={`/admin/${slug}`} className="text-[#858b94] hover:text-white"><ArrowLeft size={18} /></Link>
          <ChefHat size={22} className="text-[#b89a62]" />
          <h1 className="font-display text-2xl font-semibold">Cozinha</h1>
        </div>
        <span className={`flex items-center gap-2 text-xs ${online ? "text-[#5a9e77]" : "text-[#c76b5e]"}`}>
          <span className={`h-2 w-2 rounded-full ${online ? "bg-[#5a9e77] animate-pulse" : "bg-[#c76b5e]"}`} />
          {online ? "Em linha" : "Sem ligação"}
        </span>
      </header>

      <div className="sticky top-0 z-10 bg-[#070c16]/90 px-3 py-2 backdrop-blur md:hidden">
        <div className="grid grid-cols-4 gap-1 rounded-full bg-white/[0.05] p-1">
          {columns.map((c) => (
            <button key={c.key} onClick={() => setMobileCol(c.key)} className={`rounded-full py-2 text-[11px] font-semibold ${mobileCol === c.key ? "bg-[#f3f1eb] text-[#101b30]" : "text-white/50"}`}>
              {c.label.split(" ")[0]} {byColumn(c.key).length}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="mt-32 flex justify-center"><Loader2 className="animate-spin text-white/40" /></div>
      ) : (
        <div className="mx-auto grid max-w-[1600px] gap-4 p-3 md:grid-cols-4 md:px-6">
          {columns.map((col) => {
            const list = byColumn(col.key);
            return (
              <section key={col.key} className={mobileCol === col.key ? "block" : "hidden md:block"}>
                <div className="mb-4 hidden border-t-2 pt-3 md:flex md:justify-between" style={{ borderColor: col.accent }}>
                  <h2 className="text-sm font-semibold">{col.label}</h2>
                  <span className="font-display text-2xl font-semibold text-white/35">{list.length}</span>
                </div>
                <div className="space-y-3">
                  {list.length === 0 && <p className="py-12 text-center text-sm text-white/25">Sem pedidos</p>}
                  <AnimatePresence initial={false}>
                    {list.map((o) => {
                      const paid = o.payment_status === "paid";
                      const time = new Date(o.created_at).toLocaleTimeString("pt-AO", { hour: "2-digit", minute: "2-digit" });
                      return (
                        <motion.article key={o.id} layout initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-2xl bg-white/[0.05] p-5">
                          <div className="flex justify-between">
                            <div>
                              <p className="text-xs text-white/35">{o.order_code} · {time}</p>
                              <h3 className="mt-1 font-display text-3xl font-semibold">Mesa {o.table_number}</h3>
                            </div>
                            <span className={`flex items-center gap-1 text-xs ${paid ? "text-[#5a9e77]" : "text-[#e08b7e]"}`}>
                              {paid ? <CheckCircle size={13} /> : <Clock size={13} />} {paid ? "Pago" : "Pendente"}
                            </span>
                          </div>
                          <ul className="my-5 space-y-2">
                            {o.items.map((it) => (
                              <li key={it.id} className="flex gap-2 text-base">
                                <span className="font-semibold text-[#b89a62]">{it.quantity}×</span>
                                <span>{it.product_name}{it.notes && <span className="block text-xs text-[#e08b7e]">{it.notes}</span>}</span>
                              </li>
                            ))}
                          </ul>
                          <p className="mb-3 text-right text-sm font-semibold text-white/60">{money(o.total_amount)}</p>
                          {col.key === "received" && <button onClick={() => updateStatus(o.id, "preparing")} className="h-12 w-full rounded-full bg-[#f3f1eb] text-sm font-semibold text-[#101b30]">Iniciar preparação</button>}
                          {col.key === "preparing" && <button onClick={() => updateStatus(o.id, "delivered")} className="h-12 w-full rounded-full bg-[#b89a62] text-sm font-semibold text-[#101b30]">Pronto</button>}
                          {col.key === "delivered" && <button onClick={() => markPaid(o.id)} className="h-12 w-full rounded-full bg-[#5a9e77] text-sm font-semibold text-[#06130c]">Marcar como pago</button>}
                          {col.key === "paid" && <button onClick={() => refund(o.id)} className="flex h-10 w-full items-center justify-center gap-2 text-xs text-white/40 hover:text-[#e08b7e]"><RotateCcw size={13} /> Reembolsar</button>}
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
