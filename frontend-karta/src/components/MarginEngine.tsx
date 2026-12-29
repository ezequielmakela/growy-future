"use client";

import { useState } from "react";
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
      ? {
          title: "Margem negativa.",
          desc: "O que entra não cobre o custo dos produtos.",
        }
      : state === "warn"
      ? {
          title: "Margem apertada.",
          desc: "Revê porções, preços e fornecedores.",
        }
      : {
          title: "Margem saudável.",
          desc: "Agora sobe o ticket médio.",
        };

  return (
    <section
      id="margem"
      className="border-t border-[#101C30]/08 bg-[#F3F1EB] px-5 py-16 text-[#101C30] sm:px-6 sm:py-20"
    >
      <div className="mx-auto max-w-[1040px]">
        <div className="mb-8 text-center">
          <Reveal from="bottom">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#A27B55]">
              Motor de margem
            </p>
            <h2 className="mx-auto mt-2 max-w-[560px] font-display text-[26px] font-semibold leading-[1.12] tracking-[-0.03em] text-[#101C30] sm:text-[36px]">
              <Words text="Simule e veja quanto" />{" "}
              <span className="text-[#A27B55]">
                <Words text="lucro fica" delay={0.08} />
              </span>{" "}
              <Words text="de verdade." delay={0.14} />
            </h2>
          </Reveal>
        </div>

        <Reveal from="bottom" delay={0.08}>
          <div className="grid gap-0 overflow-hidden rounded-[28px] border border-[#101C30]/08 bg-white shadow-[0_20px_60px_-42px_rgba(16,28,48,0.18)] md:grid-cols-2">
            {/* Esquerda branca */}
            <div className="space-y-7 p-7 sm:p-9">
              <div>
                <p className="text-[12.5px] text-[#8B9099]">
                  Faturamento do mês
                </p>
                <p className="mt-1 flex items-baseline justify-between font-display text-[26px] font-semibold tabular-nums text-[#101C30]">
                  {fmt(revenue)}{" "}
                  <span className="text-xs font-normal text-[#8B9099]">Kz</span>
                </p>
                <input
                  type="range"
                  min={0}
                  max={10000000}
                  step={50000}
                  value={revenue}
                  onChange={(e) => setRevenue(Number(e.target.value))}
                  className="mt-3 h-1.5 w-full cursor-pointer accent-[#A27B55]"
                  aria-label="Faturamento do mês"
                />
              </div>

              <div>
                <p className="text-[12.5px] text-[#8B9099]">
                  Custo dos produtos (CMV)
                </p>
                <p className="mt-1 flex items-baseline justify-between font-display text-[26px] font-semibold tabular-nums text-[#101C30]">
                  {fmt(cmv)}{" "}
                  <span className="text-xs font-normal text-[#8B9099]">Kz</span>
                </p>
                <input
                  type="range"
                  min={0}
                  max={Math.max(revenue, 100000)}
                  step={50000}
                  value={cmv}
                  onChange={(e) => setCmv(Number(e.target.value))}
                  className="mt-3 h-1.5 w-full cursor-pointer accent-[#A27B55]"
                  aria-label="Custo dos produtos"
                />
              </div>
            </div>

            {/* Direita escura */}
            <div className="flex flex-col justify-center gap-5 bg-[#101C30] p-7 text-[#F3F1EB] sm:p-9">
              <div>
                <p className="text-[12px] text-[#8B9099]">Lucro bruto</p>
                <p className="mt-1 flex items-baseline gap-2 font-display text-[36px] font-semibold leading-none tabular-nums sm:text-[42px]">
                  {fmt(profit)}{" "}
                  <span className="text-sm font-normal text-[#8B9099]">Kz</span>
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <p className="text-[12px] text-[#8B9099]">Margem bruta</p>
                  <p className="font-display text-[24px] font-semibold tabular-nums text-[#F3F1EB]">
                    {margin.toFixed(1)}%
                  </p>
                </div>
                <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-[#F3F1EB]/12">
                  <div
                    className="h-full rounded-full bg-[#A27B55] transition-all duration-300"
                    style={{ width: `${Math.max(0, Math.min(100, margin))}%` }}
                  />
                </div>
              </div>

              <div className="flex items-start gap-2.5 pt-1">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#A27B55]" />
                <div>
                  <p className="text-[13.5px] font-semibold text-[#F3F1EB]">
                    {status.title}
                  </p>
                  <p className="mt-0.5 text-[12px] text-[#8B9099]">
                    {status.desc}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
