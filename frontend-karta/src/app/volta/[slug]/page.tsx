"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Coffee, Gift, MessageCircle } from "lucide-react";
import { API } from "@/lib/api";
import { authFetch } from "@/lib/session";

type Person = {
  id: number; name: string; whatsapp: string; token: string; visits: number; goal: number;
  unlocked: boolean; welcome: boolean; claimed: boolean;
};
type Data = { restaurant: string; goal: number; reward: string; customers: Person[] };

export default function VoltaPage() {
  const { slug } = useParams<{ slug: string }>();
  const [data, setData] = useState<Data | null>(null);
  const [query, setQuery] = useState("");
  const [onlyPrizes, setOnlyPrizes] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await authFetch(`${API}/api/volta/${slug}/customers`);
    if (!res.ok) return setError("Não tens acesso aos clientes.");
    setData(await res.json());
  }, [slug]);

  useEffect(() => {
    const t = setTimeout(() => load().catch(() => setError("Sem ligação ao servidor.")), 0);
    return () => clearTimeout(t);
  }, [load]);

  const give = async (p: Person, kind: "welcome" | "monthly", what: string) => {
    if (!confirm(`Entregar "${what}" a ${p.name}?`)) return;
    setBusy(true);
    const res = await authFetch(`${API}/api/volta/customers/${p.id}/redeem`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind }),
    });
    if (!res.ok) alert("Este prémio já foi entregue ou ainda não está disponível.");
    await load();
    setBusy(false);
  };

  if (!data) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#f7f6f2] px-6 text-[#101b30]">
        <p className="text-sm">{error || "A carregar..."}</p>
        {error && <Link href="/entrar" className="text-sm font-semibold">Voltar</Link>}
      </main>
    );
  }

  const q = query.trim().toLowerCase();
  const list = data.customers.filter(
    (p) => (!onlyPrizes || p.unlocked || p.welcome) && (!q || `${p.name} ${p.whatsapp} ${p.token.slice(0, 8)}`.toLowerCase().includes(q))
  );
  const prizes = data.customers.filter((p) => p.unlocked || p.welcome).length;

  return (
    <main className="min-h-screen bg-[#f7f6f2] px-4 pt-5 pb-16 text-[#101b30]">
      <div className="mx-auto max-w-lg">
        <header className="flex items-center gap-3">
          <Link href="/entrar" aria-label="Voltar" className="flex h-11 w-11 items-center justify-center rounded-full border border-[#101b30]/10 bg-white">
            <ArrowLeft size={18} />
          </Link>
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-semibold tracking-tight">Clientes</h1>
            <p className="truncate text-xs text-[#101b30]/45">{data.goal} visitas no mês: {data.reward}</p>
          </div>
        </header>

        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Nome, número ou código do cartão" aria-label="Procurar cliente" className="mt-5 h-12 w-full rounded-full border border-[#101b30]/10 bg-white px-5 text-base" />
        <div className="mt-3 flex gap-2">
          {[false, true].map((v) => (
            <button key={String(v)} onClick={() => setOnlyPrizes(v)} aria-pressed={onlyPrizes === v} className={`h-10 rounded-full px-4 text-sm font-semibold ${onlyPrizes === v ? "bg-[#101b30] text-white" : "bg-[#101b30]/[0.05]"}`}>
              {v ? `Com prémio · ${prizes}` : `Todos · ${data.customers.length}`}
            </button>
          ))}
        </div>

        <ul className="mt-4 space-y-2">
          {list.map((p) => {
            const card = typeof window !== "undefined" ? `${window.location.origin}/volta/card/${p.token}` : "";
            const text = `Olá ${p.name}! Este é o teu cartão do ${data.restaurant}: ${card}`;
            return (
              <li key={p.id} className="rounded-3xl border border-[#101b30]/[0.08] bg-white p-4">
                <div className="flex items-center gap-3">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{p.name}</span>
                    <span className="block text-sm text-[#101b30]/45">{p.whatsapp}</span>
                  </span>
                  <a href={`https://wa.me/${p.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer" aria-label={`Enviar cartão a ${p.name}`} className="flex h-11 w-11 items-center justify-center rounded-full bg-[#101b30]/[0.05]">
                    <MessageCircle size={17} />
                  </a>
                </div>
                <div role="img" aria-label={`${p.visits} de ${p.goal} visitas`} className="mt-3 flex gap-1.5">
                  {Array.from({ length: p.goal }, (_, i) => (
                    <span key={i} className={`h-2 flex-1 rounded-full ${i < p.visits ? "bg-[#b89a62]" : "bg-[#101b30]/[0.08]"}`} />
                  ))}
                </div>
                {p.welcome && (
                  <button disabled={busy} onClick={() => give(p, "welcome", "Café")} className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#b89a62] text-sm font-semibold">
                    <Coffee size={16} /> Entregar café
                  </button>
                )}
                {p.unlocked && (
                  <button disabled={busy} onClick={() => give(p, "monthly", data.reward)} className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#101b30] text-sm font-semibold text-white">
                    <Gift size={16} /> Entregar prémio do mês
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        {!list.length && <p className="py-10 text-center text-sm text-[#101b30]/45">{data.customers.length ? "Ninguém nesta lista." : "Os clientes aparecem quando pedem com o número de WhatsApp."}</p>}
      </div>
    </main>
  );
}
