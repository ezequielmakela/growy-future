"use client";

import { useEffect, useState, type PointerEvent, type ReactNode } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";

export const EASE = [0.32, 0.72, 0, 1] as const;

export interface Act {
  label: string;
  title: string;
  accent: string;
  note: string;
  scene: ReactNode;
}

/* o relógio de uma cena: conta 0, 1, 2... enquanto ela está no ecrã */
export function useBeat(ms: number) {
  const reduce = useReducedMotion();
  const [beat, setBeat] = useState(0);
  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setBeat((b) => b + 1), ms);
    return () => clearInterval(t);
  }, [ms, reduce]);
  return reduce ? 99 : beat;
}

const DURATION = 7000;

/*
 * O palco da direita: cenas em ciclo, que se podem escolher, e que acompanham o rato.
 * Fundo azul tinta com luz e uma grelha em perspectiva.
 */
export function Stage({ acts }: { acts: Act[] }) {
  const [index, setIndex] = useState(0);
  const reduce = useReducedMotion();
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const rotateY = useSpring(useTransform(px, [-0.5, 0.5], [-7, 7]), { stiffness: 90, damping: 18 });
  const rotateX = useSpring(useTransform(py, [-0.5, 0.5], [5, -5]), { stiffness: 90, damping: 18 });
  const glowX = useSpring(useTransform(px, [-0.5, 0.5], [-90, 90]), { stiffness: 60, damping: 20 });

  useEffect(() => {
    if (reduce) return;
    const t = setTimeout(() => setIndex((i) => (i + 1) % acts.length), DURATION);
    return () => clearTimeout(t);
  }, [index, reduce, acts.length]);

  const move = (e: PointerEvent<HTMLElement>) => {
    if (reduce || e.pointerType === "touch") return;
    const box = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - box.left) / box.width - 0.5);
    py.set((e.clientY - box.top) / box.height - 0.5);
  };
  const rest = () => {
    px.set(0);
    py.set(0);
  };

  const act = acts[index];
  return (
    <aside onPointerMove={move} onPointerLeave={rest} className="relative hidden h-full min-h-[640px] flex-col overflow-hidden bg-[#0d1729] text-[#f3f1eb] lg:flex">
      <motion.div aria-hidden style={{ x: glowX }} className="absolute -top-1/4 left-1/2 h-[80%] w-[90%] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(96_128_180/0.28),transparent)]" />
      <div aria-hidden className="absolute -bottom-40 right-[-20%] h-[60%] w-[70%] rounded-full bg-[radial-gradient(closest-side,rgb(162_123_85/0.22),transparent)]" />
      {/* chão em perspectiva */}
      <div aria-hidden className="absolute inset-x-[-40%] bottom-0 h-[52%] [mask-image:linear-gradient(to_top,black,transparent)] [perspective:500px]">
        <motion.div animate={reduce ? undefined : { backgroundPositionY: ["0px", "56px"] }} transition={{ duration: 4, ease: "linear", repeat: Infinity }} className="h-full w-full origin-bottom bg-[linear-gradient(rgb(243_241_235/0.09)_1px,transparent_1px),linear-gradient(90deg,rgb(243_241_235/0.09)_1px,transparent_1px)] [background-size:56px_56px] [transform:rotateX(58deg)]" />
      </div>

      <header className="relative px-[8%] pt-12">
        <motion.div key={index} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }}>
          <h2 className="max-w-[520px] text-[clamp(26px,2.6vw,40px)] font-semibold leading-[1.08] tracking-[-0.035em]">
            {act.title} <span className="text-[#c59a70]">{act.accent}</span>
          </h2>
          <p className="mt-3 text-[14px] text-[#8b9099]">{act.note}</p>
        </motion.div>
      </header>

      <div className="relative flex min-h-0 flex-1 items-center justify-center px-8 py-6 [perspective:1400px]">
        <motion.div style={{ rotateX, rotateY }} className="flex w-full justify-center">
          <motion.div key={index} initial={{ opacity: 0, y: 28, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.8, ease: EASE }} aria-hidden className="flex w-full justify-center [@media(min-width:1280px)_and_(min-height:820px)]:[zoom:1.18] [@media(min-width:1700px)_and_(min-height:1000px)]:[zoom:1.4]">
            {act.scene}
          </motion.div>
        </motion.div>
      </div>

      <nav aria-label="Ver o produto" className="relative grid gap-4 px-[8%] pb-10" style={{ gridTemplateColumns: `repeat(${acts.length}, minmax(0, 1fr))` }}>
        {acts.map((a, i) => (
          <button key={a.label} type="button" onClick={() => setIndex(i)} aria-current={i === index} className="group text-left">
            <span className="block h-[2px] overflow-hidden rounded-full bg-[#f3f1eb]/15">
              {i === index && <motion.span initial={{ width: reduce ? "100%" : "0%" }} animate={{ width: "100%" }} transition={{ duration: reduce ? 0 : DURATION / 1000, ease: "linear" }} className="block h-full bg-[#c59a70]" />}
            </span>
            <span className={`mt-3 block text-[12px] font-medium transition-colors ${i === index ? "text-[#f3f1eb]" : "text-[#8b9099] group-hover:text-[#f3f1eb]"}`}>{a.label}</span>
          </button>
        ))}
      </nav>
    </aside>
  );
}
