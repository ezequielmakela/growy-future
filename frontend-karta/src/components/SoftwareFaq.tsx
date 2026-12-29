"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus } from "lucide-react";
import { Words } from "@/components/Motion";

const FAQS = [
  {
    q: "O Growy OS substitui o software de faturação AGT?",
    a: "Não. O Growy OS foca-se em operação, menu na mesa, cozinha (KDS) e rentabilidade (CMV, margem e lucro). O software de faturação certificado continua a ser o teu, para fins fiscais.",
  },
  {
    q: "O cliente precisa de instalar alguma app?",
    a: "Não. O Karta abre no browser pelo QR Code da mesa. Na cozinha e na gerência basta um tablet ou computador.",
  },
  {
    q: "Um pedido conta como faturamento antes de ser pago?",
    a: "Não. Só entra no faturamento quando é marcado como pago. Um pedido não é venda e uma venda não é caixa até estar liquidada.",
  },
  {
    q: "Como me preparo para o diagnóstico de 30 minutos?",
    a: "Traz o faturamento médio dos últimos 30 dias, a lista dos pratos principais e o custo aproximado dos ingredientes. O resto mostramos contigo.",
  },
];

export function SoftwareFaq() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section
      id="faq"
      className="border-t border-[#101C30]/08 bg-[#F3F1EB] px-5 py-16 text-[#101C30] sm:px-6 sm:py-20"
    >
      <div className="mx-auto max-w-[720px]">
        <h2 className="text-center font-display text-[26px] font-semibold leading-tight tracking-[-0.03em] text-[#101C30] sm:text-[34px]">
          <Words text="Perguntas frequentes" />
        </h2>

        <div className="mt-8 divide-y divide-[#101C30]/12 border-y border-[#101C30]/12">
          {FAQS.map((item, i) => {
            const isOpen = openIdx === i;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : i)}
                  aria-expanded={isOpen}
                  aria-controls={`faq-a-${i}`}
                  className="flex w-full items-center justify-between gap-5 py-4 text-left"
                >
                  <span className="font-display text-[14.5px] font-semibold leading-snug text-[#101C30] sm:text-[15.5px]">
                    {item.q}
                  </span>
                  <motion.span
                    className="shrink-0 text-[#A27B55]"
                    animate={{ rotate: isOpen ? 45 : 0 }}
                    transition={{ duration: 0.18 }}
                  >
                    <Plus size={17} />
                  </motion.span>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      id={`faq-a-${i}`}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <p className="pb-5 pr-8 text-[13.5px] leading-[1.65] text-[#5E636B]">
                        {item.a}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
