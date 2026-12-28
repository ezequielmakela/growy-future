"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus } from "lucide-react";
import { Words } from "@/components/Motion";

const FAQS = [
  {
    q: "O Growy OS substitui o software de faturação AGT?",
    a: "Não. O Growy OS foca-se em operação, menu, cozinha e rentabilidade (CMV, margem e lucro). O software de faturação certificado continua a ser teu, para fins fiscais.",
  },
  {
    q: "O cliente precisa de instalar alguma app?",
    a: "Não. O Karta abre no browser pelo QR da mesa. Na cozinha e na gerência basta um tablet ou computador.",
  },
  {
    q: "Um pedido conta como faturamento antes de ser pago?",
    a: "Não. Só entra no faturamento quando é marcado como pago. Um pedido não é venda e uma venda não é caixa até estar liquidada.",
  },
  {
    q: "E se a internet cair?",
    a: "O KDS continua a mostrar os pedidos que já recebeu. Se a internet do restaurante for instável, recomendamos router com dois SIM. O menu impresso e o WhatsApp continuam a funcionar.",
  },
  {
    q: "Quanto custa?",
    a: "O valor depende do diagnóstico. Não publicamos preço porque cada restaurante tem um ponto de partida diferente. Começa por uma conversa de 30 minutos.",
  },
];

export function SoftwareFaq() {
  const [openIdx, setOpenIdx] = useState<number | null>(null);

  return (
    <section id="faq" className="border-t border-tinta/10 bg-marfim px-5 py-20 text-tinta sm:px-6 sm:py-24">
      <div className="mx-auto max-w-2xl">
        <h2 className="mb-10 text-center font-display text-2xl font-semibold leading-tight tracking-[-0.025em] sm:mb-12 sm:text-4xl">
          <Words text="Perguntas frequentes" />
        </h2>

        <div>
          {FAQS.map((item, i) => {
            const isOpen = openIdx === i;
            return (
              <div key={item.q} className="border-b border-tinta/10">
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : i)}
                  aria-expanded={isOpen}
                  aria-controls={`faq-a-${i}`}
                  className="flex w-full items-center justify-between gap-5 py-4 text-left"
                >
                  <span className="font-display text-[14px] font-semibold leading-snug sm:text-[15px]">
                    {item.q}
                  </span>
                  <motion.span
                    className="shrink-0 text-[#80603F]"
                    animate={{ rotate: isOpen ? 45 : 0 }}
                    transition={{ duration: 0.2 }}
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
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <p className="pb-5 pr-8 text-[13.5px] leading-relaxed text-[#5E636B]">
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
