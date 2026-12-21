"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Check, Radio } from "lucide-react";

const reveal = {
  hidden: { opacity: 0, y: 22 },
  visible: (delay = 0) => ({
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.55,
      delay,
      ease: [0.22, 1, 0.36, 1] as const,
    },
  }),
};

/* =========================================================
   01 — KARTA · Loop minimalista (3 toques)
   ========================================================= */
function KartaPanel() {
  const steps = [
    { label: "Escolhe no menu", tag: "KARTA" },
    { label: "Confirma mesa e WhatsApp", tag: "3 TOQUES" },
    { label: "Cozinha recebe na hora", tag: "KDS" },
  ];
  const [step, setStep] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setStep((s) => (s + 1) % steps.length), 2100);
    return () => clearInterval(t);
  }, [steps.length]);

  return (
    <div className="rounded-2xl bg-[#050912] ring-1 ring-white/[0.08] overflow-hidden">
      <div className="px-5 py-3 border-b border-white/[0.06] flex items-center justify-between">
        <span className="font-mono-tech text-[11px] text-[#f3f1eb]/85">
          karta_pedido
        </span>
        <span className="font-mono-tech text-[9px] tracking-[0.16em] text-[#b89a62] uppercase flex items-center gap-1.5">
          <Radio size={10} /> Tempo real
        </span>
      </div>

      <div className="p-5 space-y-5">
        <div className="rounded-xl bg-[#0a1120] ring-1 ring-white/[0.06] p-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative w-11 h-11 rounded-lg overflow-hidden bg-[#101b30] shrink-0">
              <Image
                src="https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=200&q=80"
                alt="Prato"
                fill
                unoptimized
                className="object-cover"
              />
            </div>
            <div>
              <p className="font-display text-xs font-semibold text-[#f3f1eb]">
                Petite Burger + Batata
              </p>
              <p className="font-mono-tech text-[10px] text-[#b89a62]">
                6.500 Kz · Mesa 04
              </p>
            </div>
          </div>
          <span className="font-mono-tech text-[10px] text-[#858b94]">
            {step === 0 ? "1/3" : step === 1 ? "2/3" : "KDS ✓"}
          </span>
        </div>

        <div className="space-y-3 relative">
          <div className="absolute left-[5px] top-2 bottom-2 w-px bg-white/[0.08]" />
          {steps.map((s, i) => {
            const active = step === i;
            const done = step > i;
            return (
              <div
                key={s.label}
                className="relative flex items-center justify-between pl-6"
              >
                <span
                  className={`absolute left-0 w-[11px] h-[11px] rounded-full border transition-all duration-300 ${
                    active
                      ? "bg-[#b89a62] border-[#b89a62] shadow-[0_0_10px_rgba(184,154,98,0.7)]"
                      : done
                      ? "bg-[#5a9e77] border-[#5a9e77]"
                      : "bg-[#050912] border-white/20"
                  }`}
                />
                <span
                  className={`text-xs transition-colors duration-300 ${
                    active
                      ? "text-[#f3f1eb] font-medium"
                      : done
                      ? "text-[#f3f1eb]/70"
                      : "text-[#858b94]/45"
                  }`}
                >
                  {s.label}
                </span>
                <span className="font-mono-tech text-[9px] text-[#858b94] px-1.5 py-0.5 rounded bg-white/[0.04]">
                  {s.tag}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="px-5 py-2.5 border-t border-white/[0.06] bg-[#070e1c] flex items-center justify-between font-mono-tech text-[9px] uppercase tracking-[0.14em]">
        <span className="text-[#858b94]">Sem comandas perdidas</span>
        <span className="text-[#b89a62]">0.2s latência</span>
      </div>
    </div>
  );
}

/* =========================================================
   02 — VOLTA · Loop minimalista (4 visitas)
   ========================================================= */
function VoltaPanel() {
  const [visit, setVisit] = useState(1);

  useEffect(() => {
    const t = setInterval(() => setVisit((v) => (v >= 4 ? 1 : v + 1)), 1800);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="rounded-2xl bg-[#050912] ring-1 ring-white/[0.08] overflow-hidden">
      <div className="px-5 py-3 border-b border-white/[0.06] flex items-center justify-between">
        <span className="font-mono-tech text-[11px] text-[#f3f1eb]/85">
          volta_crm
        </span>
        <span className="font-mono-tech text-[9px] tracking-[0.16em] text-[#b89a62] uppercase flex items-center gap-1.5">
          <Radio size={10} /> Recorrência
        </span>
      </div>

      <div className="p-5 space-y-5">
        <div className="flex items-center justify-between">
          <span className="font-mono-tech text-[10px] uppercase text-[#858b94]">
            Cliente #104 · Mesa 04
          </span>
          <span
            className={`font-mono-tech text-[10px] ${
              visit === 4 ? "text-[#b89a62]" : "text-[#858b94]"
            }`}
          >
            {visit === 4 ? "RECOMPENSA PRONTA" : `${visit} de 4 visitas`}
          </span>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className={`h-1.5 rounded-full transition-all duration-500 ${
                n <= visit ? "bg-[#b89a62]" : "bg-white/[0.08]"
              }`}
            />
          ))}
        </div>

        <div
          className={`rounded-xl p-3.5 transition-all duration-500 ${
            visit === 4
              ? "bg-[#b89a62]/12 ring-1 ring-[#b89a62]/40"
              : "bg-[#0a1120] ring-1 ring-white/[0.06]"
          }`}
        >
          <p className="font-mono-tech text-[9px] uppercase tracking-[0.14em] text-[#858b94] mb-1">
            Ação automática
          </p>
          <p className="text-xs text-[#f3f1eb] leading-relaxed">
            {visit === 4
              ? "“Volta esta semana: o teu café é nosso.” → enviado por WhatsApp"
              : "A acumular histórico de visitas e produto favorito…"}
          </p>
        </div>
      </div>

      <div className="px-5 py-2.5 border-t border-white/[0.06] bg-[#070e1c] flex items-center justify-between font-mono-tech text-[9px] uppercase tracking-[0.14em]">
        <span className="text-[#858b94]">CRM + wa.me</span>
        <span className="text-[#b89a62]">Trabalho manual: 0</span>
      </div>
    </div>
  );
}

/* =========================================================
   03 — KONTA · Loop minimalista (4 cards + leitura)
   ========================================================= */
function KontaPanel() {
  const readings = [
    "Lucro líquido subiu 14%. CMV a 38%. Mantém o mix atual.",
    "Atenção: margem caiu 6% por subida no custo de insumos.",
    "Prato X tem margem negativa. Ajustar preço ou promover estrela.",
  ];
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const t = setInterval(
      () => setIdx((i) => (i + 1) % readings.length),
      2600
    );
    return () => clearInterval(t);
  }, [readings.length]);

  return (
    <div className="rounded-2xl bg-[#050912] ring-1 ring-white/[0.08] overflow-hidden">
      <div className="px-5 py-3 border-b border-white/[0.06] flex items-center justify-between">
        <span className="font-mono-tech text-[11px] text-[#f3f1eb]/85">
          konta_financeiro
        </span>
        <span className="font-mono-tech text-[9px] tracking-[0.16em] text-[#b89a62] uppercase flex items-center gap-1.5">
          <Radio size={10} /> Motor + IA
        </span>
      </div>

      <div className="p-5 space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { k: "Hoje", v: "45.000" },
            { k: "Mês", v: "1,2M" },
            { k: "Lucro", v: "420k" },
            { k: "Margem", v: "35%" },
          ].map((c) => (
            <div
              key={c.k}
              className="rounded-lg bg-[#0a1120] ring-1 ring-white/[0.06] p-2.5"
            >
              <p className="font-mono-tech text-[8px] uppercase tracking-[0.12em] text-[#858b94]">
                {c.k}
              </p>
              <p className="font-display text-sm font-semibold text-[#f3f1eb] mt-1 tabular-nums">
                {c.v}
              </p>
            </div>
          ))}
        </div>

        {/* Mini gráfico Jan–Dez */}
        <div className="rounded-xl bg-[#0a1120] ring-1 ring-white/[0.06] p-3.5">
          <div className="flex items-center justify-between mb-2.5">
            <span className="font-mono-tech text-[9px] uppercase tracking-[0.14em] text-[#858b94]">
              Lucro · Jan–Dez
            </span>
            <span className="font-mono-tech text-[9px] text-[#b89a62]">
              +18% YoY
            </span>
          </div>
          <div className="flex items-end gap-1 h-12">
            {[30, 42, 38, 55, 60, 58, 72, 68, 78, 85, 82, 94].map((h, i) => (
              <div
                key={i}
                className="flex-1 rounded-t-sm bg-[#b89a62]"
                style={{ height: `${h}%`, opacity: 0.45 + (i / 12) * 0.55 }}
              />
            ))}
          </div>
        </div>

        <div className="rounded-lg bg-[#0a1120] ring-1 ring-[#b89a62]/25 px-3.5 py-3">
          <p className="font-mono-tech text-[9px] uppercase tracking-[0.16em] text-[#b89a62] mb-1">
            Leitura Growy
          </p>
          <p className="text-xs text-[#f3f1eb]/85 leading-relaxed">
            {readings[idx]}
          </p>
        </div>
      </div>

      <div className="px-5 py-2.5 border-t border-white/[0.06] bg-[#070e1c] flex items-center justify-between font-mono-tech text-[9px] uppercase tracking-[0.14em]">
        <span className="text-[#858b94]">Faturamento é ego</span>
        <span className="text-[#b89a62]">Lucro é rei</span>
      </div>
    </div>
  );
}

/* =========================================================
   3 SECÇÕES SEPARADAS
   ========================================================= */
export function SoftwareShowcase() {
  return (
    <>
      {/* Intro curta */}
      <section className="px-4 sm:px-6 pt-24 pb-10 bg-[#050912]">
        <div className="max-w-5xl mx-auto">
          <motion.div
            variants={reveal}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            custom={0}
            className="max-w-xl"
          >

            <h2 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight leading-tight text-[#f3f1eb]">
              3 sistemas.{" "}
              <span className="italic font-normal text-[#b89a62]">
                Um só controlo.
              </span>
            </h2>
            <p className="mt-4 text-sm text-[#858b94] leading-relaxed">
              Cada um resolve uma parte da operação, juntos alimentam-se sem introdução manual.
            </p>
          </motion.div>
        </div>
      </section>

      {/* 01 — KARTA */}
      <section
        id="karta"
        className="px-4 sm:px-6 py-24 sm:py-28 bg-[#070c16] border-y border-white/[0.05] tech-grid-dark"
      >
        <div className="max-w-5xl mx-auto grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
          <motion.div
            variants={reveal}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.25 }}
            custom={0}
          >
            <span className="font-mono-tech text-[11px] text-[#b89a62]">
              01 · KARTA
            </span>
            <h2 className="mt-3 font-display text-3xl sm:text-4xl font-semibold tracking-tight leading-snug text-[#f3f1eb]">
              O cliente pede em 3 toques.
              <br />
              A cozinha recebe sem ruído.
            </h2>
            <p className="mt-3 text-sm text-[#858b94] leading-relaxed max-w-md">
              Menu digital no telemóvel via QR code. Sem app para instalar,
              sem comandas perdidas. Cada pedido entra organizado e mais depressa.
            </p>

            <ul className="mt-6 space-y-2.5">
              {[
                "Pedido em 3 cliques na mesa",
                "Captura de Nome + WhatsApp sem fricção",
                "Entra direto no ecrã da cozinha (KDS)",
              ].map((b) => (
                <li
                  key={b}
                  className="flex items-center gap-3 text-xs sm:text-sm text-[#f3f1eb]/85"
                >
                  <span className="w-3.5 h-px bg-[#b89a62] shrink-0" />
                  {b}
                </li>
              ))}
            </ul>

            <Link
              href="/karta/petite-madame"
              className="mt-7 inline-flex items-center gap-1.5 text-sm font-semibold text-[#b89a62] hover:text-[#d4b77f] transition-colors"
            >
              Ver demonstração <ArrowRight size={14} />
            </Link>
          </motion.div>

          <motion.div
            variants={reveal}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.25 }}
            custom={0.1}
          >
            <KartaPanel />
          </motion.div>
        </div>
      </section>

      {/* 02 — VOLTA */}
      <section
        id="volta"
        className="px-4 sm:px-6 py-24 sm:py-28 bg-[#0a1120]"
      >
        <div className="max-w-5xl mx-auto grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
          <motion.div
            variants={reveal}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.25 }}
            custom={0.1}
            className="lg:order-1"
          >
            <VoltaPanel />
          </motion.div>

          <motion.div
            variants={reveal}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.25 }}
            custom={0}
            className="lg:order-2"
          >
            <span className="font-mono-tech text-[11px] text-[#b89a62]">
              02 · VOLTA
            </span>
            <h2 className="mt-3 font-display text-3xl sm:text-4xl font-semibold tracking-tight leading-snug text-[#f3f1eb]">
              Cada cliente com histórico
              <br />
              e um motivo para voltar.
            </h2>
            <p className="mt-3 text-sm text-[#858b94] leading-relaxed max-w-md">
              O Volta guarda visitas, valor gasto e produto favorito. Ao atingir
              a meta do mês, desbloqueia a recompensa e prepara a mensagem de
              WhatsApp.
            </p>

            <ul className="mt-6 space-y-2.5">
              {[
                "Regra de fidelização (ex.: 4 visitas/mês)",
                "Mensagem pronta via WhatsApp (wa.me)",
                "Recuperação de clientes ocasionais",
              ].map((b) => (
                <li
                  key={b}
                  className="flex items-center gap-3 text-xs sm:text-sm text-[#f3f1eb]/85"
                >
                  <span className="w-3.5 h-px bg-[#b89a62] shrink-0" />
                  {b}
                </li>
              ))}
            </ul>

            <Link
              href="/entrar"
              className="mt-7 inline-flex items-center gap-1.5 text-sm font-semibold text-[#b89a62] hover:text-[#d4b77f] transition-colors"
            >
              Ver demonstração <ArrowRight size={14} />
            </Link>
          </motion.div>
        </div>
      </section>

      {/* 03 — KONTA */}
      <section
        id="konta"
        className="px-4 sm:px-6 py-24 sm:py-28 bg-[#070c16] border-t border-white/[0.05] tech-grid-dark"
      >
        <div className="max-w-5xl mx-auto grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
          <motion.div
            variants={reveal}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.25 }}
            custom={0}
          >
            <span className="font-mono-tech text-[11px] text-[#b89a62]">
              03 · KONTA
            </span>
            <h2 className="mt-3 font-display text-3xl sm:text-4xl font-semibold tracking-tight leading-snug text-[#f3f1eb]">
              Faturamento, custos e margem
              <br />
              no mesmo ecrã.
            </h2>
            <p className="mt-3 text-sm text-[#858b94] leading-relaxed max-w-md">
              Quatro indicadores claros, evolução mensal e uma leitura simples do
              que mudou. Os números são calculados por código; a IA só explica.
            </p>

            <ul className="mt-6 space-y-2.5">
              {[
                "Faturamento diário, mensal, lucro e margem",
                "Curva de Janeiro a Dezembro",
                "Recomendação prática sem inventar dados",
              ].map((b) => (
                <li
                  key={b}
                  className="flex items-center gap-3 text-xs sm:text-sm text-[#f3f1eb]/85"
                >
                  <span className="w-3.5 h-px bg-[#b89a62] shrink-0" />
                  {b}
                </li>
              ))}
            </ul>

            <Link
              href="/entrar"
              className="mt-7 inline-flex items-center gap-1.5 text-sm font-semibold text-[#b89a62] hover:text-[#d4b77f] transition-colors"
            >
              Ver demonstração <ArrowRight size={14} />
            </Link>
          </motion.div>

          <motion.div
            variants={reveal}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.25 }}
            custom={0.1}
          >
            <KontaPanel />
          </motion.div>
        </div>
      </section>
    </>
  );
}
