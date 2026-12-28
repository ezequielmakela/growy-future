"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Reveal, Words } from "@/components/Motion";

const fmt = (v: number) =>
  String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

export function MarginEngine() {
  const [revenue, setRevenue] = useState(2000000);
  const [cmv, setCmv] = useState(800000);

  const profit = revenue - cmv;
  const margin = revenue > 0 ? (profit / revenue) * 100 : 0;

  const state = margin < 0 ? "danger" : margin < 30 ? "warn" : "ok";

  const status =
    state === "danger"
      ? { title: "Margem negativa.", desc: "O que entra não cobre o custo dos produtos." }
      : state === "warn"
      ? { title: "Margem apertada.", desc: "Revê porções, preços e fornecedores." }
      : { title: "Margem saudável.", desc: "Agora sobe o ticket médio." };

  const pctRev = Math.min(100, (revenue / 10000000) * 100);
  const pctCmv = Math.min(100, (cmv / Math.max(revenue, 100000)) * 100);

  return (
    <section id="margem" className="border-t border-marfim/[0.06] bg-tinta px-5 py-20 text-marfim sm:px-6 sm:py-24">
      <div className="mx-auto max-w-4xl">
        <Reveal>
          
          <h2 className="mt-3 font-display text-2xl font-semibold leading-tight tracking-[-0.025em] sm:text-4xl">
            <Words text="Faturamento é ego." />{" "}
            <span className="text-bronze">
              <Words text="Lucro é rei." delay={0.15} />
            </span>
          </h2>
          <p className="mt-3 max-w-md text-sm text-cinza">
            Vê a tua margem em segundos.
          </p>
        </Reveal>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="mt-10 grid gap-0 overflow-hidden rounded-2xl border border-marfim/[0.08] bg-marfim text-tinta shadow-[0_40px_80px_-40px_rgba(0,0,0,0.7)] md:grid-cols-2"
        >
          <div className="space-y-6 p-6 sm:p-8">
            <div>
              <p className="text-xs text-[#5E636B]">Faturamento do mês</p>
              <p className="mt-1 flex items-baseline justify-between font-display text-2xl font-semibold tabular-nums">
                {fmt(revenue)} <span className="text-xs font-normal text-[#5E636B]">Kz</span>
              </p>
              <input
                type="range"
                min={0}
                max={10000000}
                step={50000}
                value={revenue}
                onChange={(e) => setRevenue(Number(e.target.value))}
                className="mt-3 h-1 w-full cursor-pointer accent-bronze"
                style={{ "--fill": `${pctRev}%` } as React.CSSProperties}
                aria-label="Faturamento do mês"
              />
            </div>

            <div>
              <p className="text-xs text-[#5E636B]">Custo dos produtos (CMV)</p>
              <p className="mt-1 flex items-baseline justify-between font-display text-2xl font-semibold tabular-nums">
                {fmt(cmv)} <span className="text-xs font-normal text-[#5E636B]">Kz</span>
              </p>
              <input
                type="range"
                min={0}
                max={Math.max(revenue, 100000)}
                step={50000}
                value={cmv}
                onChange={(e) => setCmv(Number(e.target.value))}
                className="mt-3 h-1 w-full cursor-pointer accent-bronze"
                style={{ "--fill": `${pctCmv}%` } as React.CSSProperties}
                aria-label="Custo dos produtos"
              />
            </div>
          </div>

          <div className="flex flex-col justify-center gap-4 bg-tinta p-6 text-marfim sm:p-8">
            <div>
              <p className="text-xs text-cinza">Lucro bruto</p>
              <p className="mt-1 flex items-baseline gap-2 font-display text-4xl font-semibold tabular-nums">
                {fmt(profit)} <span className="text-sm font-normal text-cinza">Kz</span>
              </p>
            </div>

            <div className="flex items-center justify-between">
              <p className="text-xs text-cinza">Margem bruta</p>
              <p className="font-display text-2xl font-semibold tabular-nums text-bronze">
                {margin.toFixed(1)}%
              </p>
            </div>

            <div className="h-1 overflow-hidden rounded-full bg-marfim/10">
              <div
                className="h-full rounded-full bg-bronze transition-all duration-500"
                style={{ width: `${Math.max(0, Math.min(100, margin))}%` }}
              />
            </div>

            <div className="flex items-start gap-2.5">
              <span
                className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                  state === "ok" ? "bg-bronze" : state === "warn" ? "bg-bronze/70" : "bg-[#C76B5E]"
                }`}
              />
              <div>
                <p className="text-sm font-semibold text-marfim">{status.title}</p>
                <p className="mt-0.5 text-xs text-cinza">{status.desc}</p>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
