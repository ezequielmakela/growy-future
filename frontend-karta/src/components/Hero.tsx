"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, CheckCircle2 } from "lucide-react";
import { HeroBackground } from "@/components/HeroBackground";

const WORDS = ["improviso.", "planilhas.", "sorte.", "achismos."];
const EASE = [0.22, 1, 0.36, 1] as const;

const BARS = [42, 68, 54, 88, 72, 60, 96];

function AdminMockup() {
  return (
    <div className="relative mx-auto mt-12 w-full max-w-[920px] sm:mt-16">
      {/* glow por trás */}
      <div
        aria-hidden
        className="pointer-events-none absolute -inset-x-10 -top-10 bottom-0 -z-10 rounded-[40px] bg-[radial-gradient(ellipse_at_center,rgba(162,123,85,0.10),transparent_65%)]"
      />

      <motion.div
        initial={{ opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.25, ease: EASE }}
        className="relative rounded-2xl border border-marfim/[0.08] bg-[#0D1A2E] p-2 shadow-[0_40px_90px_-40px_rgba(0,0,0,0.85)]"
      >
        <div className="overflow-hidden rounded-xl border border-marfim/[0.06] bg-[#0F1D33]">
          {/* barra superior */}
          <div className="flex items-center gap-2 border-b border-marfim/[0.06] px-4 py-2.5">
            <span className="h-2 w-2 rounded-full bg-marfim/15" />
            <span className="h-2 w-2 rounded-full bg-marfim/15" />
            <span className="h-2 w-2 rounded-full bg-marfim/15" />
            <span className="ml-3 truncate font-mono text-[10px] tracking-[0.06em] text-cinza">
              app.growygrowth.com/admin/teu-restaurante
            </span>
          </div>

          <div className="grid md:grid-cols-[168px_1fr]">
            {/* sidebar */}
            <aside className="hidden flex-col gap-1 border-r border-marfim/[0.06] p-3 md:flex">
              <p className="px-2 pb-2 text-[10px] uppercase tracking-[0.16em] text-cinza">
                Teu restaurante
              </p>
              {["Visão geral", "Cardápio", "QR Codes", "Identidade"].map((label, i) => (
                <span
                  key={label}
                  className={`rounded-lg px-2.5 py-1.5 text-[11.5px] ${
                    i === 0 ? "bg-bronze/15 text-bronze" : "text-cinza"
                  }`}
                >
                  {label}
                </span>
              ))}
            </aside>

            {/* main */}
            <div className="p-4 sm:p-5">
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                <div className="col-span-2 rounded-xl border border-marfim/[0.06] bg-tinta/60 p-3.5 sm:col-span-1">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-cinza">
                    Faturamento hoje
                  </p>
                  <p className="mt-2 font-display text-[22px] font-semibold leading-none tabular-nums text-marfim sm:text-[26px]">
                    453 900 <span className="text-xs font-normal text-cinza">Kz</span>
                  </p>
                  <p className="mt-2 text-[11px] text-bronze">▲ 9% vs. ontem</p>
                </div>

                <div className="rounded-xl border border-marfim/[0.06] bg-tinta/60 p-3.5">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-cinza">
                    Pedidos hoje
                  </p>
                  <p className="mt-2 font-display text-[22px] font-semibold leading-none tabular-nums text-marfim">
                    25
                  </p>
                  <p className="mt-2 text-[11px] text-cinza">18 pagos · 7 pendentes</p>
                </div>

                <div className="rounded-xl border border-marfim/[0.06] bg-tinta/60 p-3.5">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-cinza">
                    Ticket médio
                  </p>
                  <p className="mt-2 font-display text-[22px] font-semibold leading-none tabular-nums text-marfim">
                    18 156 <span className="text-xs font-normal text-cinza">Kz</span>
                  </p>
                  <p className="mt-2 text-[11px] text-cinza">Média por pedido pago</p>
                </div>
              </div>

              {/* gráfico */}
              <div className="mt-3 rounded-xl border border-marfim/[0.06] bg-tinta/60 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-cinza">
                    Vendas · últimos 7 dias
                  </p>
                  <p className="font-mono text-[10px] text-bronze">+18%</p>
                </div>
                <div className="flex h-24 items-end gap-2">
                  {BARS.map((h, i) => (
                    <motion.div
                      key={i}
                      initial={{ height: 0 }}
                      animate={{ height: `${h}%` }}
                      transition={{ duration: 0.7, delay: 0.5 + i * 0.06, ease: EASE }}
                      className="flex-1 rounded-t-sm bg-bronze/70"
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* cartões flutuantes */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.7, ease: EASE }}
        className="absolute -right-3 top-8 hidden items-center gap-2 rounded-xl border border-marfim/[0.1] bg-[#132340] px-3.5 py-2.5 shadow-[0_20px_40px_-20px_rgba(0,0,0,0.8)] sm:flex lg:-right-8"
      >
        <CheckCircle2 size={15} className="text-bronze" />
        <div>
          <p className="text-[11px] font-medium text-marfim">Mesa 04 · #GRW-8A2F</p>
          <p className="text-[10px] text-cinza">Pago · 12 500 Kz</p>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.9, ease: EASE }}
        className="absolute -bottom-5 -left-3 hidden rounded-xl border border-marfim/[0.1] bg-[#132340] px-3.5 py-2.5 shadow-[0_20px_40px_-20px_rgba(0,0,0,0.8)] sm:block lg:-left-8"
      >
        <p className="text-[10px] uppercase tracking-[0.14em] text-cinza">Margem média</p>
        <p className="mt-0.5 font-display text-lg font-semibold tabular-nums text-bronze">32%</p>
      </motion.div>
    </div>
  );
}

export function Hero() {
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
        if (next === full) setTimeout(() => setDeleting(true), 1700);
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
    <section className="relative isolate overflow-hidden bg-tinta px-5 pb-10 pt-28 text-marfim sm:px-6 sm:pt-32">
      <HeroBackground />

      <div className="mx-auto max-w-4xl text-center">


        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.05, ease: EASE }}
          className="mx-auto mt-5 max-w-3xl font-display text-[2.15rem] font-semibold leading-[1.08] tracking-[-0.03em] sm:text-5xl md:text-6xl"
        >
          O teu restaurante não deve depender de{" "}
          <span className="text-bronze">
            {text}
            <span className="animate-pulse">|</span>
          </span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.14 }}
          className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-cinza sm:text-base"
        >
          Karta, Cozinha e Gerência no mesmo sistema, do pedido na mesa ao lucro
          que fica.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.22 }}
          className="mt-7 flex flex-wrap items-center justify-center gap-3"
        >
          <Link
            href="/registar"
            className="inline-flex items-center gap-2 rounded-full bg-bronze px-6 py-3.5 text-sm font-semibold text-tinta transition-colors hover:bg-[#b38a62]"
          >
            Criar conta
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-tinta text-bronze">
              <ArrowUpRight size={14} />
            </span>
          </Link>

          <Link
            href="/entrar"
            className="inline-flex items-center gap-2 rounded-full border border-marfim/15 bg-tinta/40 px-6 py-3.5 text-sm font-medium text-marfim/90 backdrop-blur transition-colors hover:bg-marfim/[0.05]"
          >
            Entrar
          </Link>
        </motion.div>


      </div>

      <AdminMockup />
    </section>
  );
}
