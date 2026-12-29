"use client";

import Link from "next/link";
import { Fragment, useRef } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { Plus } from "lucide-react";
import { Button } from "./Button";
import { CTA } from "./cta";
import { Logo } from "@/app/control/_control/Logo";
import { Reveal } from "./Reveal";

function Word({ word, progress, at, step, accent }: { word: string; progress: MotionValue<number>; at: number; step: number; accent: boolean }) {
  const opacity = useTransform(progress, [at, at + step], [0.16, 1]);
  return <motion.span style={{ opacity }} className={accent ? "text-[#101c30]" : "text-[#5e636b]"}>{word} </motion.span>;
}

export function Statement() {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.9", "end 0.45"] });
  const words = "Faturamento é ego. Lucro é rei.".split(" ");
  return (
    <section className="lp-wrap py-20 sm:py-28">
      <p ref={ref} className="mx-auto max-w-[640px] text-center text-[clamp(30px,4vw,44px)] font-semibold leading-[1.12] tracking-[-0.045em]">
        {words.map((w, i) => (
          <Fragment key={i}>
            {i === 3 && <br />}
            <Word word={w} progress={scrollYProgress} at={i / words.length} step={1 / words.length} accent={i > 2} />
          </Fragment>
        ))}
      </p>
    </section>
  );
}

const QUESTIONS = [
  ["Quanto tempo dura o diagnóstico?", "Cerca de 30 minutos, sobre as vendas, os custos e a operação."],
  ["Quem realiza?", "A equipa da Growy, contigo."],
  ["Como me preparar?", "Traz uma ideia das vendas do mês, do que gastas em produtos e das despesas fixas. Não precisa de estar tudo organizado."],
  ["Posso levar alguém?", "Sim. Quanto mais perto da operação essa pessoa estiver, melhor."],
  ["É personalizado?", "Sim. O que propomos parte do que encontrarmos no teu restaurante."],
  ["O cliente precisa de instalar uma app?", "Não. Lê o QR da mesa e o menu abre no telemóvel."],
  ["Substitui o software de faturação AGT?", "Não. O Growy OS trata do menu, da cozinha e da gestão. A faturação certificada continua no teu software."],
];

export function Faq() {
  return (
    <section id="perguntas" className="mx-auto max-w-[868px] scroll-mt-24 px-6 py-20 sm:py-28">
      <Reveal><h2 className="text-center text-[clamp(32px,4.4vw,52px)] font-semibold leading-[1.1] tracking-[-0.045em]">Perguntas frequentes</h2></Reveal>
      <div className="mt-10 sm:mt-14">
        {QUESTIONS.map(([q, a]) => (
          <details key={q} name="faq" className="lp-faq group border-b border-[#101c30]/10">
            <summary className="flex list-none items-center justify-between gap-4 py-5 text-[16px] font-medium sm:py-6 sm:text-[18px]">
              {q}<Plus size={20} strokeWidth={2.2} className="shrink-0 transition-transform duration-300 group-open:rotate-45" />
            </summary>
            <p className="max-w-[640px] pb-6 text-[15px] leading-relaxed text-[#5e636b]">{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function Closing() {
  return (
    <section className="lp-wrap border-t border-[#101c30]/10 py-20 text-center sm:py-24">
      <Reveal>
        <h2 className="lp-title mx-auto max-w-[520px]">Sabe quanto ficas, antes do fim do mês.</h2>
        <Button href={CTA.href} className="mt-8">{CTA.label}</Button>
      </Reveal>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-[#101c30]/10 py-10">
      <div className="lp-wrap flex flex-col gap-6 text-[13px] sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Logo height={20} maxWidth={96} />
          <span className="text-[#5e636b]">Growth Partner para restaurantes em Angola.</span>
        </div>
        <nav className="flex flex-wrap gap-x-6 gap-y-2 font-medium">
          <a href="#sistema">Sistema</a><a href="#calculadora">Calculadora</a><a href="#perguntas">Perguntas</a><Link href="/entrar">Entrar</Link>
        </nav>
      </div>
    </footer>
  );
}
