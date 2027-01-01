"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "framer-motion";
import { Phone, type ScreenName } from "./Screens";

const SYSTEMS: { id: ScreenName; name: string; title: string; text: string }[] = [
  { id: "menu", name: "Menu QR", title: "O cliente pede da mesa.", text: "Lê o código, escolhe e envia, sem instalar nada." },
  { id: "cozinha", name: "Cozinha", title: "A cozinha vê logo o pedido.", text: "Cada mesa aparece no ecrã da cozinha, do recebido ao pronto." },
  { id: "gerencia", name: "Gerência", title: "Vês quanto te sobra.", text: "Uma frase diz o que entrou e o que falta cobrar, <a href=""></a>o lado, o que sobra depois do custo dos pratos." },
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
    <section id="sistema" ref={ref} className="relative h-[260vh]">
      <div className="sticky top-0 flex h-[100svh] items-center overflow-hidden pt-16">
        <div className="lp-wrap flex flex-col items-center gap-6 text-center lg:flex-row lg:justify-between lg:gap-16 lg:text-left">
          <div className="lg:max-w-[460px]">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={s.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.28, ease }} className="min-h-[124px] lg:min-h-[180px]">
                <p className="text-[14px] text-[#4a5568]">{s.name}</p>
                <h2 className="mt-2 text-[28px] font-semibold leading-[1.12] tracking-[-0.04em] lg:text-[40px]">{s.title}</h2>
                <p className="mx-auto mt-3 max-w-[360px] text-[16px] leading-relaxed text-[#4a5568] lg:mx-0">{s.text}</p>
              </motion.div>
            </AnimatePresence>
            <div aria-hidden className="mt-4 flex justify-center gap-1.5 lg:justify-start">
              {SYSTEMS.map((item, i) => <span key={item.id} className={`h-1.5 rounded-full transition-all duration-500 ${i === active ? "w-7 bg-[#101c30]" : "w-1.5 bg-[#101c30]/20"}`} />)}
            </div>
          </div>
          <div className="w-[min(240px,27svh)] shrink-0 lg:mr-16 lg:w-[min(300px,37svh)]">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={s.id} initial={{ opacity: 0, y: 36 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.3, ease }}>
                <Phone screen={s.id} />
              </motion.div>
            </AnimatePresence>
            <div aria-hidden className="mx-auto mt-1 h-6 w-[90%] rounded-[50%] bg-[radial-gradient(closest-side,rgb(16_28_48/0.2),transparent)]" />
          </div>
        </div>
      </div>
    </section>
  );
}
