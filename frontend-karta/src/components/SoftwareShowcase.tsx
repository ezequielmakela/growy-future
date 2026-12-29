"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
  useTransform,
} from "framer-motion";
import { ArrowRight, Check } from "lucide-react";

const EASE = [0.22, 1, 0.36, 1] as const;

function KartaStage() {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setStep((s) => (s + 1) % 3), 1500);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="flex flex-col items-center text-center">
      <div className="relative h-28 w-28 overflow-hidden rounded-full border-4 border-[#101C30]/10 bg-[#F3F1EB] shadow-sm">
        <Image
          src="https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=400&q=80"
          alt="Big Burger"
          fill
          unoptimized
          sizes="112px"
          className="object-cover"
        />
      </div>

      <p className="mt-4 font-display text-[20px] font-semibold text-[#101C30]">
        Big Burger
      </p>
      <p className="mt-0.5 text-[13px] text-[#8B9099]">
        Mesa 04 · 5 500 Kz
      </p>

      <div
        style={{ backgroundColor: "#A27B55", color: "#101C30" }}
        className="mt-5 inline-flex h-10 items-center justify-center rounded-full px-6 text-[13px] font-semibold"
      >
        {step >= 2 ? (
          <span className="inline-flex items-center gap-1.5">
            <Check size={14} strokeWidth={2.5} /> Enviado para a cozinha
          </span>
        ) : (
          "Pedir agora"
        )}
      </div>

      <div className="mt-7 w-full max-w-[260px]">
        <div className="relative h-px w-full bg-[#101C30]/15">
          <motion.div
            className="h-px bg-[#A27B55]"
            animate={{ width: `${(step / 2) * 100}%` }}
            transition={{ duration: 0.5, ease: EASE }}
          />
        </div>
        <div className="mt-2.5 flex justify-between text-[10.5px]">
          {["Enviado", "Na cozinha", "Em preparo"].map((label, i) => (
            <span
              key={label}
              className={
                i <= step
                  ? "font-medium text-[#101C30]"
                  : "text-[#8B9099]"
              }
            >
              {label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function KdsStage() {
  const [phase, setPhase] = useState(0);
  const phases = [
    { label: "Recebido", time: "00:05", detail: "Mesa 04 · Big Burger + Refri" },
    { label: "Em preparo", time: "02:10", detail: "Mesa 04 · Big Burger + Refri" },
    { label: "Pronto", time: "04:35", detail: "Mesa 04 · Chamar empregado" },
    { label: "Pago", time: "05:02", detail: "Mesa 04 · 6 700 Kz liquidado" },
  ];

  useEffect(() => {
    const id = setInterval(() => setPhase((p) => (p + 1) % phases.length), 1400);
    return () => clearInterval(id);
  }, [phases.length]);

  const current = phases[phase];

  return (
    <div className="flex flex-col items-center text-center">
      <div className="w-full max-w-[300px] rounded-2xl border border-[#101C30]/10 bg-white p-5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8B9099]">
          KDS · Mesa 04
        </p>
        <p className="mt-2 font-display text-[22px] font-semibold text-[#101C30]">
          {current.label}
        </p>
        <p className="mt-1 text-[13px] text-[#5E636B]">{current.detail}</p>

        <div className="mt-5 grid grid-cols-4 gap-1.5">
          {phases.map((p, i) => (
            <div
              key={p.label}
              className={`h-1.5 rounded-full transition-colors duration-300 ${
                i <= phase ? "bg-[#A27B55]" : "bg-[#101C30]/10"
              }`}
            />
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-[#101C30]/08 pt-3 text-[11px] text-[#8B9099]">
          <span>Sem gritaria</span>
          <span className="font-mono text-[#101C30]">{current.time}</span>
        </div>
      </div>
    </div>
  );
}

function VoltaKontaStage() {
  const [visits, setVisits] = useState(4);

  useEffect(() => {
    const id = setInterval(() => setVisits((v) => (v === 4 ? 1 : v + 1)), 1600);
    return () => clearInterval(id);
  }, []);

  const pct = (visits / 4) * 100;
  const radius = 52;
  const circ = 2 * Math.PI * radius;

  return (
    <div className="flex flex-col items-center text-center">
      <div className="relative flex h-36 w-36 items-center justify-center">
        <svg className="h-full w-full -rotate-90" viewBox="0 0 120 120">
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke="rgba(16,28,48,0.08)"
            strokeWidth="4"
          />
          <motion.circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke="#A27B55"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={circ}
            animate={{ strokeDashoffset: circ - (pct / 100) * circ }}
            transition={{ duration: 0.5, ease: EASE }}
          />
        </svg>
        <div className="absolute text-center">
          <p className="font-display text-3xl font-semibold text-[#101C30]">
            {visits}
          </p>
          <p className="text-[11px] text-[#8B9099]">de 4 visitas</p>
        </div>
      </div>

      <div className="mt-4 w-full max-w-[270px] rounded-2xl bg-white px-4 py-3 text-left shadow-[0_8px_24px_-18px_rgba(16,28,48,0.18)] border border-[#101C30]/08">
        <p className="text-[13px] font-semibold text-[#101C30]">
          O teu café hoje é por nossa conta.
        </p>
        <p className="mt-0.5 text-[11px] text-[#8B9099]">
          Enviado no WhatsApp
        </p>
      </div>
    </div>
  );
}

const STEPS = [
  {
    num: "01",
    title: "Pedidos sem ruído.",
    subtitle: "O cliente pede, a cozinha recebe. Três toques na mesa.",
    Stage: KartaStage,
  },
  {
    num: "02",
    title: "Cozinha em ritmo.",
    subtitle: "Recebido, em preparo, pronto, pago. Sem erros nem desperdício.",
    Stage: KdsStage,
  },
  {
    num: "03",
    title: "Clientes que voltam.",
    subtitle: "Fidelização automática no WhatsApp e margem real por prato.",
    Stage: VoltaKontaStage,
  },
];

function ProgressSegment({
  progress,
  index,
}: {
  progress: ReturnType<typeof useScroll>["scrollYProgress"];
  index: number;
}) {
  const scaleX = useTransform(
    progress,
    [index / STEPS.length, (index + 1) / STEPS.length],
    [0, 1]
  );
  return (
    <span className="h-[2.5px] w-9 overflow-hidden rounded-full bg-[#101C30]/12">
      <motion.span
        className="block h-full origin-left bg-[#A27B55]"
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

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    const idx = Math.min(
      STEPS.length - 1,
      Math.max(0, Math.floor(v * STEPS.length))
    );
    if (idx !== active) setActive(idx);
  });

  const step = STEPS[active];
  const Stage = step.Stage;

  return (
    <section
      id="sistemas"
      ref={ref}
      className="relative bg-[#EAE8E1] text-[#101C30]"
      style={{ height: `${STEPS.length * 100}svh` }}
    >
      <div className="sticky top-0 flex h-[100svh] flex-col items-center justify-center overflow-hidden px-5 pt-12">
        <div className="mx-auto flex w-full max-w-[680px] flex-col items-center text-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={step.num}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3, ease: EASE }}
              className="flex flex-col items-center"
            >
              <h2 className="font-display text-[28px] font-semibold leading-tight tracking-[-0.03em] text-[#101C30] sm:text-[40px]">
                {step.title}
              </h2>
              <p className="mt-2 max-w-[440px] text-[14px] text-[#5E636B] sm:text-[15px]">
                {step.subtitle}
              </p>

              <div className="mt-8 flex min-h-[240px] w-full items-center justify-center">
                <Stage />
              </div>
            </motion.div>
          </AnimatePresence>

          <div className="mt-6 flex flex-col items-center gap-4">
            <div className="flex items-center gap-1.5">
              {STEPS.map((s, i) => (
                <ProgressSegment
                  key={s.num}
                  progress={scrollYProgress}
                  index={i}
                />
              ))}
            </div>

            <Link
              href="/registar"
              className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#101C30] transition-colors hover:text-[#A27B55]"
            >
              Falar com especialista <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
