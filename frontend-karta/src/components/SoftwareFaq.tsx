"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Plus } from "lucide-react";
import { Reveal, Words } from "@/components/Motion";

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
  const [openIdx, setOpenIdx] = useState<number | null>(null);

  return (
    <section id="faq" className="bg-[#070c16] px-5 py-20 text-[#f3f1eb] sm:px-6 sm:py-28">
      <div className="mx-auto max-w-3xl">
        <h2 className="mb-10 text-center font-display text-[clamp(1.75rem,8vw,3rem)] font-semibold leading-tight tracking-[-0.03em] sm:mb-14">
          <Words text="Perguntas frequentes" />
        </h2>

        <div>
          {FAQS.map((item, i) => {
            const isOpen = openIdx === i;
            return (
              <Reveal key={item.q} delay={i * 0.07} className="border-b border-white/[0.09]">
                <h3>
                  <button
                    type="button"
                    id={`faq-q-${i}`}
                    onClick={() => setOpenIdx(isOpen ? null : i)}
                    aria-expanded={isOpen}
                    aria-controls={`faq-a-${i}`}
                    className="group flex w-full items-center justify-between gap-5 py-5 text-left focus-visible:outline-2 focus-visible:outline-[#b89a62]"
                  >
                    <span className="font-display text-[15px] font-semibold leading-snug tracking-[-0.01em] sm:text-base">
                      {item.q}
                    </span>
                    <motion.span
                      className="shrink-0 text-[#b89a62]"
                      animate={{ rotate: isOpen ? 45 : 0 }}
                    >
                      <Plus size={18} />
                    </motion.span>
                  </button>
                </h3>
                {/* a resposta fica sempre no HTML (bom para SEO) */}
                <motion.div
                  id={`faq-a-${i}`}
                  role="region"
                  aria-labelledby={`faq-q-${i}`}
                  aria-hidden={!isOpen}
                  initial={false}
                  animate={{ height: isOpen ? "auto" : 0, opacity: isOpen ? 1 : 0 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <p className="pb-6 pr-10 text-[15px] leading-relaxed text-[#858b94]">{item.a}</p>
                </motion.div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
