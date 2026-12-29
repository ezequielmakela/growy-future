"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { HeroBackground } from "@/components/HeroBackground";

const WORDS = ["promoções.", "sorte.", "achismos.", "improviso.", "planilhas."];
const EASE = [0.22, 1, 0.36, 1] as const;

function InlineTypewriter() {
  const [wordIndex, setWordIndex] = useState(0);
  const [text, setText] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const full = WORDS[wordIndex];
    const speed = deleting ? 28 : 65;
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
    <span className="text-[#A27B55]">
      {text}
      <span className="ml-0.5 inline-block h-[0.88em] w-[2px] translate-y-[0.1em] bg-[#A27B55]" />
    </span>
  );
}

export function Hero() {
  return (
    <section className="relative isolate overflow-hidden px-5 pb-14 pt-28 text-[#101C30] sm:px-6 sm:pb-16 sm:pt-36">
      <HeroBackground />

      <div className="mx-auto max-w-[1040px]">
        {/* Título alinhado à esquerda */}
        <div className="max-w-[760px] text-left">
          <motion.h1
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.04, ease: EASE }}
            className="font-display text-[32px] font-semibold leading-[1.08] tracking-[-0.04em] text-[#101C30] sm:text-[46px] md:text-[54px]"
          >
            O teu restaurante não pode depender de{" "}
            <InlineTypewriter />
          </motion.h1>
        </div>

        {/* Subtítulo e ações */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1, ease: EASE }}
          className="mt-5 flex flex-col items-start justify-between gap-6 md:flex-row md:items-end"
        >
          <p className="max-w-[540px] text-[15px] leading-[1.65] text-[#5E636B] sm:text-[16.5px]">
            Ajudamos-te a controlar custos, organizar a operação e acompanhar os
            números para saberes quanto o teu restaurante realmente lucra.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/registar"
              className="btn-shine inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#101C30] px-6 text-[14px] font-semibold text-[#F3F1EB] shadow-[0_10px_24px_-14px_rgba(16,28,48,0.5)] transition-colors hover:bg-[#15243D]"
            >
              Pedir diagnóstico
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#A27B55] text-[#F3F1EB]">
                <ArrowRight size={13} />
              </span>
            </Link>

            <Link
              href="#sistemas"
              className="inline-flex h-12 items-center justify-center rounded-full border border-[#101C30]/15 bg-[#F3F1EB]/80 px-6 text-[14px] font-medium text-[#101C30] backdrop-blur transition-colors hover:bg-white"
            >
              Como trabalhamos
            </Link>
          </div>
        </motion.div>

        {/* Dashboard limpo com rim estilo AbacatePay, sem notificações nem topbar falsa */}
        <motion.div
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.18, ease: EASE }}
          className="relative mx-auto mt-12 w-full max-w-[1040px] sm:mt-14"
        >
          <div
            className="rounded-[28px] p-2 sm:rounded-[36px] sm:p-3"
            style={{
              background:
                "linear-gradient(180deg, rgba(162,123,85,0.28) 0%, rgba(16,28,48,0.12) 48%, rgba(139,144,153,0.24) 100%)",
              boxShadow:
                "inset 0 1px 0 rgba(255,255,255,0.65), 0 24px 60px -42px rgba(16,28,48,0.28)",
            }}
          >
            <div className="rounded-[22px] bg-[#F3F1EB]/92 p-1.5 sm:rounded-[30px] sm:p-2.5">
              <div className="overflow-hidden rounded-[17px] border border-[#101C30]/08 bg-white sm:rounded-[24px]">
                <Image
                  src="/dashboard-preview.png"
                  alt="Painel Growy OS"
                  width={1600}
                  height={1000}
                  unoptimized
                  priority
                  className="block h-auto w-full object-contain"
                />
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
