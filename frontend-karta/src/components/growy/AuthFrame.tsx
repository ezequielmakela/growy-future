"use client";

import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Logo } from "@/app/control/_control/Logo";
import { type ArtName } from "@/components/growy/art";
import { RESTAURANT_ACTS } from "./restaurant-story";
import { EASE, Stage, type Act } from "./stage";
import "@/app/control/_control/theme.css";

export { EASE };
export const SUBMIT = "group flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#101c30] text-[14px] font-medium text-[#f3f1eb] transition-[transform,box-shadow,opacity] duration-300 ease-[cubic-bezier(.32,.72,0,1)] hover:shadow-[0_18px_34px_-18px_rgb(16_28_48/0.7)] active:scale-[0.99] disabled:pointer-events-none disabled:opacity-60";
export const OUTLINE = "flex h-[52px] w-full items-center justify-center gap-2 rounded-full border border-[#d6d3ca] text-[13px] font-medium text-[#101c30] transition-colors duration-300 hover:border-[#101c30]/40 disabled:opacity-50";

/* variáveis do campo flutuante sobre o nosso marfim */
const SURFACE = { "--fi-surface": "#f3f1eb", "--fi-border": "#d6d3ca", "--fi-focus": "#101c30", "--fi-label": "#5e636b" } as CSSProperties;

export interface Slide {
  lead: string;
  strong: string;
  note: string;
  art: ArtName;
}

/* ecrã inteiro: à esquerda preenche-se, à direita vê-se o produto a trabalhar */
export function AuthFrame({ children, acts = RESTAURANT_ACTS }: { slides?: Slide[]; acts?: Act[]; children: ReactNode }) {
  return (
    <main style={SURFACE} className="gc-font grid min-h-dvh bg-[#f3f1eb] text-[#101c30] lg:h-dvh lg:grid-cols-[minmax(440px,44%)_1fr] lg:overflow-hidden">
      <div className="flex min-h-dvh flex-col overflow-y-auto px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-6 sm:px-12 lg:min-h-0">
        <Link href="/" aria-label="Voltar à Growy" className="w-fit">
          <Logo height={28} maxWidth={140} />
        </Link>
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE }} className="mx-auto my-auto w-full max-w-[360px] py-10">
          {children}
        </motion.div>
        <Link href="/" className="text-center text-[12px] text-[#5e636b] hover:text-[#101c30]">growygrowth.com</Link>
      </div>
      <Stage acts={acts} />
    </main>
  );
}

export function Heading({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <h1 className="text-[30px] font-semibold leading-[1.1] tracking-[-0.04em]">{title}</h1>
      <p className="mt-3 text-[14px] text-[#5e636b]">{children}</p>
    </>
  );
}
