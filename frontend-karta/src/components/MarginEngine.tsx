"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sparkles } from "lucide-react";

const fmt = (v: number) =>
  new Intl.NumberFormat("pt-AO", {
    style: "currency",
    currency: "AOA",
    maximumFractionDigits: 0,
  }).format(v || 0);

export function MarginEngine() {
  const [revenue, setRevenue] = useState(1500000);
  const [cmv, setCmv] = useState(600000);
  const [expenses, setExpenses] = useState(300000);

  const { grossProfit, marginGross, netProfit, marginNet } = useMemo(() => {
    const gp = revenue - cmv;
    const mg = revenue > 0 ? (gp / revenue) * 100 : 0;
    const np = gp - expenses;
    const mn = revenue > 0 ? (np / revenue) * 100 : 0;
    return {
      grossProfit: gp,
      marginGross: mg,
      netProfit: np,
      marginNet: mn,
    };
  }, [revenue, cmv, expenses]);

  const insight =
    marginNet >= 25
      ? "Margem saudável. Próximo passo: subir o ticket médio com upsell no Karta e aumentar a recorrência no Volta."
      : marginNet >= 10
      ? "Estás a ganhar, mas a margem está apertada. Revê o CMV dos pratos mais vendidos e corta desperdício."
      : "Alerta: CMV e custos estão a comer o lucro. Ajusta o mix de produtos antes de tentar vender mais.";

  return (
    <section
      id="margem"
      className="px-4 sm:px-6 py-24 sm:py-32 bg-[#f3f1eb] text-[#101b30]"
    >
      <div className="max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-xl mb-10"
        >
        
          <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#101b30]">
            Faturamento é ego.{" "}
            <span className="italic font-normal text-[#b89a62]">
              Lucro é rei.
            </span>
          </h2>
          <p className="mt-3 text-sm text-[#858b94]">
            Coloca os números do teu restaurante e vê a margem real em segundos.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="rounded-2xl bg-white ring-1 ring-[#101b30]/10 p-6 sm:p-8 shadow-[0_20px_50px_rgba(16,27,48,0.06)]"
        >
          <div className="grid sm:grid-cols-3 gap-4 mb-8">
            <div>
              <Label className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#858b94] mb-1.5 block">
                Faturamento mensal (Kz)
              </Label>
              <Input
                type="number"
                value={revenue}
                onChange={(e) => setRevenue(Number(e.target.value) || 0)}
                className="bg-[#f3f1eb]/60 border-[#101b30]/15 text-[#101b30] h-11 font-mono-tech tabular-nums"
              />
            </div>
            <div>
              <Label className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#858b94] mb-1.5 block">
                CMV · Custos dos produtos (Kz)
              </Label>
              <Input
                type="number"
                value={cmv}
                onChange={(e) => setCmv(Number(e.target.value) || 0)}
                className="bg-[#f3f1eb]/60 border-[#101b30]/15 text-[#101b30] h-11 font-mono-tech tabular-nums"
              />
            </div>
            <div>
              <Label className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#858b94] mb-1.5 block">
                Despesas fixas (Kz)
              </Label>
              <Input
                type="number"
                value={expenses}
                onChange={(e) => setExpenses(Number(e.target.value) || 0)}
                className="bg-[#f3f1eb]/60 border-[#101b30]/15 text-[#101b30] h-11 font-mono-tech tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 pt-6 border-t border-[#101b30]/10">
            <div>
              <p className="font-mono-tech text-[9px] uppercase tracking-[0.16em] text-[#858b94]">
                Lucro bruto
              </p>
              <p className="font-display text-xl sm:text-2xl font-semibold mt-1 tabular-nums text-[#101b30]">
                {fmt(grossProfit)}
              </p>
            </div>
            <div>
              <p className="font-mono-tech text-[9px] uppercase tracking-[0.16em] text-[#858b94]">
                Margem bruta
              </p>
              <p className="font-display text-xl sm:text-2xl font-semibold mt-1 tabular-nums text-[#b89a62]">
                {marginGross.toFixed(1)}%
              </p>
            </div>
            <div>
              <p className="font-mono-tech text-[9px] uppercase tracking-[0.16em] text-[#858b94]">
                Lucro líquido
              </p>
              <p
                className={`font-display text-xl sm:text-2xl font-semibold mt-1 tabular-nums ${
                  netProfit >= 0 ? "text-[#2f7a53]" : "text-[#c76b5e]"
                }`}
              >
                {fmt(netProfit)}
              </p>
            </div>
            <div>
              <p className="font-mono-tech text-[9px] uppercase tracking-[0.16em] text-[#858b94]">
                Margem líquida
              </p>
              <p className="font-display text-xl sm:text-2xl font-semibold mt-1 tabular-nums text-[#101b30]">
                {marginNet.toFixed(1)}%
              </p>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-[#101b30]/10 flex items-start gap-2.5">
            <Sparkles size={15} className="text-[#b89a62] shrink-0 mt-0.5" />
            <p className="text-xs text-[#5c6675] leading-relaxed">
              <strong className="text-[#101b30]">Leitura Growy:</strong>{" "}
              {insight}
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
