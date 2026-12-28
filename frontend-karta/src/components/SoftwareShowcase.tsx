"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AnimatePresence,
  MotionValue,
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { ArrowRight, Check } from "lucide-react";
import { Words } from "@/components/Motion";

const BRONZE = "#A27B55";
const TINTA = "#101C30";
const MARFIM = "#F3F1EB";
const CINZA = "#8B9099";
const EASE = [0.22, 1, 0.36, 1] as const;
const SCROLL_PER_STEP = 70;

function useLoop(length: number, ms: number) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % length), ms);
    return () => clearInterval(t);
  }, [length, ms]);
  return i;
}

/* 01 — Karta */
const STATUS = ["Enviado", "Na cozinha", "Em preparo"];

function KartaVisual() {
  const phase = useLoop(7, 950);
  const sent = phase >= 2;
  const status = Math.min(phase - 2, 2);

  return (
    <div className="flex w-full flex-col items-center">
      <div className="relative w-[240px] rounded-[28px] border border-marfim/10 bg-[#0D1A2E] p-3 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.9)]">
        <div className="flex items-center justify-between px-1 pb-2">
          <span className="text-[9px] uppercase tracking-[0.16em] text-cinza">Teu restaurante</span>
          <span className="text-[9px] text-cinza">Mesa 04</span>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-marfim/[0.06] bg-tinta">
          <div className="relative h-28 w-full">
            <Image
              src="https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=400&q=80"
              alt="Big Burger"
              fill
              unoptimized
              sizes="240px"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-tinta via-transparent to-transparent" />
          </div>
          <div className="p-3">
            <p className="font-display text-sm font-semibold text-marfim">Big Burger</p>
            <p className="text-[11px] text-cinza">5 500 Kz | 3 toques</p>
          </div>
        </div>

        <motion.div
          aria-hidden
          className="mt-3 flex h-10 items-center justify-center gap-2 rounded-full text-[12px] font-semibold"
          animate={{
            backgroundColor: sent ? "rgba(162,123,85,0.15)" : BRONZE,
            color: sent ? BRONZE : TINTA,
          }}
          transition={{ duration: 0.4, ease: EASE }}
        >
          {sent ? (
            <>
              <Check size={14} strokeWidth={3} /> Pedido enviado
            </>
          ) : (
            "Pedir agora"
          )}
        </motion.div>

        <div className="relative mt-5">
          <div className="absolute inset-x-2 top-[3.5px] h-px bg-cinza/20">
            <motion.div
              className="h-px bg-bronze"
              animate={{ width: `${Math.max(status, 0) * 50}%` }}
              transition={{ duration: 0.7, ease: EASE }}
            />
          </div>
          <div className="relative flex justify-between">
            {STATUS.map((label, i) => (
              <div key={label} className="flex w-16 flex-col gap-2 items-center">
                <span
                  className={`h-2 w-2 rounded-full transition-all duration-500 ${
                    i <= status ? "bg-bronze" : "bg-cinza/25"
                  }`}
                />
                <span
                  className={`text-[9.5px] transition-colors duration-500 ${
                    i <= status ? "text-marfim" : "text-cinza/60"
                  }`}
                >
                  {label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* 02 — Cozinha */
function CozinhaVisual() {
  const active = useLoop(4, 1100);
  const cols = ["Recebido", "Preparo", "Pronto", "Pago"];
  const orders = [
    { code: "GRW-8A2F", mesa: "04", total: "12 500 Kz" },
    { code: "GRW-7C1D", mesa: "02", total: "6 500 Kz" },
  ];

  return (
    <div className="w-full max-w-[360px] rounded-2xl border border-marfim/10 bg-[#0D1A2E] p-3 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.9)]">
      <div className="grid grid-cols-4 gap-1.5">
        {cols.map((c, i) => (
          <div
            key={c}
            className={`rounded-lg border px-2 py-1.5 text-center text-[9px] font-semibold uppercase tracking-[0.08em] transition-colors ${
              i === active
                ? "border-bronze/50 bg-bronze/10 text-bronze"
                : "border-marfim/[0.06] bg-tinta/60 text-cinza"
            }`}
          >
            {c}
          </div>
        ))}
      </div>

      <div className="mt-3 space-y-2">
        {orders.map((o, i) => (
          <div
            key={o.code}
            className={`rounded-xl border p-3 transition-all duration-500 ${
              i === 0 && active >= 1
                ? "border-bronze/30 bg-bronze/[0.06]"
                : "border-marfim/[0.06] bg-tinta/60"
            }`}
          >
            <div className="flex items-center justify-between">
              <p className="font-display text-sm font-semibold text-marfim">
                Mesa {o.mesa}
              </p>
              <p className="font-mono text-[9px] text-cinza">{o.code}</p>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[10px] text-cinza">
              <span>1× Big Burger · 1× Refrigerante</span>
              <span className="text-marfim/80">{o.total}</span>
            </div>
            {i === 0 && (
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-marfim/[0.06]">
                <motion.div
                  className="h-full rounded-full bg-bronze"
                  animate={{ width: `${Math.min(100, (active / 3) * 100)}%` }}
                  transition={{ duration: 0.6, ease: EASE }}
                />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/* 03 — Gerência */
function GerenciaVisual() {
  const bars = [34, 58, 42, 76, 60, 88, 72];
  const idx = useLoop(bars.length, 900);

  return (
    <div className="w-full max-w-[360px] rounded-2xl border border-marfim/10 bg-[#0D1A2E] p-4 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.9)]">
      <p className="text-[10px] uppercase tracking-[0.14em] text-cinza">Faturamento hoje</p>
      <p className="mt-1 font-display text-3xl font-semibold leading-none tabular-nums text-marfim">
        453 900 <span className="text-xs font-normal text-cinza">Kz</span>
      </p>
      <p className="mt-1.5 text-[11px] text-bronze">▲ 9% vs. ontem</p>

      <div className="mt-4 flex h-20 items-end gap-1.5">
        {bars.map((h, i) => (
          <div
            key={i}
            className="flex-1 rounded-t-sm bg-bronze/70 transition-opacity duration-300"
            style={{
              height: `${h}%`,
              opacity: i === idx ? 1 : 0.55,
            }}
          />
        ))}
      </div>

      <div className="mt-4 space-y-1.5">
        {[
          ["Big Burger", "12×"],
          ["Pizza Margherita", "8×"],
          ["Refrigerante", "7×"],
        ].map(([name, count]) => (
          <div key={name} className="flex items-center justify-between text-[11px]">
            <span className="text-marfim/85">{name}</span>
            <span className="text-cinza">{count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

const STEPS = [
  {
    id: "karta",
    title: "O cliente pede em três toques.",
    line: "Menu no telemóvel pelo QR da mesa, sem app.",
    Visual: KartaVisual,
  },
  {
    id: "cozinha",
    title: "A cozinha recebe em tempo real.",
    line: "Recebido, em preparo, pronto, pago.",
    Visual: CozinhaVisual,
  },
  {
    id: "gerencia",
    title: "O dono vê a operação num só ecrã.",
    line: "Faturamento, pedidos, top pratos e margem.",
    Visual: GerenciaVisual,
  },
];

function Segment({
  progress,
  index,
}: {
  progress: MotionValue<number>;
  index: number;
}) {
  const scaleX = useTransform(
    progress,
    [index / STEPS.length, (index + 1) / STEPS.length],
    [0, 1]
  );
  return (
    <span className="h-[2px] w-10 overflow-hidden rounded-full bg-cinza/20">
      <motion.span
        className="block h-full origin-left bg-bronze"
        style={{ scaleX }}
      />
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
  const progress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 30,
    restDelta: 0.001,
  });

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    setActive(
      Math.max(0, Math.min(STEPS.length - 1, Math.floor(v * STEPS.length)))
    );
  });

  const step = STEPS[active];
  const Visual = step.Visual;

  return (
    <section
      id="sistemas"
      ref={ref}
      className="relative bg-tinta-2 text-marfim"
      style={{ height: `${100 + (STEPS.length - 1) * SCROLL_PER_STEP}svh` }}
    >
      <div className="sticky top-0 flex h-[100svh] flex-col justify-center overflow-hidden px-5 pb-6 pt-24 sm:px-6">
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
              <h2 className="font-display text-[clamp(1.6rem,6vw,3rem)] font-semibold leading-tight tracking-[-0.03em] text-marfim">
                <Words text={step.title} />
              </h2>
              <p className="mt-2 text-sm text-cinza md:text-base">
                <Words text={step.line} delay={0.15} />
              </p>
            </motion.div>
          </AnimatePresence>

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

          <div className="mt-6 flex items-center justify-between md:flex-col md:gap-4">
            <div className="flex gap-2">
              {STEPS.map((s, i) => (
                <Segment key={s.id} progress={progress} index={i} />
              ))}
            </div>
            <Link
              href="/registar"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-bronze transition-colors hover:text-[#b38a62]"
            >
              Experimentar <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
