"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "framer-motion";
import { Shot } from "./Shot";

const SYSTEMS = [
  { name: "Menu QR", title: "O cliente pede da mesa.", text: "Lê o código, escolhe e envia. Sem instalar nada.", image: "menu.png", tall: true },
  { name: "Cozinha", title: "Nenhum pedido se perde.", text: "Cada mesa aparece no ecrã da cozinha, do recebido ao pronto.", image: "cozinha.png" },
  { name: "Gerência", title: "Vês o dia sem fazer contas.", text: "Vendas, o que falta cobrar e a margem de cada prato com custo registado.", image: "gerencia.png" },
];

/*
 * A secção tem três ecrãs de altura e o conteúdo fica preso:
 * ao rolar sai o 1 e entra o 2, sai o 2 e entra o 3, e só depois a página segue.
 */
export function Systems() {
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  useMotionValueEvent(scrollYProgress, "change", (v) => setActive(Math.min(SYSTEMS.length - 1, Math.floor(v * SYSTEMS.length))));

  const go = (i: number) => {
    const el = ref.current;
    if (!el) return;
    const travel = el.offsetHeight - window.innerHeight;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + (travel * (i + 0.5)) / SYSTEMS.length, behavior: "smooth" });
  };

  const s = SYSTEMS[active];
  return (
    <section id="sistema" ref={ref} className="relative h-[300vh]">
      <div className="sticky top-0 flex h-[100svh] items-center overflow-hidden">
        <div className="lp-wrap grid items-center gap-8 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
          <div>
            <div className="flex gap-2">
              {SYSTEMS.map((item, i) => (
                <button key={item.name} type="button" onClick={() => go(i)} aria-current={i === active} className="w-24 pt-3 text-left">
                  <span className={`block h-px w-full transition-colors duration-300 ${i <= active ? "bg-[#101c30]" : "bg-[#101c30]/15"}`} />
                  <span className={`mt-2 block text-[12px] font-medium transition-colors duration-300 ${i === active ? "text-[#101c30]" : "text-[#8b9099]"}`}>{item.name}</span>
                </button>
              ))}
            </div>
            <div className="mt-8 min-h-[130px]" aria-live="polite">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={s.name} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -24 }} transition={{ duration: 0.3, ease: [0.32, 0.72, 0, 1] }}>
                  <h2 className="text-[24px] font-semibold leading-tight tracking-[-0.035em] sm:text-[32px]">{s.title}</h2>
                  <p className="mt-3 max-w-[360px] text-[15px] leading-relaxed text-[#5e636b]">{s.text}</p>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
          <div className="rounded-[18px] border border-[#101c30]/10 bg-[#f9f8f4] p-1.5">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={s.image} initial={{ opacity: 0, x: 36 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -36 }} transition={{ duration: 0.3, ease: [0.32, 0.72, 0, 1] }}>
                <Shot name={s.image} alt={s.name} tall={"tall" in s} className="rounded-[12px]" />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
