"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "framer-motion";
import { Phone, type ScreenName } from "./Screens";

const SYSTEMS: { id: ScreenName; name: string; title: string; text: string }[] = [
  { id: "menu", name: "Menu QR", title: "O cliente pede da mesa.", text: "Lê o código, escolhe e envia. Sem instalar nada." },
  { id: "cozinha", name: "Cozinha", title: "A cozinha vê logo o pedido.", text: "Cada mesa aparece no ecrã da cozinha, do recebido ao pronto." },
  { id: "gerencia", name: "Gerência", title: "Vês se vendeste mais.", text: "Faturamento e pedidos, comparados com o mês passado, sem fazer contas." },
];

const ease = [0.32, 0.72, 0, 1] as const;

/* o conteúdo fica preso: ao rolar, sai um e entra o seguinte */
export function Systems() {
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  useMotionValueEvent(scrollYProgress, "change", (v) => setActive(Math.min(SYSTEMS.length - 1, Math.floor(v * SYSTEMS.length))));
  const s = SYSTEMS[active];

  return (
    <section id="sistema" ref={ref} className="relative h-[300vh]">
      <div className="sticky top-0 flex h-[100svh] items-center overflow-hidden pt-16">
        <div className="lp-wrap flex flex-col items-center gap-6 text-center lg:flex-row lg:justify-between lg:gap-16 lg:text-left">
          <div className="lg:max-w-[460px]">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={s.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.28, ease }} className="min-h-[124px] lg:min-h-[180px]">
                <p className="text-[14px] text-[#5e636b]">{s.name}</p>
                <h2 className="mt-2 text-[28px] font-semibold leading-[1.12] tracking-[-0.04em] lg:text-[40px]">{s.title}</h2>
                <p className="mx-auto mt-3 max-w-[360px] text-[16px] leading-relaxed text-[#5e636b] lg:mx-0">{s.text}</p>
              </motion.div>
            </AnimatePresence>
            <div aria-hidden className="mt-4 flex justify-center gap-1.5 lg:justify-start">
              {SYSTEMS.map((item, i) => <span key={item.id} className={`h-1.5 rounded-full transition-all duration-500 ${i === active ? "w-7 bg-[#101c30]" : "w-1.5 bg-[#101c30]/20"}`} />)}
            </div>
          </div>
          <div className="flex w-full justify-center lp-card rounded-[28px] py-6 lg:w-[520px] lg:py-10">
            <div className="w-[min(240px,27svh)] lg:w-[min(300px,36svh)]">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={s.id} initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -24 }} transition={{ duration: 0.3, ease }}>
                  <Phone screen={s.id} />
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
