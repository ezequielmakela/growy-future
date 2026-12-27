"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Logo } from "@/app/control/_control/Logo";
import { type ArtName } from "@/components/growy/art";
import "@/app/control/_control/theme.css";

export const EASE = [0.32, 0.72, 0, 1] as const;
export const SUBMIT = "group flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#1b1b1d] text-[14px] font-medium text-[#f3f1eb] transition-[transform,box-shadow,opacity] duration-300 ease-[cubic-bezier(.32,.72,0,1)] hover:opacity-90 active:scale-[0.99] disabled:pointer-events-none disabled:opacity-60";
export const OUTLINE = "flex h-12 w-full items-center justify-center gap-2 rounded-full border border-[#d6d3ca] text-[13px] font-medium text-[#1b1b1d] transition-colors duration-300 hover:border-[#1b1b1d]/40 disabled:opacity-50";

/* variáveis do campo flutuante sobre o nosso branco */
const SURFACE = { "--fi-surface": "#f3f1eb", "--fi-border": "#d6d3ca", "--fi-focus": "#1b1b1d", "--fi-label": "#66696f" } as CSSProperties;

export interface Slide {
  lead: string;
  strong: string;
  note: string;
  art: ArtName;
}

/* três momentos do produto: o pedido, a cozinha, o lucro */
const SCENES: [string, string, string][][] = [
  [["Mesa 4", "2 pratos", "Pedido enviado"], ["Total", "9 500 Kz", ""]],
  [["Hambúrguer da casa", "Mesa 4", "Em preparação"], ["Sumo natural", "Mesa 4", "Pronto"]],
  [["Vendas", "187 500 Kz", ""], ["Custo dos pratos", "116 300 Kz", ""], ["Lucro bruto", "71 200 Kz", ""]],
];

function Scene({ index }: { index: number }) {
  const reduce = useReducedMotion();
  const rows = SCENES[index % SCENES.length];
  return (
    <div aria-hidden className="absolute left-1/2 top-[38%] w-[280px] -translate-x-1/2 -translate-y-1/2 rounded-[20px] bg-[#111214] p-3 text-[#f3f1eb] shadow-[0_24px_48px_-32px_rgb(27_27_29/0.45)]">
      <p className="px-2 pb-3 pt-1 text-[11px] text-[#8f9298]">Exemplo · {["Karta", "Cozinha", "Gerência"][index % 3]}</p>
      {rows.map(([name, value, state], i) => (
        <motion.div key={name} initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 + i * 0.28, duration: 0.6, ease: EASE }} className="mt-2 flex items-center justify-between gap-3 rounded-2xl bg-[#1c1d21] px-4 py-3.5">
          <span>
            <span className="block text-[13px] font-medium">{name}</span>
            {state && <span className="block text-[11px] text-[#8f9298]">{state}</span>}
          </span>
          <span className="text-[13px] font-semibold tabular-nums">{value}</span>
        </motion.div>
      ))}
    </div>
  );
}

function Carousel({ slides }: { slides: Slide[] }) {
  const [index, setIndex] = useState(0);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (reduce) return;
    const t = setTimeout(() => setIndex((i) => (i + 1) % slides.length), 5000);
    return () => clearTimeout(t);
  }, [index, reduce, slides.length]);

  const slide = slides[index];
  return (
    <aside data-gc="light" className="relative hidden min-h-[580px] overflow-hidden rounded-[18px] bg-[#e9e7df] text-[#1b1b1d] lg:block">
      <AnimatePresence initial={false}>
        <motion.div key={index} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.7, ease: EASE }} className="absolute inset-0">
          <Scene index={index} />
          <div className="absolute inset-x-8 bottom-16 text-center">
            <h2 className="mx-auto max-w-[340px] text-[21px] font-semibold leading-snug tracking-[-0.02em] text-[#8a8c91]">
              {slide.lead} <span className="text-[#1b1b1d]">{slide.strong}</span>
            </h2>
            <p className="mt-3 text-[13px] text-[#66696f]">{slide.note}</p>
          </div>
        </motion.div>
      </AnimatePresence>
      <div className="absolute inset-x-0 bottom-5 flex justify-center gap-1.5">
        {slides.map((s, i) => (
          <button key={s.strong} type="button" aria-label={`${s.lead} ${s.strong}`} aria-current={i === index} onClick={() => setIndex(i)} className="flex h-5 items-center">
            <span className={`h-1.5 rounded-full transition-all duration-500 ${i === index ? "w-7 bg-[#1b1b1d]" : "w-1.5 bg-[#1b1b1d]/20"}`} />
          </button>
        ))}
      </div>
    </aside>
  );
}

export function AuthFrame({ slides, children }: { slides: Slide[]; children: ReactNode }) {
  return (
    <main className="gc-font flex min-h-dvh flex-col bg-[#111214] lg:items-center lg:justify-center lg:p-8">
      <div className="flex min-h-28 flex-1 items-center justify-center text-[#f3f1eb] lg:hidden">
        <Logo height={30} maxWidth={150} />
      </div>
      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE }} style={SURFACE} className="w-full rounded-t-[24px] bg-[#f3f1eb] text-[#1b1b1d] lg:grid lg:max-w-[960px] lg:grid-cols-2 lg:rounded-[24px] lg:p-2">
        <div className="relative flex flex-col justify-center px-6 pb-[max(2rem,env(safe-area-inset-bottom))] pt-8 sm:px-12 lg:py-8">
          <div className="relative mx-auto w-full max-w-[330px]">
            <div className="mb-8 hidden justify-center lg:flex">
              <Logo height={26} maxWidth={130} />
            </div>
            {children}
          </div>
          <Link href="/" className="relative mt-6 text-center text-[13px] text-[#66696f] hover:text-[#1b1b1d]">Voltar à Growy</Link>
        </div>
        <Carousel slides={slides} />
      </motion.div>
    </main>
  );
}

export function Heading({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <h1 className="text-center text-[23px] font-semibold leading-tight tracking-[-0.025em]">{title}</h1>
      <p className="mt-2 text-center text-[14px] text-[#66696f]">{children}</p>
    </>
  );
}
