"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus } from "lucide-react";

const FAQS = [
  {
    q: "O Growy OS substitui o software de faturação AGT?",
    a: "Não. O Growy OS foca-se em operação, menu, CRM e rentabilidade (CMV, margem e lucro). Podes manter o teu sistema de faturação certificado para fins fiscais.",
  },
  {
    q: "O cliente precisa de instalar alguma app?",
    a: "Não. O Karta abre no browser pelo QR code da mesa. Na cozinha e gestão basta um tablet ou computador.",
  },
  {
    q: "Um pedido conta como faturamento antes de ser pago?",
    a: "Não. O Konta só soma pedidos marcados como Pagos. Um pedido não é venda e uma venda não é caixa até estar liquidada.",
  },
  {
    q: "A IA do Konta inventa números?",
    a: "Nunca. Os cálculos são feitos por um motor determinístico em código. A IA apenas explica os resultados reais e sugere ações práticas.",
  },
];

export function SoftwareFaq() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section
      id="faq"
      className="px-5 sm:px-6 py-20 sm:py-28 bg-[#f3f1eb] text-[#101b30] border-t border-[#101b30]/10"
    >
      <div className="max-w-2xl mx-auto">
        <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-center text-[#101b30] mb-12">
          Perguntas Frequentes
        </h2>

        <div className="divide-y divide-[#101b30]/10 border-y border-[#101b30]/10">
          {FAQS.map((item, i) => {
            const isOpen = openIdx === i;
            return (
              <div key={item.q} className="py-5">
                <button
                  onClick={() => setOpenIdx(isOpen ? null : i)}
                  className="w-full flex items-center justify-between text-left gap-4"
                >
                  <span className="font-medium text-sm sm:text-base text-[#101b30]">
                    {item.q}
                  </span>
                  <Plus
                    size={17}
                    className={`shrink-0 text-[#b89a62] transition-transform duration-200 ${
                      isOpen ? "rotate-45" : ""
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22 }}
                      className="overflow-hidden"
                    >
                      <p className="pt-3 text-sm text-[#6b7280] leading-relaxed">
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
