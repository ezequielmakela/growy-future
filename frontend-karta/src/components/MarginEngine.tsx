"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { BorderBeam } from "@/components/BorderBeam";

const MAX_SLIDER = 10_000_000;

const fmt = (v: number) => {
  const n = String(Math.round(Math.abs(v))).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return v < 0 ? `-${n}` : n;
};

/* matemática e diagnóstico */
function calculate(revenue: number, cmv: number) {
  const profit = revenue - cmv;
  let margin = 0;
  let title = "";
  let advice = "";
  let color = "";

  if (revenue <= 0) {
    title = "Sem dados";
    advice = "Escreve o teu faturamento.";
    color = "#858b94";
  } else {
    margin = (profit / revenue) * 100;

    if (margin < 0) {
      title = "Prejuízo";
      advice = "O custo está acima do que vendes.";
      color = "#f87171";
    } else if (margin < 50) {
      title = "Margem apertada";
      advice = "Revê preços e desperdício.";
      color = "#fbbf24";
    } else if (margin < 70) {
      title = "Margem saudável";
      advice = "Agora sobe o ticket médio.";
      color = "#4ade80";
    } else {
      title = "Margem excelente";
      advice = "Foca em trazer clientes de volta.";
      color = "#4ade80";
    }
  }

  return { profit, margin, title, advice, color };
}

function MoneyField({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  const pct = (Math.min(value, MAX_SLIDER) / MAX_SLIDER) * 100;

  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium text-[#101b30]/55">
        {label}
      </label>
      <div className="mt-1 flex items-baseline gap-2">
        <input
          id={id}
          type="text"
          inputMode="numeric"
          value={value ? fmt(value) : ""}
          placeholder="0"
          onChange={(e) => onChange(Number(e.target.value.replace(/\D/g, "").slice(0, 9)))}
          className="w-full min-w-0 bg-transparent font-display text-3xl font-semibold tracking-tight tabular-nums text-[#101b30] outline-none placeholder:text-[#101b30]/20"
        />
        <span className="text-sm text-[#101b30]/35">Kz</span>
      </div>
      <input
        type="range"
        aria-label={label}
        min={0}
        max={MAX_SLIDER}
        step={50_000}
        value={Math.min(value, MAX_SLIDER)}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-3 h-1 w-full cursor-pointer appearance-none rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[#b89a62] focus-visible:ring-offset-4 [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-[#101b30] [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#101b30]"
        style={{
          background: `linear-gradient(90deg, #b89a62 ${pct}%, rgba(16,27,48,0.1) ${pct}%)`,
        }}
      />
    </div>
  );
}

export function MarginEngine() {
  const [revenue, setRevenue] = useState(2_000_000);
  const [cmv, setCmv] = useState(800_000);
  const { profit, margin, title, advice, color } = calculate(revenue, cmv);

  return (
    <section id="margem" className="bg-[#f3f1eb] px-5 py-20 text-[#101b30] sm:px-6 sm:py-28">
      <div className="mx-auto max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mb-10 md:text-center"
        >
          <h2 className="font-display text-[clamp(2rem,9vw,3.5rem)] font-semibold leading-[1.05] tracking-[-0.03em]">
            Faturamento é ego.
            <br />
            <span className="font-normal italic text-[#b89a62]">Lucro é rei.</span>
          </h2>
          <p className="mt-4 text-base text-[#101b30]/55">Vê a tua margem em segundos.</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <BorderBeam
            track="rgba(16,27,48,0.08)"
            className="shadow-[0_40px_80px_-40px_rgba(16,27,48,0.35)]"
            innerClassName="grid bg-white md:grid-cols-2"
          >
            <div className="flex flex-col justify-center gap-9 p-6 sm:p-10">
              <MoneyField id="faturamento" label="Faturamento do mês" value={revenue} onChange={setRevenue} />
              <MoneyField id="cmv" label="Custo dos produtos (CMV)" value={cmv} onChange={setCmv} />
            </div>

            <div className="m-2 rounded-[20px] bg-[#0b1324] p-6 text-[#f3f1eb] sm:p-8" aria-live="polite">
              <p className="text-sm text-white/45">Lucro bruto</p>
              <p className="mt-2 font-display text-[clamp(1.75rem,8vw,2.75rem)] font-semibold leading-none tracking-tight tabular-nums">
                {fmt(profit)} <span className="text-base font-medium text-white/35">Kz</span>
              </p>

              <div className="mt-8 flex items-end justify-between">
                <p className="text-sm text-white/45">Margem bruta</p>
                <p className="font-display text-3xl font-semibold tabular-nums">
                  {margin.toFixed(1)}%
                </p>
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
                <motion.div
                  className="h-full rounded-full"
                  animate={{ width: `${Math.max(0, Math.min(margin, 100))}%`, backgroundColor: color }}
                  transition={{ type: "spring", stiffness: 120, damping: 22 }}
                />
              </div>

              <div className="mt-8 flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ background: color, boxShadow: `0 0 12px ${color}` }} />
                <p className="text-sm leading-relaxed text-white/55">
                  <strong className="block font-semibold text-[#f3f1eb]">{title}</strong>
                  {advice}
                </p>
              </div>
            </div>
          </BorderBeam>
        </motion.div>

        <p className="mt-5 text-center text-xs leading-relaxed text-[#101b30]/45">
          Margem bruta: não inclui renda, salários, energia nem taxas.
        </p>
      </div>
    </section>
  );
}
