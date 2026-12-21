"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
} from "framer-motion";
import { ArrowRight, Check, Radio } from "lucide-react";

const GOLD = "#b89a62";
const NAVY = "#101b30";
const CREAM = "#f3f1eb";
const GREY = "#858b94";

const SCROLL_PER_STEP_VH = 75;

function useLoop(length: number, ms: number) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % length), ms);
    return () => clearInterval(t);
  }, [length, ms]);
  return i;
}

function PanelShell({
  title,
  status,
  children,
}: {
  title: string;
  status: string;
  children: React.ReactNode;
}) {
  return (
    <div className="w-full max-w-[420px] rounded-2xl border border-white/[0.09] bg-[#070c16] shadow-[0_24px_60px_rgba(0,0,0,0.55)] overflow-hidden">
      <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-3">
        <span className="flex items-center gap-2 font-mono-tech text-[11px] text-[#f3f1eb]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#b89a62] animate-dot" />
          {title}
        </span>
        <span className="font-mono-tech text-[9px] uppercase tracking-[0.18em] text-[#858b94] flex items-center gap-1.5">
          <Radio size={9} className="text-[#b89a62]" />
          {status}
        </span>
      </div>
      {children}
    </div>
  );
}

/* 01 — KARTA */
function KartaVisual() {
  const steps = [
    { label: "Escolhe no menu", tag: "3 toques" },
    { label: "Confirma mesa e WhatsApp", tag: "CRM" },
    { label: "Cozinha recebe na hora", tag: "KDS" },
  ];
  const tick = useLoop(4, 1400);
  const activeStep = tick >= 3 ? 2 : tick;

  return (
    <PanelShell title="karta.pedido" status="Tempo real">
      <div className="p-5 space-y-5">
        <div className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-[#0b1324] p-3">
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
            {tick >= 3 ? "KDS ✓" : `${tick + 1}/3`}
          </span>
        </div>

        <div className="space-y-3">
          {steps.map((s, i) => {
            const done = tick >= 3 || i < activeStep;
            const active = tick < 3 && i === activeStep;
            return (
              <div
                key={s.label}
                className="flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 transition-colors duration-300 ${
                      active
                        ? "bg-[#b89a62] scale-125"
                        : done
                        ? "bg-[#f3f1eb]/60"
                        : "bg-[#858b94]/25"
                    }`}
                  />
                  <span
                    className={`text-xs truncate transition-colors duration-300 ${
                      active
                        ? "text-[#f3f1eb]"
                        : done
                        ? "text-[#f3f1eb]/75"
                        : "text-[#858b94]/45"
                    }`}
                  >
                    {s.label}
                  </span>
                </div>
                <span className="font-mono-tech text-[9px] uppercase tracking-wider text-[#858b94] px-2 py-0.5 rounded bg-white/[0.04] shrink-0">
                  {s.tag}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="px-4 py-2.5 border-t border-white/[0.06] bg-[#060a12] flex items-center justify-between font-mono-tech text-[9px] uppercase tracking-[0.14em]">
        <span className="text-[#858b94]">Sem comandas perdidas</span>
        <span className="text-[#b89a62]">0.2s latência</span>
      </div>
    </PanelShell>
  );
}

/* 02 — VOLTA */
function VoltaVisual() {
  const visit = (useLoop(5, 1200) % 4) + 1;
  const unlocked = visit === 4;

  return (
    <PanelShell title="volta.crm" status="Recorrência">
      <div className="p-5 space-y-5">
        <div className="flex items-center justify-between">
          <span className="font-mono-tech text-[10px] uppercase text-[#858b94]">
            Cliente #104 · Mesa 04
          </span>
          <span
            className={`font-mono-tech text-[10px] ${
              unlocked ? "text-[#b89a62]" : "text-[#858b94]"
            }`}
          >
            {unlocked ? "Recompensa pronta" : `${visit}/4 visitas`}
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
          className={`rounded-xl p-4 transition-all duration-500 border ${
            unlocked
              ? "bg-[#b89a62]/12 border-[#b89a62]/40"
              : "bg-[#0b1324] border-white/[0.07]"
          }`}
        >
          <p className="font-mono-tech text-[9px] uppercase tracking-[0.16em] text-[#858b94] mb-1.5">
            Ação automática
          </p>
          <p className="text-xs text-[#f3f1eb] leading-relaxed">
            {unlocked
              ? "“Volta esta semana: o teu café é nosso.” → enviado via WhatsApp"
              : "A acumular histórico, frequência e produto favorito…"}
          </p>
        </div>
      </div>

      <div className="px-4 py-2.5 border-t border-white/[0.06] bg-[#060a12] flex items-center justify-between font-mono-tech text-[9px] uppercase tracking-[0.14em]">
        <span className="text-[#858b94]">CRM + wa.me</span>
        <span className="text-[#b89a62]">Trabalho manual: 0</span>
      </div>
    </PanelShell>
  );
}

/* 03 — KONTA */
function KontaVisual() {
  const bars = [24, 30, 28, 38, 44, 41, 52, 49, 58, 64, 61, 72];
  const idx = useLoop(4, 1500);

  return (
    <PanelShell title="konta.financeiro" status="Motor + IA">
      <div className="p-5 space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            ["Hoje", "45.000"],
            ["Mês", "1,2M"],
            ["Lucro", "420k"],
            ["Margem", "35%"],
          ].map(([k, v]) => (
            <div
              key={k}
              className="rounded-lg border border-white/[0.07] bg-[#0b1324] p-2.5"
            >
              <p className="font-mono-tech text-[8px] uppercase tracking-[0.12em] text-[#858b94]">
                {k}
              </p>
              <p className="font-display text-sm font-semibold text-[#f3f1eb] mt-1 tabular-nums">
                {v}
              </p>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-white/[0.07] bg-[#0b1324] p-3.5">
          <div className="flex justify-between mb-2.5 font-mono-tech text-[9px] uppercase tracking-[0.14em]">
            <span className="text-[#858b94]">Lucro · Jan–Dez</span>
            <span className="text-[#b89a62]">+18%</span>
          </div>
          <div className="flex items-end gap-1 h-12">
            {bars.map((h, i) => (
              <motion.div
                key={i}
                className="flex-1 rounded-t-sm"
                style={{ background: GOLD }}
                animate={{
                  height: `${h}%`,
                  opacity: i % 3 === idx % 3 ? 1 : 0.55,
                }}
                transition={{ duration: 0.4 }}
              />
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[#b89a62]/30 bg-[#b89a62]/[0.07] p-3.5">
          <p className="font-mono-tech text-[9px] uppercase tracking-[0.16em] text-[#b89a62] mb-1.5">
            Leitura Growy
          </p>
          <p className="text-xs text-[#f3f1eb]/90 leading-relaxed">
            Lucro líquido subiu 14%. CMV a 38%. Mantém o mix de pratos estrela.
          </p>
        </div>
      </div>

      <div className="px-4 py-2.5 border-t border-white/[0.06] bg-[#060a12] flex items-center justify-between font-mono-tech text-[9px] uppercase tracking-[0.14em]">
        <span className="text-[#858b94]">Faturamento é ego</span>
        <span className="text-[#b89a62]">Lucro é rei</span>
      </div>
    </PanelShell>
  );
}

/* STEPS */
const STEPS = [
  {
    id: "karta",
    n: "01",
    tag: "KARTA /  MENU DIGITAL",
    title: "O cliente pede em 3 toques, a cozinha recebe sem ruído.",
    subtitle: "",
    desc: "Menu digital via QR code, sem app para instalar. Pedido organizado em tempo real.",
    bullets: [
      "Pedido em 3 cliques na mesa",
      "Nome + WhatsApp capturados sem fricção",
      "Entra direto no ecrã da cozinha",
    ],
    href: "/entrar",
    Visual: KartaVisual,
  },
  {
    id: "volta",
    n: "02",
    tag: "VOLTA / CRM",
    title: "Cada cliente com histórico e um motivo para voltar.",
    subtitle: "",
    desc: "Guarda visitas, valor acumulado e produto favorito. Desbloqueia recompensa e prepara WhatsApp.",
    bullets: [
      "Meta de fidelização automática (4 visitas/mês)",
      "Mensagem pronta via WhatsApp (wa.me)",
      "Reativação de clientes ocasionais",
    ],
    href: "/entrar",
    Visual: VoltaVisual,
  },
  {
    id: "konta",
    n: "03",
    tag: "KONTA / INTELIGÊNCIA FINANCEIRA",
    title: "Faturamento, custos e margem no mesmo ecrã.",
    subtitle: "",
    desc: "4 indicadores claros, evolução anual e leitura prática. Código calcula; IA explica.",
    bullets: [
      "Faturamento diário, mensal, lucro e margem",
      "Evolução de Janeiro a Dezembro",
      "Recomendação prática sem inventar números",
    ],
    href: "/entrar",
    Visual: KontaVisual,
  },
];

export function SoftwareShowcase() {
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end end"],
  });

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    const next = Math.min(STEPS.length - 1, Math.floor(v * STEPS.length));
    if (next !== active) setActive(next);
  });

  const step = STEPS[active];
  const Visual = step.Visual;

  return (
    <section
      id="sistemas"
      ref={ref}
      className="relative bg-[#070c16] border-y border-white/[0.06]"
      style={{
        height: `calc(100vh + ${(STEPS.length - 1) * SCROLL_PER_STEP_VH}vh)`,
      }}
    >
      <div className="sticky top-0 h-screen flex items-center overflow-hidden">
        <div className="max-w-6xl w-full mx-auto px-5 sm:px-6 grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
          {/* Coluna esquerda: texto + indicador */}
          <div>
            <div className="flex items-center justify-between max-w-md mb-6">

              <span className="font-mono-tech text-[10px] text-[#858b94]">
                0{active + 1} / 03
              </span>
            </div>

            {/* Indicadores de progresso */}
            <div className="flex gap-2 mb-7">
              {STEPS.map((s, i) => (
                <div
                  key={s.id}
                  className={`h-[3px] rounded-full transition-all duration-500 ${
                    i === active ? "w-10 bg-[#b89a62]" : "w-4 bg-white/15"
                  }`}
                />
              ))}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={step.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              >
                <span className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#858b94]">
                  {step.n} · {step.tag}
                </span>
                <h2 className="mt-3 font-display text-2xl sm:text-4xl font-semibold tracking-tight leading-[1.14] text-[#f3f1eb]">
                  {step.title}
                </h2>
                <p className="mt-2.5 text-sm font-medium text-[#b89a62]">
                  {step.subtitle}
                </p>
                <p className="mt-3 text-xs sm:text-sm text-[#858b94] leading-relaxed max-w-md">
                  {step.desc}
                </p>

                <ul className="mt-5 space-y-2">
                  {step.bullets.map((b) => (
                    <li
                      key={b}
                      className="flex items-center gap-2.5 text-xs sm:text-sm text-[#f3f1eb]/80"
                    >
                      <span className="w-3 h-px bg-[#b89a62] shrink-0" />
                      {b}
                    </li>
                  ))}
                </ul>

                <Link
                  href={step.href}
                  className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#b89a62] hover:text-[#d4b77f] transition-colors"
                >
                  Aceder no Growy OS <ArrowRight size={14} />
                </Link>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Coluna direita: visual único em loop */}
          <div className="flex justify-center lg:justify-end">
            <AnimatePresence mode="wait">
              <motion.div
                key={step.id}
                initial={{ opacity: 0, y: 28, scale: 0.97, filter: "blur(6px)" }}
                animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -24, scale: 0.97, filter: "blur(6px)" }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                className="w-full flex justify-center lg:justify-end"
              >
                <Visual />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
