"use client";

import { useEffect, useState } from "react";
import { Card, Empty, Segmented } from "@/app/control/_control/kit";
import { NewtonsCradle } from "@/components/ui/newtons-cradle";
import { api, kz } from "@/lib/admin";

/* engenharia de menu em palavras de dono: o que rende e o que fazer com cada prato */
type Group = "star" | "thin" | "hidden" | "weak" | "no_cost" | "early";
type Dish = { id: number; name: string; price: number; cost: number; margin: number | null; cmv: number | null; quantity: number; earned: number; group: Group };
type Report = { enough: boolean; sales: number; needed: number; dishes: Dish[] };

const GROUPS: Record<Exclude<Group, "early">, [string, string]> = {
  star: ["Paga a casa", "Vende bem e deixa bem. Não mexas; mantém a qualidade."],
  thin: ["Vende, deixa pouco", "Revê porção, fornecedor ou preço."],
  hidden: ["Deixa bem, sai pouco", "Sugere na mesa e destaca no menu."],
  weak: ["Repensar", "Sai pouco e deixa pouco. Muda ou tira."],
  no_cost: ["Falta o custo", "Sem o custo não sabes o que deixa."],
};

export function Dishes({ slug, stamp, onEdit }: { slug: string; stamp: number; onEdit: (id: number) => void }) {
  const [days, setDays] = useState<"7" | "30" | "90">("30");
  const [data, setData] = useState<Report | null>(null);
  const [error, setError] = useState("");
  const [only, setOnly] = useState<Group | "all">("all");

  useEffect(() => {
    let on = true;
    setError("");
    api<Report>(`${slug}/dishes?days=${days}`)
      .then((r) => on && setData(r))
      .catch((e: Error) => on && setError(e.message));
    return () => { on = false; };
  }, [slug, days, stamp]);

  if (error) return <Card><Empty title="Não consegui carregar">{error}</Empty></Card>;
  if (!data) return <div className="flex h-60 items-center justify-center"><NewtonsCradle color="var(--ink)" /></div>;

  const present = (Object.keys(GROUPS) as (keyof typeof GROUPS)[]).filter((g) => data.dishes.some((d) => d.group === g));
  const shown = data.dishes.filter((d) => only === "all" || d.group === only);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-(--muted)">O que cada prato deixa depois do seu custo.</p>
        <Segmented value={days} options={[["7", "7 dias"], ["30", "30 dias"], ["90", "90 dias"]]} onChange={(v) => { setDays(v); setOnly("all"); }} />
      </div>

      {!data.enough && data.dishes.length > 0 && (
        <Card className="p-4 text-[13px] text-(--muted)">Ainda há poucas vendas para dizer o que fazer com cada prato: {data.sales} de {data.needed}.</Card>
      )}

      {present.length > 1 && (
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1">
          {(["all", ...present] as const).map((g) => (
            <button key={g} type="button" aria-pressed={only === g} onClick={() => setOnly(g)} className={`shrink-0 rounded-full border px-4 py-2 text-[13px] font-medium ${only === g ? "border-(--strong) bg-(--strong) text-(--on-strong)" : "border-(--line)"}`}>
              {g === "all" ? "Todos" : GROUPS[g][0]} <span className="ml-1 tabular-nums opacity-60">{g === "all" ? data.dishes.length : data.dishes.filter((d) => d.group === g).length}</span>
            </button>
          ))}
        </div>
      )}

      <Card>
        {shown.length === 0 ? <Empty title="O cardápio está vazio">Cria o primeiro produto.</Empty> : (
          <ul className="divide-y divide-(--line)">
            {shown.map((d) => (
              <li key={d.id}>
                <button type="button" onClick={() => onEdit(d.id)} className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left">
                  <span className="min-w-0">
                    <span className="block truncate text-[14px] font-semibold">{d.name}</span>
                    <span className="mt-0.5 block text-[12px] text-(--muted)">
                      {d.quantity} {d.quantity === 1 ? "vendido" : "vendidos"}{d.margin !== null && ` · deixa ${kz(d.margin)} cada`}{d.cmv !== null && ` · custo ${d.cmv}%`}
                    </span>
                    {d.group !== "early" && <span className="mt-1.5 inline-block rounded-full border border-(--line) px-2 py-0.5 text-[11px] font-medium">{GROUPS[d.group][0]}</span>}
                    {d.cmv !== null && d.cmv > 40 && <span className="mt-1.5 ml-1.5 inline-block rounded-full border border-(--ink) px-2 py-0.5 text-[11px] font-medium">Custo alto</span>}
                    {d.group !== "early" && <span className="mt-1.5 block text-[12px] leading-snug">{d.group === "star" && (d.cmv ?? 0) > 40 ? "Paga a casa, mas custa caro. Revê porção ou fornecedor." : GROUPS[d.group][1]}</span>}
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block text-[14px] font-semibold tabular-nums">{d.cost > 0 ? kz(d.earned) : "—"}</span>
                    <span className="block text-[11px] text-(--muted)">sobrou</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
