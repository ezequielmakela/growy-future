"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { EASE } from "./stage";

/* peças partilhadas pelas cenas: a janela do produto, a linha e os anéis */
export const INK = "#101c30";
export const MUTED = "text-[#5e636b]";

export function Window({ icons, children }: { icons: LucideIcon[]; children: React.ReactNode }) {
  return (
    <div className="flex h-[820px] w-[880px] overflow-hidden rounded-[26px] bg-[#f9f8f4] shadow-[0_30px_60px_-36px_rgb(16_28_48/0.35)]">
      <div className="flex w-[76px] shrink-0 flex-col items-center gap-3 border-r border-[#101c30]/[0.07] py-6">
        <span className="mb-3 h-8 w-8 rounded-[10px] bg-[#101c30]" />
        {icons.map((Icon, i) => (
          <span key={i} className={`flex h-11 w-11 items-center justify-center rounded-xl ${i ? "text-[#5e636b]" : "bg-[#101c30] text-[#f3f1eb]"}`}>
            <Icon size={19} strokeWidth={1.6} />
          </span>
        ))}
      </div>
      <div className="min-w-0 flex-1 p-7">{children}</div>
    </div>
  );
}

export function Line({ d, previous }: { d: string; previous: string }) {
  const reduce = useReducedMotion();
  return (
    <svg viewBox="0 0 700 140" className="w-full overflow-visible">
      {[20, 70, 120].map((y) => <line key={y} x1="0" x2="700" y1={y} y2={y} stroke={INK} strokeOpacity="0.07" />)}
      <path d={previous} fill="none" stroke="#8b9099" strokeWidth="1.6" strokeDasharray="4 6" />
      <motion.path d={d} fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2.4, delay: 0.3, ease: EASE }} />
    </svg>
  );
}

export function Rings({ children }: { children: React.ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <div className="relative flex h-[520px] w-[620px] items-center justify-center">
      {[240, 360, 480, 600, 720].map((size, i) => (
        <motion.span key={size} animate={reduce ? undefined : { scale: [1, 1.025, 1] }} transition={{ duration: 4, delay: i * 0.35, repeat: Infinity, ease: "easeInOut" }} className="absolute rounded-full border-[1.5px] border-[#f9f8f4]" style={{ width: size, height: size }} />
      ))}
      {children}
    </div>
  );
}

/* etiqueta que flutua à volta do centro */
export function Chip({ icon: Icon, label, className, delay }: { icon: LucideIcon; label: string; className: string; delay: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.span initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1, y: reduce ? 0 : [0, -8, 0] }} transition={{ opacity: { delay }, scale: { delay, duration: 0.5 }, y: { delay, duration: 5, repeat: Infinity, ease: "easeInOut" } }} className={`absolute flex items-center gap-2.5 rounded-full bg-[#f9f8f4] px-5 py-3 text-[15px] font-medium shadow-[0_16px_30px_-22px_rgb(16_28_48/0.45)] ${className}`}>
      <Icon size={17} strokeWidth={1.7} />
      {label}
    </motion.span>
  );
}
