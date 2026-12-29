"use client";

import Link from "next/link";
import { Fragment, useRef, useState } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { Calculator as CalcIcon, ChefHat, CircleDollarSign, Plus, Shuffle, TrendingDown, Wallet } from "lucide-react";
import { Button } from "./Button";
import { CTA } from "./cta";
import { Logo } from "@/app/control/_control/Logo";
import { Reveal } from "./Reveal";

const VALUES = ["Controlo", "Operação", "Rentabilidade", "Clareza", "Crescimento"];

export function Values() {
  return (
    <div aria-label={VALUES.join(", ")} className="lp-marquee mt-16 border-y border-[#101c30]/10 py-4 sm:mt-20">
      <div aria-hidden className="lp-track">
        {[0, 1].map((copy) => (
          <div key={copy} className="flex shrink-0">
            {[...VALUES, ...VALUES].map((v, i) => (
              <span key={i} className="flex items-center gap-12 pr-12 text-[15px] font-medium text-[#5e636b]">
                {v}<span className="h-1 w-1 rounded-full bg-[#8b9099]" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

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

const LEAKS = [
  [CalcIcon, "Não saber o custo de cada prato"],
  [CircleDollarSign, "Confundir vendas com lucro"],
  [Shuffle, "Pedidos que se perdem entre a sala e a cozinha"],
  [Wallet, "Não saber o que falta cobrar"],
  [TrendingDown, "Decidir preços por achismo"],
  [ChefHat, "Depender de quem está no turno"],
] as const;

export function Leaks() {
  return (
    <section className="lp-wrap py-16 sm:py-24">
      <Reveal><h2 className="lp-title mx-auto max-w-[520px] text-center">O que sabota o lucro de um restaurante</h2></Reveal>
      <ul className="mt-10 grid grid-cols-2 border-l border-t border-[#101c30]/10 md:grid-cols-3">
        {LEAKS.map(([Icon, text], i) => (
          <li key={text} className="border-b border-r border-[#101c30]/10">
            <Reveal delay={(i % 3) * 90} className="flex flex-col items-center gap-4 px-4 py-8 text-center sm:py-10">
              <Icon size={24} strokeWidth={1.4} />
              <span className="max-w-[190px] text-[14px] leading-snug text-[#5e636b]">{text}</span>
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  );
}

const STEPS = [
  ["Diagnóstico", "Olhamos para os custos, a operação e as vendas, e mostramos onde a margem se perde."],
  ["Implementação", "Montamos o menu, a cozinha e o painel, e ensinamos a equipa a usar."],
  ["Acompanhamento", "Seguimos os números contigo e ajustamos o que for preciso."],
];

export function Method() {
  return (
    <section id="metodo" className="lp-wrap scroll-mt-20 py-16 sm:py-24">
      <Reveal>
        <h2 className="lp-title max-w-[520px]">Não te deixamos sozinho com o software.</h2>
        <p className="mt-3 text-[15px] text-[#5e636b]">Método Growy 360, em três passos.</p>
      </Reveal>
      <ol className="mt-10 grid md:grid-cols-3 md:gap-8">
        {STEPS.map(([title, text], i) => (
          <li key={title} className="border-t border-[#101c30]/15 py-6">
            <Reveal delay={i * 100}>
              <span className="text-[13px] tabular-nums text-[#8b9099]">0{i + 1}</span>
              <h3 className="mt-6 text-[19px] font-semibold tracking-[-0.025em]">{title}</h3>
              <p className="mt-2 text-[14px] leading-relaxed text-[#5e636b]">{text}</p>
            </Reveal>
          </li>
        ))}
      </ol>
    </section>
  );
}

const kz = (v: number) => `${Math.round(v).toLocaleString("pt-AO")} Kz`;

function Slider({ label, value, max, onChange }: { label: string; value: number; max: number; onChange: (v: number) => void }) {
  return (
    <label className="block">
      <span className="block text-[14px] text-[#5e636b]">{label}</span>
      <span className="mt-1 block text-[24px] font-semibold tabular-nums tracking-[-0.04em]">{kz(value)}</span>
      <input type="range" min={0} max={max} step={50000} value={value} onChange={(e) => onChange(Number(e.target.value))} className="lp-range mt-3 w-full" />
    </label>
  );
}

export function Calculator() {
  const [sales, setSales] = useState(2000000);
  const [cost, setCost] = useState(800000);
  const gross = sales - cost;
  const margin = sales ? (gross / sales) * 100 : 0;
  return (
    <section className="lp-wrap py-16 sm:py-24">
      <Reveal>
        <h2 className="lp-title max-w-[640px]">Faz a conta do teu mês.</h2>
        <p className="mt-3 max-w-[480px] text-[15px] text-[#5e636b]">Move os dois valores e vê o que sobra antes das despesas.</p>
      </Reveal>
      <Reveal delay={100} className="mt-10 grid overflow-hidden rounded-[20px] border border-[#101c30]/10 bg-[#f9f8f4] lg:grid-cols-2">
        <div className="space-y-8 p-6 sm:p-8">
          <Slider label="Vendas do mês" value={sales} max={10000000} onChange={setSales} />
          <Slider label="Custo dos produtos (CMV)" value={cost} max={6000000} onChange={setCost} />
        </div>
        <div aria-live="polite" className="flex flex-col justify-center border-t border-[#101c30]/10 p-6 sm:p-8 lg:border-l lg:border-t-0">
          <p className="text-[14px] text-[#5e636b]">Lucro bruto</p>
          <p className={`mt-1 text-[clamp(30px,3.6vw,40px)] font-semibold tabular-nums leading-none tracking-[-0.05em] ${gross < 0 ? "text-[#9b3b2f]" : ""}`}>{kz(gross)}</p>
          <p className="mt-4 text-[15px]">Margem bruta <b>{margin.toFixed(0)}%</b></p>
          <p className="mt-6 max-w-[360px] text-[14px] leading-relaxed text-[#5e636b]">Renda, salários e outras despesas ainda saem daqui. É isso que vemos contigo no diagnóstico.</p>
          <Button href={CTA.href} className="mt-7 w-full sm:w-fit">{CTA.label}</Button>
        </div>
      </Reveal>
    </section>
  );
}

const QUESTIONS = [
  ["O que acontece no diagnóstico?", "É uma conversa de 30 minutos sobre as vendas, os custos e a operação, para descobrir o que trava o resultado."],
  ["Como me preparo?", "Traz uma ideia das vendas do mês, do que gastas em produtos e das despesas fixas. Não precisa de estar tudo organizado."],
  ["O cliente precisa de instalar uma app?", "Não. Lê o QR da mesa e o menu abre no telemóvel."],
  ["Substitui o software de faturação AGT?", "Não. O Growy OS trata do menu, da cozinha e da gestão. A faturação certificada continua no teu software."],
  ["Quando posso usar o sistema?", "Crias a conta quando quiseres. O acesso abre depois de a Growy confirmar o pagamento."],
];

export function Faq() {
  return (
    <section id="perguntas" className="mx-auto max-w-[720px] scroll-mt-24 px-5 py-16 sm:py-24">
      <Reveal><h2 className="lp-title text-center">Perguntas frequentes</h2></Reveal>
      <div className="mt-10 border-t border-[#101c30]/10">
        {QUESTIONS.map(([q, a]) => (
          <details key={q} name="faq" className="lp-faq group border-b border-[#101c30]/10">
            <summary className="flex list-none items-center justify-between gap-4 py-4 text-[15px] font-medium">
              {q}<Plus size={18} className="shrink-0 text-[#8b9099] transition-transform duration-300 group-open:rotate-45" />
            </summary>
            <p className="max-w-[620px] pb-5 text-[14px] leading-relaxed text-[#5e636b]">{a}</p>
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
          <a href="#sistema">Sistema</a><a href="#metodo">Método</a><a href="#perguntas">Perguntas</a><Link href="/entrar">Entrar</Link>
        </nav>
      </div>
    </footer>
  );
}
