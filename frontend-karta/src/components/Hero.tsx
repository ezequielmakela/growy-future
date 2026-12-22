"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { HeroBackground } from "@/components/HeroBackground";

const WORDS = [
  "Pedidos e cozinha organizados.",
  "Clientes e recorrência acompanhados.",
  "Custos e margens visíveis.",
  "Resultados financeiros sob controlo.",
];

export function Hero() {
  const [wordIndex, setWordIndex] = useState(0);
  const [text, setText] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const full = WORDS[wordIndex];
    const speed = deleting ? 28 : 55;
    const t = setTimeout(() => {
      if (!deleting) {
        const next = full.slice(0, text.length + 1);
        setText(next);
        if (next === full) setTimeout(() => setDeleting(true), 2200);
      } else {
        const next = full.slice(0, text.length - 1);
        setText(next);
        if (next === "") {
          setDeleting(false);
          setWordIndex((i) => (i + 1) % WORDS.length);
        }
      }
    }, speed);
    return () => clearTimeout(t);
  }, [text, deleting, wordIndex]);

  return (
    <section className="relative isolate min-h-[92vh] flex flex-col justify-between pt-28 sm:pt-36 pb-0 overflow-hidden">
      <HeroBackground />

      <div className="max-w-5xl mx-auto w-full px-5 sm:px-6 text-left my-auto">
      

        <motion.h1
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
          className="font-display text-[2.4rem] leading-[1.06] sm:text-6xl md:text-7xl font-semibold tracking-tight text-[#f3f1eb]"
        >
          Controla a operação.
          <br />
          Conhece a{" "}
          <span className="italic font-normal text-[#b89a62]">
            rentabilidade.
          </span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.14 }}
          className="mt-5 font-mono-tech text-sm sm:text-base text-[#858b94] min-h-[1.5em]"
          aria-live="polite"
        >
          {text}
          <span className="animate-pulse text-[#b89a62]">|</span>
        </motion.p>

        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="mt-4 text-sm sm:text-base text-[#f3f1eb]/70 max-w-2xl leading-relaxed"
        >
          Karta, Volta e Konta conectam pedidos, cozinha, clientes e finanças
          para transformares dados da operação em decisões que protegem a
          rentabilidade.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.28 }}
          className="mt-8 flex flex-wrap items-center gap-3"
        >
          <Link
            href="#sistemas"
            className="btn-shine inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#b89a62] text-[#101b30] font-semibold text-sm hover:bg-[#c8aa72] transition-colors"
          >
            Explorar o Growy OS <ArrowRight size={15} />
          </Link>

          <Link
            href="#margem"
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full border border-white/[0.14] bg-[#070d19]/50 backdrop-blur text-sm font-medium text-[#f3f1eb]/90 hover:bg-white/[0.04] transition-colors"
          >
            Descobrir a minha margem
          </Link>
        </motion.div>
      </div>

      <div className="relative w-screen left-1/2 -translate-x-1/2 border-y border-white/[0.06] bg-[#050912]/70 backdrop-blur py-3 overflow-hidden mt-12">
        <div className="flex w-max animate-marquee font-mono-tech text-[10px] uppercase tracking-[0.22em] text-[#858b94]">
          {[0, 1].map((block) => (
            <div key={block} className="flex items-center shrink-0">
              {[
                "Karta · Pedido em 3 toques",
                "Volta · Recorrência medida",
                "Konta · Lucro é rei",
                "Faturamento é ego",
                "KDS · Cozinha em tempo real",
              ].map((item) => (
                <span key={`${block}-${item}`} className="flex items-center px-6">
                  <span>{item}</span>
                  <span className="ml-6 text-[#b89a62]">•</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
