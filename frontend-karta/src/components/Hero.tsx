"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { HeroBackground } from "@/components/HeroBackground";

const WORDS = ["improvisos.", "planilhas.", "achismos.", "sorte."];

const lineVariants = {
  hidden: { opacity: 0, y: 18 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.55,
      delay: 0.08 * i,
      ease: [0.22, 1, 0.36, 1] as const,
    },
  }),
};

export function Hero() {
  const [wordIndex, setWordIndex] = useState(0);
  const [text, setText] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const full = WORDS[wordIndex];
    const speed = deleting ? 36 : 72;
    const t = setTimeout(() => {
      if (!deleting) {
        const next = full.slice(0, text.length + 1);
        setText(next);
        if (next === full) setTimeout(() => setDeleting(true), 1600);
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
    <section className="relative isolate min-h-[88vh] flex flex-col justify-between pt-32 pb-0 px-4 sm:px-6 overflow-hidden">
      <HeroBackground />

      <div className="max-w-3xl mx-auto text-center my-auto">


        <motion.h1
          custom={1}
          variants={lineVariants}
          initial="hidden"
          animate="visible"
          className="font-display text-4xl sm:text-6xl md:text-7xl font-semibold tracking-tight leading-[1.04] text-[#f3f1eb]"
        >
          O teu restaurante não
          <br />
          deve depender de{" "}
          <span className="italic font-normal text-[#b89a62]">
            {text}
            <span className="animate-pulse">|</span>
          </span>
        </motion.h1>

        <motion.p
          custom={2}
          variants={lineVariants}
          initial="hidden"
          animate="visible"
          className="mt-6 text-sm sm:text-base text-[#858b94] max-w-lg mx-auto leading-relaxed"
        >
          Karta, Volta e Konta no mesmo ecossistema, do pedido na mesa ao lucro
          real no teu ecrã.
        </motion.p>

        <motion.div
          custom={3}
          variants={lineVariants}
          initial="hidden"
          animate="visible"
          className="mt-8 flex flex-wrap items-center justify-center gap-3"
        >
          <Link
            href="/registar"
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#b89a62] text-[#101b30] font-semibold text-sm hover:bg-[#c8aa72] transition-colors"
          >
            Criar conta <ArrowRight size={15} />
          </Link>

          <Link
            href="/entrar"
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full ring-1 ring-white/[0.12] bg-[#070d19]/50 backdrop-blur text-sm font-medium text-[#f3f1eb]/90 hover:bg-white/[0.04] transition-colors"
          >
            Já tenho conta
          </Link>
        </motion.div>
      </div>

      {/* Ticker alinhado ao fundo da hero */}
      <div className="w-full border-t border-white/[0.06] bg-[#050912]/60 backdrop-blur py-3 overflow-hidden">
        <div className="flex whitespace-nowrap animate-marquee font-mono-tech text-[10px] uppercase tracking-[0.22em] text-[#858b94]">
          {Array.from({ length: 2 }).map((_, idx) => (
            <div key={idx} className="flex items-center gap-8 px-4">
              <span>Pedido em 3 toques</span>
              <span className="text-[#b89a62]">•</span>
              <span>Recorrência medida</span>
              <span className="text-[#b89a62]">•</span>
              <span>Lucro é rei</span>
              <span className="text-[#b89a62]">•</span>
              <span>Faturamento é ego</span>
              <span className="text-[#b89a62]">•</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
