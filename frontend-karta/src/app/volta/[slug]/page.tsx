"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import {
  Gift,
  MessageCircle,
  Search,
  Users,
  Wallet,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { VoltaCard } from "@/components/VoltaCard";
import { API } from "@/lib/api";
import { authFetch } from "@/lib/session";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface Customer {
  id: number;
  name?: string | null;
  whatsapp: string;
  total_visits: number;
  total_spent: number;
  last_visit_at?: string | null;
  card_token: string;
  reward_ready: boolean;
}

const fmt = (v: number) =>
  new Intl.NumberFormat("pt-AO", {
    style: "currency",
    currency: "AOA",
    maximumFractionDigits: 0,
  }).format(v || 0);

export default function VoltaPage() {
  const { slug } = useParams<{ slug: string }>();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Customer | null>(null);
  const [role, setRole] = useState("manager");
  const [name, setName] = useState("Volta");

  const load = useCallback(async () => {
    if (!slug) return;
    const res = await authFetch(`/api/volta/${slug}/customers`);
    if (res.ok) setCustomers(await res.json());
    setLoading(false);
  }, [slug]);

  useEffect(() => {
    void load();
  }, [load]);

  const stats = useMemo(() => {
    const ltv = customers.reduce((a, c) => a + Number(c.total_spent || 0), 0);
    const ready = customers.filter((c) => c.reward_ready).length;
    return { ltv, ready };
  }, [customers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter(
      (c) =>
        !q ||
        (c.name || "").toLowerCase().includes(q) ||
        c.whatsapp.toLowerCase().includes(q)
    );
  }, [customers, search]);

  const sendWhatsApp = (c: Customer) => {
    const phone = c.whatsapp.replace(/\s+/g, "").replace(/^\+/, "");
    const msg = c.reward_ready
      ? `Olá ${c.name || ""}! Parabéns — a tua recompensa está pronta. Passa hoje para levantar. ☕`
      : `Olá ${c.name || ""}! Sentimos a tua falta. Passa esta semana pelo restaurante. ☕`;
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, "_blank");
  };

  const redeem = async (c: Customer) => {
    const res = await authFetch(`/api/volta/${slug}/redemptions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ customer_id: c.id }),
    });
    if (res.ok) {
      setSelected(null);
      await load();
    }
  };

  return (
    <AppShell slug={slug} name={name} role={role} active="volta">
      <div className="space-y-5">
        <header>
          <p className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#b89a62]">
            Clientes e recorrência
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold">Volta</h1>
          <p className="mt-1 text-sm text-[#858b94]">Recorrência medida, não esperada.</p>
        </header>

        <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/[0.08] bg-[#0a1120] p-5">
            <div className="flex items-center gap-2 text-[#858b94] text-xs"><Users size={15} className="text-[#b89a62]" /> Clientes</div>
            <p className="mt-2 font-display text-3xl font-semibold tabular-nums">{customers.length}</p>
          </div>
          <div className="rounded-2xl border border-white/[0.08] bg-[#0a1120] p-5">
            <div className="flex items-center gap-2 text-[#858b94] text-xs"><Wallet size={15} className="text-[#b89a62]" /> LTV acumulado</div>
            <p className="mt-2 font-display text-3xl font-semibold tabular-nums">{fmt(stats.ltv)}</p>
          </div>
          <div className="rounded-2xl border border-white/[0.08] bg-[#0a1120] p-5">
            <div className="flex items-center gap-2 text-[#858b94] text-xs"><Gift size={15} className="text-[#b89a62]" /> Recompensas prontas</div>
            <p className="mt-2 font-display text-3xl font-semibold tabular-nums text-[#b89a62]">{stats.ready}</p>
          </div>
        </section>

        <div className="relative w-full sm:w-72">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#858b94]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Procurar por nome ou WhatsApp..."
            className="h-10 w-full rounded-xl border border-white/[0.1] bg-[#0a1120] pl-9 pr-3 text-sm text-[#f3f1eb] outline-none placeholder:text-[#858b94]/60"
          />
        </div>

        {loading ? (
          <p className="text-sm text-[#858b94]">A carregar...</p>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/[0.12] p-10 text-center text-sm text-[#858b94]">
            Sem clientes ainda. Cada pedido pago no KDS cria um cliente aqui.
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0a1120]">
            <ul className="divide-y divide-white/[0.06]">
              {filtered.map((c) => (
                <li key={c.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#b89a62]/15 font-display text-xs font-semibold text-[#b89a62]">
                      {c.name ? c.name.charAt(0).toUpperCase() : "C"}
                    </div>
                    <div>
                      <p className="text-sm font-medium">{c.name || "Cliente"}</p>
                      <p className="text-xs text-[#858b94]">
                        {c.whatsapp} · {fmt(c.total_spent)} · {c.total_visits} visitas
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setSelected(c)}
                      className="rounded-full border border-white/[0.12] px-3 py-1.5 text-xs text-[#f3f1eb]"
                    >
                      Cartão
                    </button>
                    <button
                      onClick={() => sendWhatsApp(c)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#25D366]/15 px-3 py-1.5 text-xs text-[#25D366]"
                    >
                      <MessageCircle size={13} /> WhatsApp
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <Dialog open={Boolean(selected)} onOpenChange={(v) => !v && setSelected(null)}>
        <DialogContent className="max-w-sm bg-[#0a1120] border-white/[0.12] p-0 text-[#f3f1eb]">
          <DialogHeader className="sr-only">
            <DialogTitle>Cartão Volta</DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="p-5 space-y-4">
              <VoltaCard
                restaurant={name}
                customer={selected.name || "Cliente"}
                visits={selected.total_visits}
                goal={4}
                reward="Café ou brinde na próxima visita"
                code={selected.card_token || `VOLTA-${selected.id}`}
                validUntil="fim do mês"
              />
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setSelected(null)}
                  className="h-10 rounded-xl border border-white/[0.12] text-xs text-[#f3f1eb]"
                >
                  Fechar
                </button>
                <button
                  disabled={!selected.reward_ready}
                  onClick={() => redeem(selected)}
                  className="h-10 rounded-xl bg-[#b89a62] text-xs font-semibold text-[#101b30] disabled:opacity-40"
                >
                  Resgatar prémio
                </button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
