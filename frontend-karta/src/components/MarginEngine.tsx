"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";

const fmt = (v: number) =>
  new Intl.NumberFormat("pt-AO", {
    style: "currency",
    currency: "AOA",
    maximumFractionDigits: 0,
  }).format(v || 0);

export function MarginEngine() {
  const [revenue, setRevenue] = useState(2000000);
  const [cmv, setCmv] = useState(800000);

  const { grossProfit, marginGross } = useMemo(() => {
    const gp = revenue - cmv;
    const mg = revenue > 0 ? (gp / revenue) * 100 : 0;
    return { grossProfit: gp, marginGross: mg };
  }, [revenue, cmv]);

  return (
    <section
      id="margem"
      className="px-5 sm:px-6 py-24 sm:py-32 bg-[#f3f1eb] text-[#101b30]"
    >
      <div className="max-w-4xl mx-auto">
        <div className="grid md:grid-cols-2 gap-6 items-end mb-12">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <h2 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.1]">
              Faturamento é ego.
              <br />
              <span className="italic font-normal text-[#b89a62]">
                Lucro é rei.
              </span>
            </h2>
          </motion.div>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.08 }}
            className="text-sm text-[#6b7280] leading-relaxed"
          >
            Coloca o teu faturamento e o custo dos produtos vendidos (CMV). Vê
            em segundos o lucro bruto e a margem sem contabilista, sem planilha.
          </motion.p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.55 }}
          className="rounded-2xl border border-[#101b30]/12 bg-[#f3f1eb] p-6 sm:p-10"
        >
          <div className="grid sm:grid-cols-2 gap-5">
            <div>
              <label className="block font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[#858b94] font-semibold mb-2">
                Faturamento mensal (Kz)
              </label>
              <input
                type="number"
                value={revenue}
                onChange={(e) => setRevenue(Number(e.target.value) || 0)}
                className="w-full h-12 rounded-xl bg-transparent border border-[#101b30]/15 px-4 font-mono-tech text-base text-[#101b30] tabular-nums focus:outline-none focus:border-[#b89a62]"
              />
            </div>

            <div>
              <label className="block font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[#858b94] font-semibold mb-2">
                Custo dos produtos vendidos / CMV (Kz)
              </label>
              <input
                type="number"
                value={cmv}
                onChange={(e) => setCmv(Number(e.target.value) || 0)}
                className="w-full h-12 rounded-xl bg-transparent border border-[#101b30]/15 px-4 font-mono-tech text-base text-[#101b30] tabular-nums focus:outline-none focus:border-[#b89a62]"
              />
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-[#101b30]/12 space-y-3">
            <div className="flex items-center justify-between gap-4">
              <span className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#858b94] font-semibold">
                Lucro bruto
              </span>
              <span className="font-display text-2xl sm:text-3xl font-semibold tabular-nums text-[#101b30]">
                {fmt(grossProfit)}
              </span>
            </div>

            <div className="flex items-center justify-between gap-4">
              <span className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#858b94] font-semibold">
                Margem bruta
              </span>
              <span className="font-display text-2xl sm:text-3xl font-semibold tabular-nums text-[#101b30]">
                {marginGross.toFixed(1)}%
              </span>
            </div>
          </div>

          <div className="mt-8 pt-5 border-t border-[#101b30]/12 space-y-1.5">
            <p className="text-xs sm:text-sm text-[#101b30]">
              <strong>Margem saudável.</strong> Próximo passo: aumentar o ticket
              médio e a recorrência.
            </p>
            <p className="text-[11px] text-[#858b94] leading-relaxed">
              Esta é a margem bruta, só desconta o custo dos produtos. Renda,
              salários, energia e taxas não entram aqui. Para o lucro líquido
              real, o Konta cruza o DRE completo.
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
