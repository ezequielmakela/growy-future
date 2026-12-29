"use client";

import { useId, type CSSProperties, type InputHTMLAttributes, type ReactNode } from "react";
import { motion } from "framer-motion";
import { Logo } from "@/app/control/_control/Logo";
import { type ArtName } from "@/components/growy/art";
import { RESTAURANT_ACTS } from "./restaurant-story";
import { EASE, Stage, type Act } from "./stage";
import "@/app/control/_control/theme.css";

export { EASE };
export const SUBMIT = "group flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#101c30] text-[14px] font-medium text-[#f3f1eb] transition-[transform,opacity] duration-300 ease-[cubic-bezier(.32,.72,0,1)] hover:opacity-90 active:scale-[0.99] disabled:pointer-events-none disabled:opacity-50";
export const OUTLINE = "flex h-[52px] w-full items-center justify-center gap-2 rounded-full border border-[#d6d3ca] text-[13px] font-medium text-[#101c30] transition-colors duration-300 hover:border-[#101c30]/40 disabled:opacity-50";

export interface Slide {
  lead: string;
  strong: string;
  note: string;
  art: ArtName;
}

/* nome por cima do campo; 16px para o iPhone não fazer zoom */
export function AuthField({ label, trailing, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string; trailing?: ReactNode }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-[14px] font-medium">{label}</label>
      <div className="flex h-14 items-center rounded-[14px] border border-[#d6d3ca] pr-1.5 transition-colors focus-within:border-[#101c30]">
        <input {...props} id={id} className="h-full min-w-0 flex-1 bg-transparent px-4 text-[16px] outline-none placeholder:text-[#8b9099]" />
        {trailing}
      </div>
    </div>
  );
}

/*
 * Ecrã inteiro. No computador: formulário à esquerda, painel curvo à direita com uma margem fina.
 * No telemóvel: o painel passa a cartão no topo e o formulário vem por baixo.
 */
export function AuthFrame({ children, acts = RESTAURANT_ACTS }: { slides?: Slide[]; acts?: Act[]; children: ReactNode }) {
  return (
    <main style={{ "--fi-surface": "#f3f1eb" } as CSSProperties} className="gc-font flex min-h-dvh flex-col gap-2 bg-[#f3f1eb] p-5 text-[#101c30] lg:grid lg:h-dvh lg:min-h-[640px] lg:grid-cols-[minmax(420px,44%)_1fr] lg:gap-0 lg:p-4">
      <div className="lg:order-2 lg:min-h-0">
        <Stage acts={acts} />
      </div>
      <div className="relative flex flex-col lg:order-1 lg:min-h-0 lg:overflow-y-auto">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-[radial-gradient(#101c3024_1px,transparent_1px)] [background-size:12px_12px] [mask-image:linear-gradient(to_top,black,transparent)]" />
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }} className="relative mx-auto my-auto w-full max-w-[380px] px-1 py-8">
          <div className="mb-6 flex justify-center">
            <Logo height={34} maxWidth={150} />
          </div>
          {children}
        </motion.div>
      </div>
    </main>
  );
}

export function Heading({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <h1 className="text-center text-[28px] font-semibold leading-[1.12] tracking-[-0.04em]">{title}</h1>
      <p className="mx-auto mt-3 max-w-[320px] text-center text-[15px] leading-relaxed text-[#5e636b]">{children}</p>
    </>
  );
}
