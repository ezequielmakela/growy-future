"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";

export function AuthShell({
  headline,
  accent,
  points,
  children,
}: {
  headline: string;
  accent: string;
  points: string[];
  children: React.ReactNode;
}) {
  return (
    <main className="grid min-h-[100svh] bg-[#050912] text-[#f3f1eb] lg:grid-cols-[1.05fr_1fr]">
      {/* painel de marca: só desktop */}
      <aside className="relative m-3 hidden overflow-hidden rounded-[28px] bg-[#0a1222] p-14 lg:flex lg:flex-col lg:justify-end">
        <div
          aria-hidden
          className="absolute inset-0 bg-[repeating-linear-gradient(90deg,transparent_0_11px,rgba(255,255,255,0.035)_11px_12px)] [mask-image:linear-gradient(to_top,black,transparent_80%)]"
        />
        <motion.div
          aria-hidden
          className="absolute -bottom-40 left-1/2 h-[460px] w-[640px] -translate-x-1/2 rounded-full bg-[#1d4a8f] blur-[120px]"
          animate={{ opacity: [0.35, 0.65, 0.35] }}
          transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
        />
        <div className="relative">
          <h2 className="font-display text-5xl font-semibold leading-[1.05] tracking-[-0.03em]">
            {headline}
            <br />
            <span className="font-normal italic text-[#b89a62]">{accent}</span>
          </h2>
          <ol className="mt-10 space-y-4">
            {points.map((p, i) => (
              <li key={p} className="flex items-center gap-4 text-sm text-white/65">
                <span className="w-5 tabular-nums text-[#b89a62]">0{i + 1}</span>
                {p}
              </li>
            ))}
          </ol>
        </div>
      </aside>

      <section className="flex flex-col px-6 py-8">
        <Link
          href="/"
          className="inline-flex w-fit items-center gap-2 text-sm text-white/45 transition-colors hover:text-white"
        >
          <ArrowLeft size={15} /> Voltar
        </Link>
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto my-auto w-full max-w-sm py-10"
        >
          {children}
        </motion.div>
      </section>
    </main>
  );
}
