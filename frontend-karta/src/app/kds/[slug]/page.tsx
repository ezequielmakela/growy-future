"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { LayoutDashboard, LogOut, Moon, RotateCcw, Sun, Volume2, VolumeX } from "lucide-react";
import type { Order } from "@/types";
import { Logo } from "@/app/control/_control/Logo";
import { Badge, iconButton, primary, secondary } from "@/app/control/_control/ui";
import { Confirm, GateScreen, Toast, useTheme } from "@/components/growy/shell";
import { NewtonsCradle } from "@/components/ui/newtons-cradle";
import { signOut, useAccess, type Role } from "@/lib/access";
import { API } from "@/lib/api";
import { authFetch } from "@/lib/session";

const ROLES: readonly Role[] = ["owner", "manager", "kitchen"];
const COLUMNS = [
  { key: "received", label: "Recebidos", short: "Novos" },
  { key: "preparing", label: "Em preparo", short: "Preparo" },
  { key: "delivered", label: "Prontos", short: "Prontos" },
  { key: "paid", label: "Pagos", short: "Pagos" },
] as const;
type Column = (typeof COLUMNS)[number]["key"];
const LATE_MINUTES = 15;

const money = (v: number) => `${new Intl.NumberFormat("pt-AO", { maximumFractionDigits: 0 }).format(v)} Kz`;

/* um pedido pago que ainda não foi entregue continua na cozinha */
const columnOf = (o: Order): Column => {
  if (o.status === "preparing") return "preparing";
  if (o.status === "delivered") return o.payment_status === "paid" ? "paid" : "delivered";
  return o.payment_status === "paid" && o.status === "paid" ? "paid" : "received";
};

export default function KDSPage() {
  const { slug } = useParams<{ slug: string }>();
  const gate = useAccess(slug, ROLES);
  const [theme, toggleTheme] = useTheme("growy:kds-theme", "dark");
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [online, setOnline] = useState(true);
  const [column, setColumn] = useState<Column>("received");
  const [sound, setSound] = useState(false);
  const [notice, setNotice] = useState("");
  const [refunding, setRefunding] = useState<Order | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [busy, setBusy] = useState<number[]>([]);

  const known = useRef<Set<number> | null>(null);
  const audio = useRef<AudioContext | null>(null);
  const ready = gate.status === "ok";
  const canRefund = ready && gate.access.role !== "kitchen";

  const chime = useCallback(() => {
    const ctx = audio.current;
    if (!ctx) return;
    [660, 880].forEach((frequency, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = ctx.currentTime + i * 0.18;
      osc.frequency.value = frequency;
      gain.gain.setValueAtTime(0.12, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.3);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.3);
    });
  }, []);

  /* o browser só deixa tocar depois de um toque no ecrã */
  const toggleSound = () => {
    if (sound) {
      void audio.current?.close();
      audio.current = null;
    } else {
      audio.current = new AudioContext();
      chime();
    }
    setSound(!sound);
  };

  const load = useCallback(async () => {
    try {
      const res = await authFetch(`${API}/api/kds/${slug}/orders`, { cache: "no-store" });
      if (!res.ok) return setOnline(false);
      const data: Order[] = await res.json();
      if (known.current && data.some((o) => !known.current!.has(o.id))) chime();
      known.current = new Set(data.map((o) => o.id));
      setOrders(data);
      setOnline(true);
    } catch {
      setOnline(false);
    } finally {
      setLoading(false);
      setNow(Date.now());
    }
  }, [slug, chime]);

  useEffect(() => {
    if (!ready) return;
    let timer: ReturnType<typeof setTimeout>;
    let active = true;
    const tick = async () => {
      await load();
      if (active) timer = setTimeout(tick, 4000); // nunca empilha pedidos numa rede lenta
    };
    void tick();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [ready, load]);

  /* só muda o ecrã de vez se o servidor aceitar */
  const patch = async (order: Order, path: string, body?: object) => {
    setBusy((b) => [...b, order.id]);
    try {
      const res = await authFetch(`${API}/api/kds/orders/${order.id}/${path}`, {
        method: "PATCH",
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setNotice(typeof data.detail === "string" ? data.detail : "Não foi possível actualizar o pedido.");
      }
    } catch {
      setNotice("Sem ligação. O pedido não mudou.");
    }
    await load();
    setBusy((b) => b.filter((id) => id !== order.id));
  };

  if (gate.status !== "ok") return <GateScreen gate={gate} theme={theme} />;

  const byColumn = (key: Column) => orders.filter((o) => columnOf(o) === key);

  const action = (o: Order, key: Column) => {
    const disabled = busy.includes(o.id);
    const big = "w-full !h-12";
    if (key === "received") return <button type="button" disabled={disabled} onClick={() => patch(o, "status", { status: "preparing" })} className={`${primary} ${big}`}>Iniciar preparação</button>;
    if (key === "preparing") return <button type="button" disabled={disabled} onClick={() => patch(o, "status", { status: "delivered" })} className={`${primary} ${big}`}>Está pronto</button>;
    if (key === "delivered") return <button type="button" disabled={disabled} onClick={() => patch(o, "payment", { payment_status: "paid" })} className={`${secondary} ${big}`}>Marcar como pago</button>;
    if (!canRefund) return null;
    return (
      <button type="button" disabled={disabled} onClick={() => setRefunding(o)} className="flex h-9 w-full items-center justify-center gap-2 text-[12px] text-(--muted) hover:text-(--ink)">
        <RotateCcw size={13} /> Reembolsar
      </button>
    );
  };

  return (
    <div data-gc={theme} className="gc-root flex min-h-dvh flex-col gap-2 bg-(--bg) p-2 text-(--ink) md:h-dvh md:gap-3 md:p-3">
      <header className="flex h-12 shrink-0 items-center gap-1 px-2">
        <Logo height={26} maxWidth={110} />
        <div className="ml-2 mr-auto min-w-0">
          <h1 className="truncate text-[14px] font-semibold">Cozinha</h1>
          <p className="flex items-center gap-1.5 truncate text-[11px] text-(--muted)">
            <span className={`h-1.5 w-1.5 rounded-full ${online ? "animate-pulse bg-(--ink)" : "border border-(--muted)"}`} />
            {online ? gate.access.name : "Sem ligação. A tentar..."}
          </p>
        </div>
        <button type="button" onClick={toggleSound} aria-pressed={sound} aria-label={sound ? "Desligar o som" : "Ligar o som"} className={iconButton}>{sound ? <Volume2 size={18} /> : <VolumeX size={18} />}</button>
        <button type="button" onClick={toggleTheme} aria-label="Mudar o tema" className={iconButton}>{theme === "light" ? <Moon size={18} /> : <Sun size={18} />}</button>
        {gate.access.role !== "kitchen" && <Link href={`/admin/${slug}`} aria-label="Gerência" className={iconButton}><LayoutDashboard size={18} /></Link>}
        <button type="button" onClick={() => signOut().catch((e: Error) => setNotice(e.message))} aria-label="Terminar sessão" className={iconButton}><LogOut size={18} /></button>
      </header>

      <div className="grid shrink-0 grid-cols-4 gap-1 rounded-full border border-(--line) bg-(--shell) p-1 md:hidden">
        {COLUMNS.map((c) => (
          <button key={c.key} type="button" onClick={() => setColumn(c.key)} aria-pressed={column === c.key} className={`h-9 rounded-full text-[11.5px] font-medium ${column === c.key ? "bg-(--strong) text-(--on-strong)" : "text-(--muted)"}`}>
            {c.short} {byColumn(c.key).length}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex flex-1 items-center justify-center"><NewtonsCradle color="var(--ink)" label="A carregar pedidos" /></div>
      ) : (
        <div className="grid min-h-0 flex-1 gap-3 md:grid-cols-4">
          {COLUMNS.map((c) => {
            const list = byColumn(c.key);
            return (
              <section key={c.key} aria-label={c.label} className={`min-h-0 flex-col rounded-[20px] border border-(--line) bg-(--shell) md:flex ${column === c.key ? "flex" : "hidden"}`}>
                <div className="hidden items-center justify-between px-4 py-3 md:flex">
                  <h2 className="text-[13px] font-semibold">{c.label}</h2>
                  <span className="rounded-full bg-(--soft) px-2.5 py-0.5 text-[12px] font-semibold tabular-nums">{list.length}</span>
                </div>
                <div data-lenis-prevent className="gc-scroll min-h-0 flex-1 space-y-2.5 overflow-y-auto p-2.5">
                  {list.length === 0 && <p className="py-14 text-center text-[13px] text-(--muted)">Sem pedidos</p>}
                  <AnimatePresence initial={false}>
                    {list.map((o) => {
                      const minutes = Math.max(0, Math.floor((now - new Date(o.created_at).getTime()) / 60000));
                      const late = (c.key === "received" || c.key === "preparing") && minutes >= LATE_MINUTES;
                      return (
                        <motion.article key={o.id} layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} className={`rounded-2xl border bg-(--card) p-4 shadow-(--shadow) ${late ? "border-(--ink)" : "border-(--line)"}`}>
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h3 className="text-[26px] font-semibold leading-none tracking-[-0.03em]">Mesa {o.table_number}</h3>
                              <p className="mt-1.5 text-[12px] text-(--muted)">{o.order_code} · <span className={late ? "font-semibold text-(--ink)" : ""}>{minutes < 1 ? "agora" : `há ${minutes} min`}</span></p>
                            </div>
                            <Badge status={o.payment_status === "paid" ? "Pago" : "Por pagar"} />
                          </div>
                          <ul className="my-4 divide-y divide-(--line) border-y border-(--line)">
                            {o.items.map((it) => (
                              <li key={it.id} className="flex gap-3 py-2.5 text-[15px]">
                                <span className="w-7 shrink-0 font-semibold tabular-nums">{it.quantity}×</span>
                                <span className="min-w-0">
                                  {it.product_name}
                                  {it.notes && <span className="mt-1 block rounded-lg bg-(--soft) px-2 py-1 text-[12.5px] font-medium">{it.notes}</span>}
                                </span>
                              </li>
                            ))}
                          </ul>
                          <p className="mb-3 text-right text-[13px] font-semibold tabular-nums text-(--muted)">{money(o.total_amount)}</p>
                          {action(o, c.key)}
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

      {refunding && (
        <Confirm title={`Reembolsar a mesa ${refunding.table_number}?`} action="Reembolsar" onCancel={() => setRefunding(null)} onConfirm={() => { const o = refunding; setRefunding(null); void patch(o, "refund"); }}>
          O pedido de {money(refunding.total_amount)} sai do faturamento.
        </Confirm>
      )}
      <Toast message={notice} onClose={() => setNotice("")} />
    </div>
  );
}
