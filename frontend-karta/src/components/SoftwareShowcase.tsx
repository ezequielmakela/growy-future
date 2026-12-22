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
  useSpring,
  useTransform,
} from "framer-motion";
import { ArrowRight, Check } from "lucide-react";
import { Words } from "@/components/Motion";

const GOLD = "#b89a62";
const NAVY = "#101b30";
const CREAM = "#f3f1eb";
const EASE = [0.22, 1, 0.36, 1] as const;

const SCROLL_PER_STEP = 70; // em svh: maior = troca mais lenta

function useLoop(length: number, ms: number) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % length), ms);
    return () => clearInterval(t);
  }, [length, ms]);
  return i;
}

/* 01: pedido */
const STATUS = ["Enviado", "Na cozinha", "Em preparo"];

function KartaVisual() {
  const phase = useLoop(7, 900); // 0 parado, 1 toque, 2-4 estados, 5-6 pausa
  const sent = phase >= 2;
  const status = Math.min(phase - 2, 2);

  return (
    <div className="flex w-full flex-col items-center">
      <motion.div
        className="relative h-[92px] w-[92px] overflow-hidden rounded-full shadow-[0_24px_50px_-12px_rgba(184,154,98,0.45)] md:h-28 md:w-28"
        animate={{ rotate: sent ? 8 : 0, scale: phase === 1 ? 0.95 : 1 }}
        transition={{ duration: 0.8, ease: EASE }}
      >
        <Image
          src="https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=300&q=80"
          alt="Petite Burger"
          fill
          unoptimized
          className="object-cover"
        />
      </motion.div>

      <p className="mt-4 font-display text-xl font-semibold tracking-tight text-[#f3f1eb]">
        Big Burger
      </p>
      <p className="text-sm text-white/45">Mesa 04 | 5.500 Kz</p>

      <motion.div
        aria-hidden
        className="mt-4 flex h-11 items-center justify-center gap-2 overflow-hidden rounded-full text-sm font-semibold"
        animate={{
          width: sent ? 180 : 140,
          scale: phase === 1 ? 0.93 : 1,
          backgroundColor: sent ? "rgba(184,154,98,0.14)" : GOLD,
          color: sent ? GOLD : NAVY,
        }}
        transition={{ duration: 0.45, ease: EASE }}
      >
        {sent ? (
          <>
            <Check size={15} strokeWidth={3} /> Pedido enviado
          </>
        ) : (
          "Pedir agora"
        )}
      </motion.div>

      <div className="relative mt-6 w-full max-w-[300px]">
        <div className="absolute inset-x-1 top-[3.5px] h-px bg-white/10">
          <motion.div
            className="h-px bg-[#b89a62]"
            animate={{ width: `${Math.max(status, 0) * 50}%` }}
            transition={{ duration: 0.7, ease: EASE }}
          />
        </div>
        <div className="relative flex justify-between">
          {STATUS.map((label, i) => (
            <div
              key={label}
              className={`flex w-20 flex-col gap-2.5 ${
                i === 0 ? "items-start" : i === 1 ? "items-center" : "items-end"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full transition-all duration-500 ${
                  i <= status
                    ? "bg-[#b89a62] shadow-[0_0_12px_#b89a62]"
                    : "bg-[#2a3142]"
                }`}
              />
              <span
                className={`text-xs transition-colors duration-500 ${
                  i <= status ? "text-[#f3f1eb]" : "text-white/30"
                }`}
              >
                {label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* 02: fidelização */
const RING = 2 * Math.PI * 90;
const SEG = RING / 4;

function VoltaVisual() {
  const phase = useLoop(8, 850);
  const visits = Math.min(phase + 1, 4);
  const sent = phase >= 4;

  return (
    <div className="flex w-full flex-col items-center">
      <div className="relative h-[176px] w-[176px] md:h-[216px] md:w-[216px]">
        <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90" aria-hidden>
          {[0, 1, 2, 3].map((i) => (
            <circle
              key={i}
              cx={100}
              cy={100}
              r={90}
              fill="none"
              strokeWidth={5}
              strokeLinecap="round"
              strokeDasharray={`${SEG - 16} ${RING - SEG + 16}`}
              strokeDashoffset={-(i * SEG + 8)}
              className="transition-[stroke] duration-500"
              stroke={i < visits ? GOLD : "rgba(255,255,255,0.08)"}
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={visits}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.18 }}
              className="font-display text-6xl font-semibold leading-none tabular-nums text-[#f3f1eb] md:text-7xl"
            >
              {visits}
            </motion.span>
          </AnimatePresence>
          <span className="mt-1 text-sm text-white/45">de 4 visitas</span>
        </div>
      </div>

      <div className="mt-6 flex h-[72px] w-full items-center justify-center">
        <AnimatePresence mode="wait" initial={false}>
          {sent ? (
            <motion.div
              key="msg"
              initial={{ opacity: 0, y: 16, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ type: "spring", stiffness: 260, damping: 22 }}
              className="rounded-[20px] rounded-bl-[4px] bg-[#f3f1eb] px-4 py-3 text-[#101b30]"
            >
              <p className="text-sm font-medium">O teu café hoje é por nossa conta.</p>
              <p className="mt-0.5 text-[11px] text-[#101b30]/50">
                Enviado no WhatsApp
              </p>
            </motion.div>
          ) : (
            <motion.p
              key="wait"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-sm text-white/35"
            >
              Maria, cliente da mesa 04
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* 03: lucro */
const MONTHS = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
const PROFIT = [196, 214, 205, 248, 270, 262, 310, 298, 346, 372, 355, 420]; // milhares
const W = 340;
const H = 100;
const LO = Math.min(...PROFIT) - 20;
const HI = Math.max(...PROFIT);
const PTS = PROFIT.map((v, i) => ({
  x: 6 + (i * (W - 12)) / (PROFIT.length - 1),
  y: 10 + (1 - (v - LO) / (HI - LO)) * (H - 20),
}));
const LINE = PTS.reduce((d, p, i) => {
  if (i === 0) return `M${p.x},${p.y}`;
  const prev = PTS[i - 1];
  const mx = (prev.x + p.x) / 2;
  return `${d} C${mx},${prev.y} ${mx},${p.y} ${p.x},${p.y}`;
}, "");

const fmt = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

function AnimatedNumber({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const prev = useRef(value);

  useEffect(() => {
    const controls = animate(prev.current, value, {
      duration: 0.6,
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
  const i = useLoop(PROFIT.length, 800);
  const p = PTS[i];

  return (
    <div className="flex w-full flex-col items-center">
      <p className="text-sm text-white/45">Lucro em {MONTHS[i]}</p>
      <p className="mt-2 flex items-baseline gap-2 font-display text-5xl font-semibold leading-none tracking-tight tabular-nums text-[#f3f1eb] md:text-6xl">
        <AnimatedNumber value={PROFIT[i] * 1000} />
        <span className="text-base font-medium text-white/35">Kz</span>
      </p>

      <svg viewBox={`0 0 ${W} ${H}`} className="mt-6 w-full overflow-visible" aria-hidden>
        <defs>
          <linearGradient id="konta-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={GOLD} stopOpacity="0.28" />
            <stop offset="100%" stopColor={GOLD} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={`${LINE} L${W - 6},${H} L6,${H} Z`} fill="url(#konta-fill)" />
        <motion.path
          d={LINE}
          fill="none"
          stroke={GOLD}
          strokeWidth={2}
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.4, ease: EASE }}
        />
        <motion.g
          initial={false}
          animate={{ x: p.x, y: p.y }}
          transition={{ type: "spring", stiffness: 180, damping: 24 }}
        >
          <circle r={11} fill={GOLD} fillOpacity={0.18} />
          <circle r={4} fill={CREAM} />
        </motion.g>
      </svg>

      <div className="mt-6 flex gap-10 text-center">
        {[
          ["35%", "margem"],
          ["38%", "custo dos pratos"],
        ].map(([value, label]) => (
          <div key={label}>
            <p className="font-display text-2xl font-semibold text-[#f3f1eb]">{value}</p>
            <p className="text-xs text-white/40">{label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/* passos: título numa linha, frase curta */
const STEPS = [
  {
    id: "karta",
    title: "Pedidos sem ruído.",
    line: "O cliente pede, a cozinha recebe.",
    href: "/entrar",
    Visual: KartaVisual,
  },
  {
    id: "volta",
    title: "Clientes que voltam.",
    line: "Fidelização automática no WhatsApp.",
    href: "/entrar",
    Visual: VoltaVisual,
  },
  {
    id: "konta",
    title: "Lucro à vista.",
    line: "Margem e custos num só ecrã.",
    href: "/entrar",
    Visual: KontaVisual,
  },
];

/* barra que enche com o scroll */
function Segment({ progress, index }: { progress: MotionValue<number>; index: number }) {
  const scaleX = useTransform(
    progress,
    [index / STEPS.length, (index + 1) / STEPS.length],
    [0, 1]
  );
  return (
    <span className="h-[2px] w-10 overflow-hidden rounded-full bg-white/10">
      <motion.span className="block h-full origin-left bg-[#b89a62]" style={{ scaleX }} />
    </span>
  );
}

export function SoftwareShowcase() {
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end end"],
  });
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30, restDelta: 0.001 });

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    setActive(Math.max(0, Math.min(STEPS.length - 1, Math.floor(v * STEPS.length))));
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
      <div className="sticky top-0 flex h-[100svh] flex-col justify-center overflow-hidden px-6 pb-6 pt-20">
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-[62%] h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(184,154,98,0.10),transparent)] md:h-[680px] md:w-[680px]"
        />

        <div className="relative mx-auto flex w-full max-w-3xl flex-col">
          <AnimatePresence mode="wait">
            <motion.div
              key={step.id}
              initial={{ opacity: 0, y: 14, filter: "blur(6px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -10, filter: "blur(6px)" }}
              transition={{ duration: 0.35, ease: EASE }}
              className="md:text-center"
            >
              <h2 className="whitespace-nowrap font-display text-[clamp(1.75rem,8vw,3.5rem)] font-semibold leading-tight tracking-[-0.03em] text-[#f3f1eb]">
                <Words text={step.title} />
              </h2>
              <p className="mt-2 text-base text-[#858b94] md:text-lg">
                <Words text={step.line} delay={0.15} />
              </p>
            </motion.div>
          </AnimatePresence>

          {/* altura fixa: nada salta quando a cena muda */}
          <div className="mx-auto mt-8 flex h-[300px] w-full max-w-[340px] items-center justify-center md:h-[360px] md:max-w-[420px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={step.id}
                initial={{ opacity: 0, scale: 0.96, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.98, y: -16 }}
                transition={{ duration: 0.4, ease: EASE }}
                className="flex w-full justify-center"
              >
                <Visual />
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="mt-6 flex items-center justify-between md:flex-col md:gap-5">
            <div className="flex gap-2">
              {STEPS.map((s, i) => (
                <Segment key={s.id} progress={progress} index={i} />
              ))}
            </div>
            <Link
              href={step.href}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#b89a62] transition-colors hover:text-[#d4b77f]"
            >
              Experimentar <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
