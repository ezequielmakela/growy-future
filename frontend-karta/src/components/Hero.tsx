"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { HeroBackground } from "@/components/HeroBackground";

const WORDS = ["rentabilidade.", "margem.", "lucro.", "recorrência."];

export default function Hero() {
  const [wordIndex, setWordIndex] = useState(0);
  const [text, setText] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const full = WORDS[wordIndex];
    const speed = deleting ? 32 : 68;

    const t = setTimeout(() => {
      if (!deleting) {
        const next = full.slice(0, text.length + 1);
        setText(next);

        if (next === full) setTimeout(() => setDeleting(true), 1800);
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
    <section className="relative isolate flex min-h-[92svh] flex-col justify-between overflow-hidden bg-[#050912] px-5 pt-32 pb-0 text-[#f3f1eb] sm:px-6">
      <HeroBackground />

      <div className="mx-auto my-auto w-full max-w-4xl text-left lg:text-center">
        <motion.h1
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0, 1] }}
          className="font-display text-[2.35rem] font-semibold leading-[1.05] tracking-tight sm:text-6xl md:text-7xl"
        >
          Controla a operação.
          <br />
          Conheça a{" "}
          <span className="italic font-normal text-[#b89a62]">
            {text}
            <span className="animate-pulse">|</span>
          </span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.14 }}
          className="mt-6 max-w-xl text-sm leading-relaxed text-[#858b94] sm:text-base lg:mx-auto"
        >
          Karta, Volta e Konta conectam pedidos, cozinha, clientes e finanças.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.22 }}
          className="mt-8 flex flex-wrap items-center gap-3 lg:justify-center"
        >
          <Link
            href="/entrar"
            className="inline-flex items-center gap-2 rounded-full bg-[#b89a62] px-6 py-3.5 text-sm font-semibold text-[#101b30] transition-colors hover:bg-[#c8aa72]"
          >
           Entrar
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#101b30] text-[#b89a62]">
              <ArrowUpRight size={14} />
            </span>
          </Link>

          <a
            href="#margem"
            className="inline-flex items-center gap-2 rounded-full border border-white/[0.14] bg-[#070d19]/50 px-6 py-3.5 text-sm font-medium text-[#f3f1eb]/90 backdrop-blur transition-colors hover:bg-white/[0.04]"
          >
            Descobrir margem agora
          </a>
        </motion.div>
      </div>

      {/* MARQUEE */}
      <div className="relative left-1/2 mt-12 w-screen -translate-x-1/2 overflow-hidden border-y border-white/[0.06] bg-[#050912]/70 py-3 backdrop-blur">
        <div className="flex w-max animate-marquee font-mono-tech text-[10px] uppercase tracking-[0.22em] text-[#858b94]">
          {[0, 1].map((block) => (
            <div key={block} className="flex shrink-0 items-center">
              {[
                "Pedido em 3 toques",
                "Recorrência medida",
                "Lucro é rei",
                "Faturamento é ego",
                "Cozinha em tempo real",
                "Lucro é objectivo",
                "Caixa é realidade",
              ].map((item) => (
                <span
                  key={`${block}-${item}`}
                  className="flex items-center px-6"
                >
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
