"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { Rise } from "./Rise";

/* ao rolar, a tampa levanta e mostra o que sobra */
export function Cloche() {
  const ref = useRef<HTMLElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const y = useTransform(scrollYProgress, [0.1, 0.75], ["0%", "-40%"]);
  const rotate = useTransform(scrollYProgress, [0.1, 0.75], [0, -9]);

  return (
    <section ref={ref} className="relative h-[220vh]">
      <div className="sticky top-0 flex h-[100svh] flex-col items-center justify-center overflow-hidden px-6 pt-16 text-center">
        <Rise text="Faturamento é ego,  Lucro é rei." className="lp-title max-w-[520px]" />
        <p className="lp-sub">Faturar 2 milhões não serve de nada se 1,4 milhão for para fornecedores, gás, renda e salários, o que fica no teu bolso depois do custo real é o único número que paga as contas.</p>
        <div className="relative mt-[10vh] aspect-[900/760] w-[min(620px,100%,58svh)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/3d/prato.webp" alt="" className="absolute inset-0 h-full w-full drop-shadow-[0_24px_24px_rgb(16_28_48/0.16)]" />
          <div className="absolute inset-x-0 top-[60%] -translate-y-1/2">
            <p className="text-[clamp(30px,7vw,48px)] font-semibold leading-none tracking-[-0.05em]">25 Kz</p>
            <p className="mt-1 text-[13px] font-medium text-[#4a5568]">ficam de cada 100</p>
          </div>
          <motion.div style={still ? { y: "-40%" } : { y, rotate }} className="absolute inset-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/3d/tampa.webp" alt="" className="h-full w-full" />
          </motion.div>
        </div>
        <p className="mt-2 text-[12px] text-[#8a94a6]">Custo real vs Preço de venda</p>
      </div>
    </section>
  );
}
