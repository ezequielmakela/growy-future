"use client";

import Link from "next/link";
import { Fragment, useRef, useState } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { ArrowRight, Plus } from "lucide-react";
import { CTA } from "./cta";
import { Reveal } from "./Reveal";

const VALUES = ["Controlo", "Operação", "Rentabilidade", "Clareza", "Crescimento"];

export function Values() {
  return (
    <div aria-label={VALUES.join(", ")} className="lp-marquee border-y border-[#101c30]/10 py-3.5">
      <div aria-hidden className="lp-track">
        {[0, 1].map((copy) => (
          <div key={copy} className="flex shrink-0">
            {[...VALUES, ...VALUES].map((v, i) => (
              <span key={i} className="flex items-center gap-7 pr-7 text-[13px] font-medium uppercase tracking-[0.12em] text-[#8b9099]">
                {v}
                <span className="h-1 w-1 rounded-full bg-[#a27b55]" />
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
  return <motion.span style={{ opacity }} className={accent ? "text-[#80603f]" : ""}>{word} </motion.span>;
}

export function Statement() {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.9", "end 0.45"] });
  const words = "".split(" ");
  return (
    <section className="lp-wrap py-20 sm:py-32">
      <p ref={ref} className="mx-auto max-w-[760px] text-center text-[clamp(28px,4.4vw,56px)] font-semibold leading-[1.06] tracking-[-0.05em]">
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



export function Method() {
  return (
    <section id="metodo" className="">

    </section>
  );
}

const kz = (v: number) => `${Math.round(v).toLocaleString("pt-AO")} Kz`;

function Slider({ label, value, max, onChange }: { label: string; value: number; max: number; onChange: (v: number) => void }) {
  return (
    <label className="block">
      <span className="block text-[13px] text-[#5e636b]">{label}</span>
      <span className="mt-1 block text-[22px] font-semibold tabular-nums tracking-[-0.04em]">{kz(value)}</span>
      <input type="range" min={0} max={max} step={50000} value={value} onChange={(e) => onChange(Number(e.target.value))} className="lp-range mt-2 w-full" />
    </label>
  );
}

export function Calculator() {
  const [sales, setSales] = useState(2000000);
  const [cost, setCost] = useState(800000);
  const gross = sales - cost;
  const margin = sales ? (gross / sales) * 100 : 0;

  return (
    <section className="lp-wrap py-20 sm:py-28">
      <Reveal>
        <h2 className="lp-title max-w-[560px]">Faz a conta do teu mês.</h2>
        <p className="lp-lead mt-3 max-w-[440px]">Move os dois valores e vê o que sobra antes das despesas.</p>
      </Reveal>

      <Reveal delay={100} className="mt-9 grid overflow-hidden rounded-[24px] border border-[#101c30]/10 bg-[#f9f8f4] lg:grid-cols-2">
        <div className="space-y-8 p-6 sm:p-8">
          <Slider label="Vendas do mês" value={sales} max={10000000} onChange={setSales} />
          <Slider label="Custo dos produtos (CMV)" value={cost} max={6000000} onChange={setCost} />
        </div>
        <div aria-live="polite" className="flex flex-col justify-center border-t border-[#101c30]/10 p-6 sm:p-8 lg:border-l lg:border-t-0">
          <p className="text-[13px] text-[#5e636b]">Lucro bruto</p>
          <p className={`mt-1 text-[clamp(28px,3.6vw,40px)] font-semibold tabular-nums leading-none tracking-[-0.05em] ${gross < 0 ? "text-[#9b3b2f]" : ""}`}>{kz(gross)}</p>
          <p className="mt-3 text-[15px]">Margem bruta <b className="text-[#80603f]">{margin.toFixed(0)}%</b></p>
          <p className="mt-5 max-w-[340px] text-[13px] leading-relaxed text-[#5e636b]">Renda, salários e outras despesas ainda saem daqui. É isso que vemos contigo no diagnóstico.</p>
          <a href={CTA.href} className="lp-primary mt-7 h-11 w-full px-6 text-[13px] sm:w-fit">
            {CTA.label} <ArrowRight size={15} />
          </a>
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
    <section id="perguntas" className="mx-auto max-w-[820px] scroll-mt-24 px-5 py-14 sm:py-20">
      <Reveal>
        <h2 className="lp-title text-center">Perguntas frequentes</h2>
      </Reveal>
      <div className="mt-8 border-t border-[#101c30]/10">
        {QUESTIONS.map(([q, a]) => (
          <details key={q} name="faq" className="lp-faq group border-b border-[#101c30]/10">
            <summary className="flex list-none items-center justify-between gap-4 py-4 text-[15px] font-medium">
              {q}
              <Plus size={18} className="shrink-0 text-[#80603f] transition-transform duration-300 group-open:rotate-45" />
            </summary>
            <p className="max-w-[600px] pb-5 text-[13.5px] leading-relaxed text-[#5e636b]">{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function Closing() {
  return (
    <section className="lp-wrap py-14 sm:py-20">
      <Reveal className="rounded-[26px] bg-[#e4d9ca] px-6 py-12 text-center sm:py-16">
        <h2 className="lp-title mx-auto max-w-[540px]">Sabe quanto realmente fica, antes do fim do mês.</h2>
        <a href={CTA.href} className="lp-primary mt-7 h-11 px-6 text-[13.5px]">
          {CTA.label} <ArrowRight size={15} />
        </a>
      </Reveal>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="overflow-hidden border-t border-[#101c30]/10 pt-10">
      <div className="lp-wrap flex flex-col gap-6 text-[13px] sm:flex-row sm:justify-between">
        <p className="max-w-[240px] text-[#5e636b]">Growth Partner para gastronomia angolana.</p>
        <nav className="flex flex-wrap gap-x-6 gap-y-2 font-medium">
          <a href="#sistema">Sistema</a>
          <a href="#metodo">Método</a>
          <a href="#perguntas">Perguntas</a>
          <Link href="/entrar">Entrar</Link>
        </nav>
      </div>
      <p aria-hidden className="mt-8 select-none text-center text-[clamp(72px,17vw,210px)] font-semibold leading-[0.85] tracking-[-0.07em] text-[#101c30]">
        Growy
      </p>
    </footer>
  );
}
