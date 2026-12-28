"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Logo } from "@/app/control/_control/Logo";
import { type ArtName } from "@/components/growy/art";
import { Scene, type SceneName } from "@/components/growy/scenes";
import "@/app/control/_control/theme.css";

export const EASE = [0.32, 0.72, 0, 1] as const;
export const SUBMIT = "group flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#101c30] text-[14px] font-medium text-[#f3f1eb] transition-[transform,box-shadow,opacity] duration-300 ease-[cubic-bezier(.32,.72,0,1)] hover:opacity-90 active:scale-[0.99] disabled:pointer-events-none disabled:opacity-60";
export const OUTLINE = "flex h-12 w-full items-center justify-center gap-2 rounded-full border border-[#d6d3ca] text-[13px] font-medium text-[#1b1b1d] transition-colors duration-300 hover:border-[#1b1b1d]/40 disabled:opacity-50";

/* variáveis do campo flutuante sobre o nosso branco */
const SURFACE = { "--fi-surface": "#f3f1eb", "--fi-border": "#d6d3ca", "--fi-focus": "#1b1b1d", "--fi-label": "#66696f" } as CSSProperties;

export interface Slide {
  lead: string;
  strong: string;
  note: string;
  art: ArtName;
}

/* cada ilustração pedida pelas páginas corresponde a um ecrã do produto */
const SCENE: Partial<Record<ArtName, SceneName>> = { cash: "dashboard", qr: "menu", dish: "kitchen", store: "clients", calendar: "clients" };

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
    <aside className="relative hidden min-h-[620px] overflow-hidden rounded-[18px] bg-[#101c30] text-[#f3f1eb] lg:block">
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(rgb(243_241_235/0.09)_1px,transparent_1px)] [background-size:14px_14px] [mask-image:linear-gradient(to_top,black,transparent_60%)]" />
      <div aria-hidden className="absolute left-1/2 top-[40%]">
        {[240, 360, 480, 600, 720].map((size, i) => (
          <motion.span key={size} animate={reduce ? undefined : { opacity: [0.35, 1, 0.35] }} transition={{ duration: 5, delay: i * 0.5, repeat: Infinity, ease: "easeInOut" }} className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#f3f1eb]/[0.08]" style={{ width: size, height: size }} />
        ))}
      </div>
      <AnimatePresence initial={false}>
        <motion.div key={index} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.02 }} transition={{ duration: 0.7, ease: EASE }} className="absolute inset-0">
          <div aria-hidden className="absolute inset-x-0 top-0 flex h-[72%] items-center justify-center">
            <Scene name={SCENE[slide.art] ?? "dashboard"} />
          </div>
          <div className="absolute inset-x-8 bottom-16 text-center">
            <h2 className="mx-auto max-w-[360px] text-[22px] font-semibold leading-snug tracking-[-0.025em]">
              {slide.lead} <span className="text-[#c59a70]">{slide.strong}</span>
            </h2>
            <p className="mt-3 text-[13px] text-[#8b9099]">{slide.note}</p>
          </div>
        </motion.div>
      </AnimatePresence>
      <div className="absolute inset-x-0 bottom-5 flex justify-center gap-1.5">
        {slides.map((s, i) => (
          <button key={s.strong} type="button" aria-label={`${s.lead} ${s.strong}`} aria-current={i === index} onClick={() => setIndex(i)} className="flex h-5 items-center">
            <span className={`h-1.5 rounded-full transition-all duration-500 ${i === index ? "w-7 bg-[#a27b55]" : "w-1.5 bg-[#f3f1eb]/25"}`} />
          </button>
        ))}
      </div>
    </aside>
  );
}

export function AuthFrame({ slides, children, back = true }: { slides: Slide[]; children: ReactNode; back?: boolean }) {
  return (
    <main className="gc-font flex min-h-dvh flex-col bg-[#101c30] lg:items-center lg:justify-center lg:p-8">
      <div className="flex min-h-28 flex-1 items-center justify-center text-[#f3f1eb] lg:hidden">
        <Logo height={30} maxWidth={150} />
      </div>
      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE }} style={SURFACE} className="w-full rounded-t-[24px] bg-[#f3f1eb] text-[#1b1b1d] lg:grid lg:max-w-[1040px] lg:grid-cols-[1fr_1.1fr] lg:shadow-[0_40px_90px_-40px_rgb(0_0_0/0.8)] lg:rounded-[24px] lg:p-2">
        <div className="relative flex flex-col justify-center px-6 pb-[max(2rem,env(safe-area-inset-bottom))] pt-8 sm:px-12 lg:py-8">
          <div className="relative mx-auto w-full max-w-[330px]">
            <div className="mb-8 hidden justify-center lg:flex">
              <Logo height={26} maxWidth={130} />
            </div>
            {children}
          </div>
          {back && <Link href="/" className="relative mt-6 text-center text-[13px] text-[#66696f] hover:text-[#1b1b1d]">Voltar à Growy</Link>}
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
