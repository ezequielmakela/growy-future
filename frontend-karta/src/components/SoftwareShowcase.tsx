"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AnimatePresence,
  MotionValue,
  animate,
  motion,
  useMotionValueEvent,
  useScroll,
  useTransform,
} from "framer-motion";
import { ArrowRight, Check } from "lucide-react";

const GOLD = "#b89a62";
const NAVY = "#101b30";
const SCROLL_PER_STEP = 70; // em svh
const EASE = [0.22, 1, 0.36, 1] as const;

function useLoop(length: number, ms: number) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % length), ms);
    return () => clearInterval(t);
  }, [length, ms]);
  return i;
}

/* 01 — KARTA */
function KartaVisual() {
  const phase = useLoop(6, 1100);
  const sent = phase >= 2;
  const ticket = phase >= 3;

  return (
    <div className="flex h-full flex-col justify-center gap-4 sm:gap-6">
      <div className="flex items-center gap-4">
        <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full sm:h-20 sm:w-20">
          <Image
            src="https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=200&q=80"
            alt="Petite Burger"
            fill
            unoptimized
            className="object-cover"
          />
        </div>
        <div className="flex-1">
          <p className="font-display text-lg font-semibold text-[#f3f1eb] sm:text-2xl">
            Petite Burger
          </p>
          <p className="text-sm text-white/55">Mesa 04</p>
        </div>
        <p className="font-display text-base font-semibold tabular-nums text-[#b89a62] sm:text-xl">
          6.500 Kz
        </p>
      </div>

      <motion.div
        aria-hidden
        className="flex h-12 items-center justify-center gap-2 rounded-xl text-[15px] font-semibold sm:h-14"
        animate={{
          scale: phase === 1 ? 0.96 : 1,
          backgroundColor: sent ? "rgba(184,154,98,0.14)" : GOLD,
          color: sent ? GOLD : NAVY,
        }}
        transition={{ duration: 0.25 }}
      >
        {sent ? (
          <>
            <Check size={16} strokeWidth={3} /> Pedido enviado
          </>
        ) : (
          <>
            Pedir agora <ArrowRight size={16} />
          </>
        )}
      </motion.div>

      <div className="h-[92px] sm:h-[108px]">
        <AnimatePresence>
          {ticket && (
            <motion.div
              initial={{ opacity: 0, y: -16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.45, ease: EASE }}
              className="flex h-full flex-col justify-center gap-2 rounded-xl bg-[#f3f1eb] px-5 text-[#101b30]"
            >
              <div className="flex items-center justify-between">
                <span className="font-display text-base font-semibold sm:text-lg">
                  Cozinha
                </span>
                <span className="text-sm font-semibold">
                  {phase >= 4 ? "Em preparo" : "Novo pedido"}
                </span>
              </div>
              <p className="text-sm text-[#101b30]/65">
                1× Petite Burger + Batata
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* 02 — VOLTA */
function VoltaVisual() {
  const phase = useLoop(7, 1000);
  const visits = Math.min(phase + 1, 4);
  const sent = phase >= 4;

  return (
    <div className="flex h-full flex-col justify-center gap-5 sm:gap-8">
      <div>
        <p className="text-sm text-white/55">Maria S. · Cliente #104</p>
        <div className="mt-1 flex items-baseline gap-3">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={visits}
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -20, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="font-display text-[88px] font-semibold leading-none tabular-nums text-[#f3f1eb] sm:text-[140px]"
            >
              {visits}
            </motion.span>
          </AnimatePresence>
          <span className="text-lg text-white/45 sm:text-2xl">de 4 visitas</span>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-1.5">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="h-1.5 overflow-hidden rounded-full bg-white/10">
            <motion.div
              className="h-full origin-left bg-[#b89a62]"
              initial={false}
              animate={{ scaleX: n <= visits ? 1 : 0 }}
              transition={{ duration: 0.5, ease: EASE }}
            />
          </div>
        ))}
      </div>

      <div className="h-[72px]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={sent ? "msg" : "wait"}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            {sent ? (
              <div className="w-fit max-w-full rounded-2xl rounded-bl-sm bg-[#f3f1eb] px-4 py-3 text-[#101b30]">
                <p className="text-sm font-medium">
                  Volta esta semana: o teu café é nosso.
                </p>
                <p className="mt-0.5 text-xs text-[#101b30]/50">
                  Enviado via WhatsApp
                </p>
              </div>
            ) : (
              <p className="pt-3 text-sm text-white/55">
                {visits === 4
                  ? "Recompensa desbloqueada"
                  : `Faltam ${4 - visits} para a recompensa`}
              </p>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

/* 03 — KONTA */
const MONTHS = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
const PROFIT = [196, 214, 205, 248, 270, 262, 310, 298, 346, 372, 355, 420];
const fmt = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

function AnimatedNumber({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const prev = useRef(value);

  useEffect(() => {
    const controls = animate(prev.current, value, {
      duration: 0.5,
      ease: EASE,
      onUpdate: (v) => {
        prev.current = v;
        if (ref.current) ref.current.textContent = fmt(Math.round(v));
      },
    });
    return () => controls.stop();
  }, [value]);

  return <span ref={ref} />;
}

function KontaVisual() {
  const idx = useLoop(PROFIT.length, 800);

  return (
    <div className="flex h-full flex-col justify-center gap-4 sm:gap-7">
      <div>
        <p className="text-sm text-white/55">Lucro líquido</p>
        <p className="mt-1 font-display text-[44px] font-semibold leading-none tracking-tight tabular-nums text-[#f3f1eb] sm:text-7xl">
          <AnimatedNumber value={PROFIT[idx] * 1000} />
          <span className="ml-2 text-lg text-white/40 sm:text-2xl">Kz</span>
        </p>
      </div>

      <div>
        <div className="flex h-24 items-end gap-1.5 sm:h-40">
          {PROFIT.map((v, i) => (
            <motion.div
              key={i}
              className="flex-1 rounded-sm"
              style={{ height: `${(v / 420) * 100}%` }}
              animate={{
                backgroundColor: i === idx ? GOLD : "rgba(255,255,255,0.09)",
              }}
              transition={{ duration: 0.3 }}
            />
          ))}
        </div>
        <div className="mt-2 flex gap-1.5">
          {MONTHS.map((m, i) => (
            <span
              key={i}
              className={`flex-1 text-center text-[11px] ${
                i === idx ? "text-[#b89a62]" : "text-white/35"
              }`}
            >
              {m}
            </span>
          ))}
        </div>
      </div>

      <div className="flex justify-between">
        {[
          ["Faturamento", "1,2M"],
          ["Margem", "35%"],
          ["CMV", "38%"],
        ].map(([k, v]) => (
          <div key={k}>
            <p className="text-xs text-white/50">{k}</p>
            <p className="font-display text-xl font-semibold text-[#f3f1eb] sm:text-2xl">
              {v}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

/* STEPS */
const STEPS = [
  {
    id: "karta",
    name: "Karta",
    tag: "Menu digital",
    title: "O cliente pede em 3 toques, a cozinha recebe sem ruído.",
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
    name: "Volta",
    tag: "CRM",
    title: "Cada cliente com histórico e um motivo para voltar.",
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
    name: "Konta",
    tag: "Inteligência financeira",
    title: "Faturamento, custos e margem no mesmo ecrã.",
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

function Segment({ i, progress }: { i: number; progress: MotionValue<number> }) {
  const scaleX = useTransform(
    progress,
    [i / STEPS.length, (i + 1) / STEPS.length],
    [0, 1]
  );
  return (
    <div className="h-0.5 flex-1 bg-white/10">
      <motion.div className="h-full origin-left bg-[#b89a62]" style={{ scaleX }} />
    </div>
  );
}

export function SoftwareShowcase() {
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end end"],
  });

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    setActive(Math.min(STEPS.length - 1, Math.floor(v * STEPS.length)));
  });

  const step = STEPS[active];
  const Visual = step.Visual;

  return (
    <section
      id="sistemas"
      ref={ref}
      className="relative bg-[#070c16]"
      style={{ height: `${100 + (STEPS.length - 1) * SCROLL_PER_STEP}svh` }}
    >
      <div className="sticky top-0 flex h-[100svh] items-center overflow-hidden pt-16">
        <div className="mx-auto w-full max-w-6xl px-6">
          <div className="mb-6 flex gap-2 sm:mb-12">
            {STEPS.map((s, i) => (
              <Segment key={s.id} i={i} progress={scrollYProgress} />
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={step.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.35, ease: EASE }}
              className="grid items-center gap-6 lg:grid-cols-2 lg:gap-24"
            >
              <div>
                <p className="text-sm font-medium text-[#b89a62] sm:text-base">
                  {step.tag}
                </p>
                <h2 className="mt-1 whitespace-nowrap font-display text-6xl font-semibold leading-none tracking-[-0.04em] text-[#f3f1eb] sm:text-8xl">
                  {step.name}
                </h2>
                <p className="mt-3 max-w-md text-balance text-lg leading-snug text-[#f3f1eb]/85 sm:mt-6 sm:text-2xl [@media(max-height:640px)]:hidden">
                  {step.title}
                </p>

                <div className="hidden lg:block">
                  <p className="mt-4 max-w-md text-base leading-relaxed text-white/60">
                    {step.desc}
                  </p>
                  <ul className="mt-6 space-y-2.5">
                    {step.bullets.map((b) => (
                      <li key={b} className="flex items-center gap-3 text-base text-[#f3f1eb]/85">
                        <span className="h-px w-4 shrink-0 bg-[#b89a62]" />
                        {b}
                      </li>
                    ))}
                  </ul>
                  <Link
                    href={step.href}
                    className="mt-8 inline-flex items-center gap-2 text-base font-semibold text-[#b89a62] transition-colors hover:text-[#d4b77f]"
                  >
                    Aceder no Growy OS <ArrowRight size={16} />
                  </Link>
                </div>
              </div>

              <div className="mx-auto h-[290px] w-full max-w-md sm:h-[420px]">
                <Visual />
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
