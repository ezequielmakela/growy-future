"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { VoltaCard } from "@/components/VoltaCard";
import { API } from "@/lib/api";

type Card = {
  restaurant: string; slug: string; name: string; visits: number; goal: number; reward: string;
  valid_until: string; welcome: boolean; welcome_reward: string; claimed: boolean;
};

export default function CartaoPage() {
  const { token } = useParams<{ token: string }>();
  const [card, setCard] = useState<Card | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`${API}/api/volta/card/${token}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setCard)
      .catch(() => setError("Cartão não encontrado."));
  }, [token]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#080d16] px-4 py-10 text-[#f3f1eb]">
      {!card ? (
        <p className="text-sm text-white/50">{error || "A abrir o teu cartão..."}</p>
      ) : (
        <>
          {card.welcome && (
            <p className="w-full max-w-[360px] rounded-2xl bg-[#b89a62] px-5 py-3 text-center text-sm font-semibold text-[#080d16]">
              {card.welcome_reward}. Mostra este cartão.
            </p>
          )}
          <VoltaCard restaurant={card.restaurant} customer={card.name} visits={card.visits} goal={card.goal} reward={card.reward} code={token} validUntil={card.valid_until} />
          {card.claimed && <p className="text-sm text-white/50">Prémio deste mês já entregue.</p>}
          <p className="text-center text-xs text-white/40">Guarda esta página no teu telemóvel.</p>
          <Link href={`/karta/${card.slug}`} className="text-sm font-semibold text-[#b89a62]">Ver o menu</Link>
        </>
      )}
    </main>
  );
}
