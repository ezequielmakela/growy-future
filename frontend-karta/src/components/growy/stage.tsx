"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

export const EASE = [0.32, 0.72, 0, 1] as const;

export interface Act {
  title: string;
  accent: string;
  note: string;
  /* "window" sai pela direita, como uma captura do produto; "center" fica ao meio */
  layout: "window" | "center";
  scene: ReactNode;
}

/* o relógio de uma cena: 0, 1, 2... enquanto ela está no ecrã */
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

const DURATION = 6000;
const SIZE = { window: [880, 820], center: [620, 520] } as const;

/* a cena é desenhada num tamanho fixo e escalada ao painel: igual no portátil e no telemóvel */
function Fit({ layout, children }: { layout: Act["layout"]; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    read();
    const observer = new ResizeObserver(read);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const [width, height] = SIZE[layout];
  const small = box.w < 600;
  let scale = 0;
  let left = 0;
  let top = 0;
  if (box.w) {
    if (layout === "window") {
      scale = small ? box.w / 620 : Math.min(1.3, Math.max(box.w / 760, box.h / 840));
      left = box.w * (small ? 0.06 : 0.055);
      top = small ? 14 : Math.max(24, box.h * 0.04);
    } else {
      scale = Math.min(1.25, box.w / width, box.h / (small ? 420 : height + 190));
      left = (box.w - width * scale) / 2;
      top = small ? (box.h - height * scale) / 2 : Math.max(0, (box.h - 170 - height * scale) / 2);
    }
  }

  return (
    <div ref={ref} className="absolute inset-0 overflow-hidden">
      <div style={{ width, height, transform: `translate(${left}px, ${top}px) scale(${scale})`, transformOrigin: "0 0", visibility: scale ? "visible" : "hidden" }}>{children}</div>
    </div>
  );
}

/* painel claro de cantos curvos: três cenas em ciclo sem fim */
export function Stage({ acts }: { acts: Act[] }) {
  const [index, setIndex] = useState(0);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (reduce) return;
    const t = setTimeout(() => setIndex((i) => (i + 1) % acts.length), DURATION);
    return () => clearTimeout(t);
  }, [index, reduce, acts.length]);

  const act = acts[index];
  return (
    <aside className="relative h-[152px] overflow-hidden rounded-[18px] bg-[#e9e7df] text-[#101c30] sm:h-64 lg:h-full lg:rounded-[24px]">
      <AnimatePresence initial={false} mode="wait">
        <motion.div key={index} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.35, ease: EASE }} className="absolute inset-0">
          <div aria-hidden className="absolute inset-0">
            <Fit layout={act.layout}>{act.scene}</Fit>
          </div>
          {/* a cena desvanece para dar lugar à frase */}
          <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-[38%] bg-[linear-gradient(to_top,#e9e7df_52%,transparent)] lg:block" />
          <div className="absolute inset-x-10 bottom-16 hidden text-center lg:block">
            <h2 className="mx-auto max-w-[520px] text-[clamp(24px,2.2vw,32px)] font-semibold leading-[1.14] tracking-[-0.035em]">
              <span className="text-[#80603f]">{act.accent}</span> {act.title}
            </h2>
            <p className="mt-3 text-[14px] text-[#5e636b]">{act.note}</p>
          </div>
        </motion.div>
      </AnimatePresence>
      <div className="absolute inset-x-0 bottom-6 hidden justify-center gap-2 lg:flex">
        {acts.map((a, i) => (
          <button key={a.accent} type="button" aria-label={`${a.accent} ${a.title}`} aria-current={i === index} onClick={() => setIndex(i)} className="flex h-4 items-center">
            <span className={`h-2 rounded-full transition-all duration-500 ${i === index ? "w-8 bg-[#101c30]" : "w-2 bg-[#101c30]/20"}`} />
          </button>
        ))}
      </div>
    </aside>
  );
}
