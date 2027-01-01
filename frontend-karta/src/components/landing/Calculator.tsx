"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, CalendarDays, Target, Utensils } from "lucide-react";
import { Count } from "@/components/growy/SalesPanel";
import { CTA } from "./cta";
import { Reveal } from "./Reveal";
import { Rise } from "./Rise";

const TABS = [
  { id: "prato", label: "Prato", icon: Utensils },
  { id: "mes", label: "Mês", icon: CalendarDays },
  { id: "minimo", label: "Mínimo", icon: Target },
] as const;
type Tab = (typeof TABS)[number]["id"];

const kz = (v: number) => `${Math.round(v).toLocaleString("pt-AO")} Kz`;
const box = "rounded-[20px] border border-[#ffffff]/10 bg-[#ffffff]/[0.05]";

function Field({ label, value, unit, max, onChange }: { label: string; value: number; unit: string; max: number; onChange: (v: number) => void }) {
  return (
    <label className={`${box} block px-5 py-4 text-center transition-colors focus-within:border-[#ffffff]/40`}>
      <span className="block text-[13px] text-[#ffffff]/60">{label}</span>
      <span className="mt-1 flex items-baseline justify-center gap-2">
        <input
          inputMode="numeric"
          value={value ? value.toLocaleString("pt-AO") : ""}
          placeholder="0"
          onChange={(e) => onChange(Math.min(max, Number(e.target.value.replace(/\D/g, "")) || 0))}
          style={{ width: `${Math.max(1, (value ? value.toLocaleString("pt-AO") : "0").length) + 0.5}ch` }}
          className="min-w-0 bg-transparent text-center text-[30px] font-semibold tabular-nums tracking-[-0.04em] outline-none"
        />
        <span className="text-[14px] font-medium text-[#ffffff]/60">{unit}</span>
      </span>
    </label>
  );
}

export function Calculator() {
  const [tab, setTab] = useState<Tab>("mes");
  const [v, setV] = useState({ price: 4500, plate: 1600, sales: 2000000, cost: 800000, fixed: 700000, cmv: 40 });
  const set = (key: keyof typeof v) => (value: number) => setV((old) => ({ ...old, [key]: value }));
  const pct = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : "0%");

  const view = {
    prato: {
      fields: [["price", "Por quanto vendes o prato?", "Kz", 10000000], ["plate", "Quanto gastas em ingredientes?", "Kz", 10000000]],
      title: "Em cada prato ficam",
      result: v.price - v.plate,
      rows: [["Ingredientes", `- ${kz(v.plate)}`], ["Custo sobre o preço", pct(v.plate, v.price)]],
    },
    mes: {
      fields: [["sales", "Quanto vendes por mês?", "Kz", 1000000000], ["cost", "Custo dos produtos (CMV)", "Kz", 1000000000], ["fixed", "Renda, salários, gás, energia e outras despesas", "Kz", 1000000000]],
      title: "No fim do mês sobram",
      result: v.sales - v.cost - v.fixed,
      rows: [["Margem bruta", pct(v.sales - v.cost, v.sales)], ["Fica de cada 100 Kz", `${v.sales ? Math.round(((v.sales - v.cost - v.fixed) / v.sales) * 100) : 0} Kz`]],
    },
    minimo: {
      fields: [["fixed", "Despesas fixas por mês", "Kz", 1000000000], ["cmv", "Custo dos produtos sobre a venda", "%", 95]],
      title: "Para não perder, vende",
      result: v.fixed / (1 - Math.min(v.cmv, 95) / 100),
      rows: [["Por dia, em 30 dias", kz(v.fixed / (1 - Math.min(v.cmv, 95) / 100) / 30)], ["Custo dos produtos", `${v.cmv}%`]],
    },
  }[tab];

  return (
    <section id="calculadora" className="lp-white scroll-mt-20 px-2 py-6 sm:px-4">
      <div className="mx-auto max-w-[1400px] rounded-[32px] bg-[#101c30] px-4 py-16 text-white sm:px-8 sm:py-20">
        <Reveal className="text-center">
          <Rise text="Vê quanto fica de verdade." className="lp-title mx-auto max-w-[640px]" />
          <p className="mx-auto mt-4 max-w-[480px] text-[16px] text-[#ffffff]/65">Meta os teus números e vê o que sobra antes de te pagares.</p>
        </Reveal>
        <Reveal delay={100} className="mx-auto mt-10 max-w-[560px] space-y-3">
          <div role="tablist" aria-label="Tipo de conta" className={`${box} grid grid-cols-3 gap-1 p-1.5`}>
            {TABS.map(({ id, label, icon: Icon }) => (
              <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`relative flex h-11 items-center justify-center gap-2 rounded-[14px] text-[14px] font-medium transition-colors ${tab === id ? "text-[#101c30]" : "text-[#ffffff]/70 hover:text-[#ffffff]"}`}>
                {tab === id && <motion.span layoutId="calc-tab" transition={{ type: "spring", stiffness: 420, damping: 36 }} className="absolute inset-0 rounded-[14px] bg-[#ffffff]" />}
                <span className="relative flex items-center gap-2"><Icon size={16} strokeWidth={1.7} />{label}</span>
              </button>
            ))}
          </div>

          {view.fields.map(([key, label, unit, max]) => (
            <Field key={`${tab}-${key}`} label={label as string} unit={unit as string} max={max as number} value={v[key as keyof typeof v]} onChange={set(key as keyof typeof v)} />
          ))}

          <div aria-live="polite" className={`${box} p-6`}>
            <p className="text-center text-[14px] font-medium">{view.title}</p>
            <p className={`mt-2 text-center text-[clamp(34px,6vw,48px)] font-semibold leading-none tracking-[-0.05em] ${view.result < 0 ? "text-[#f0a596]" : ""}`}>
              <Count value={view.result} /> <span className="text-[0.45em] font-medium opacity-60">Kz</span>
            </p>
            <dl className="mt-6 space-y-2.5 border-t border-[#ffffff]/10 pt-4 text-[13px]">
              {view.rows.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4"><dt className="text-[#ffffff]/60">{label}</dt><dd className="font-medium tabular-nums">{value}</dd></div>
              ))}
            </dl>
          </div>

          <a href={CTA.href} className="lp-inverse h-14 w-full text-[17px]">{CTA.label}<ArrowRight size={17} strokeWidth={1.8} /></a>
          <p className="text-center text-[12px] text-[#ffffff]/50">Conta simples, sem impostos.</p>
        </Reveal>
      </div>
    </section>
  );
}
