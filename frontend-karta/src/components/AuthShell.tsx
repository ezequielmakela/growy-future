// frontend-karta/src/components/AuthShell.tsx
"use client";

import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { HeroBackground } from "@/components/HeroBackground";
import { Words } from "@/components/Motion";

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
    <main className="relative isolate grid min-h-[100svh] text-[#f3f1eb] lg:grid-cols-[1.05fr_1fr]">
      <HeroBackground />

      <aside className="hidden p-14 lg:flex lg:flex-col lg:justify-center">
        <div className="mx-auto w-full max-w-md">
          <Image
            src="/logo.jpg"
            alt="Growy"
            width={120}
            height={34}
            unoptimized
            className="mb-10 h-8 w-auto brightness-0 invert"
          />
          <h2 className="font-display text-5xl font-semibold leading-[1.05] tracking-[-0.03em]">
            <Words text={headline} />
            <br />
            <Words
              text={accent}
              delay={0.25}
              className="font-normal italic text-[#b89a62]"
            />
          </h2>
          <ol className="mt-10 space-y-4">
            {points.map((p, i) => (
              <li key={p} className="flex items-center gap-4 text-sm text-[#858b94]">
                <span className="w-5 tabular-nums text-[#b89a62]">0{i + 1}</span>
                {p}
              </li>
            ))}
          </ol>
        </div>
      </aside>

      <section className="flex flex-col px-6 py-8">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex w-fit items-center gap-2 text-sm text-[#858b94] transition-colors hover:text-[#f3f1eb]"
          >
            <ArrowLeft size={15} /> Voltar
          </Link>
          <Image
            src="/logo.jpg"
            alt="Growy"
            width={96}
            height={28}
            unoptimized
            className="h-6 w-auto brightness-0 invert lg:hidden"
          />
        </div>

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
