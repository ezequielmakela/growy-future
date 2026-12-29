"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "framer-motion";
import { Reveal } from "./Reveal";
import { KitchenScreen, ManageScreen, MenuScreen, Scaled } from "./Screens";

const SYSTEMS = [
  { name: "Menu QR", title: "O cliente pede da mesa.", text: "Lê o código, escolhe e envia. Sem instalar nada e sem esperar por ninguém.", screen: <MenuScreen /> },
  { name: "Cozinha", title: "Nenhum pedido se perde.", text: "Cada mesa aparece no ecrã da cozinha, do recebido ao pronto.", screen: <KitchenScreen /> },
  { name: "Gerência", title: "Vês o dia sem fazer contas.", text: "Vendas, o que falta cobrar e a margem de cada prato com custo registado.", screen: <ManageScreen /> },
];

const Panel = ({ children }: { children: React.ReactNode }) => (
  <div className="overflow-hidden rounded-[22px] bg-[#e9e7df]">
    <Scaled width={520} height={440}>{children}</Scaled>
  </div>
);

export function Systems() {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    const idx = Math.min(SYSTEMS.length - 1, Math.max(0, Math.floor(v * SYSTEMS.length)));
    if (idx !== active) setActive(idx);
  });

  const step = SYSTEMS[active];

  return (
    <section id="sistema" className="scroll-mt-24">
      {/* Desktop: scroll trigger — sai um, entra o seguinte */}
      <div className="lp-wrap hidden pt-24 lg:block">
        <h2 className="lp-title max-w-[560px]"></h2>
      </div>

      <div ref={ref} className="relative hidden lg:block" style={{ height: "300vh" }}>
        <div className="sticky top-0 flex h-screen items-center">
          <div className="lp-wrap grid grid-cols-[1fr_1.08fr] items-center gap-16">
            <div className="min-h-[210px]">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={step.name}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -14 }}
                  transition={{ duration: 0.3, ease: [0.32, 0.72, 0, 1] }}
                >
                  <p className="text-[13px] font-semibold text-[#80603f]">{step.name}</p>
                  <h3 className="mt-2.5 text-[clamp(24px,2.5vw,34px)] font-semibold leading-[1.08] tracking-[-0.04em]">{step.title}</h3>
                  <p className="mt-3 max-w-[360px] text-[15px] leading-relaxed text-[#5e636b]">{step.text}</p>
                </motion.div>
              </AnimatePresence>

              <div className="mt-8 flex gap-2">
                {SYSTEMS.map((s, i) => (
                  <span key={s.name} className={`h-1 w-8 rounded-full transition-colors duration-300 ${i === active ? "bg-[#101c30]" : "bg-[#101c30]/15"}`} />
                ))}
              </div>
            </div>

            <div className="relative">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={step.name}
                  initial={{ opacity: 0, x: 36 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -24 }}
                  transition={{ duration: 0.32, ease: [0.32, 0.72, 0, 1] }}
                >
                  <Panel>{step.screen}</Panel>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile: empilhado */}
      <div className="lp-wrap py-20 lg:hidden">
        <h2 className="lp-title max-w-[560px]">Três ecrãs. Uma só operação.</h2>
        <div className="mt-10 space-y-12">
          {SYSTEMS.map((s) => (
            <article key={s.name}>
              <Reveal>
                <p className="text-[13px] font-semibold text-[#80603f]">{s.name}</p>
                <h3 className="mt-2 text-[22px] font-semibold leading-[1.1] tracking-[-0.04em]">{s.title}</h3>
                <p className="mt-2 max-w-[380px] text-[15px] leading-relaxed text-[#5e636b]">{s.text}</p>
              </Reveal>
              <Reveal from="right" className="mt-5">
                <Panel>{s.screen}</Panel>
              </Reveal>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
