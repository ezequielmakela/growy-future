"use client";

import Link from "next/link";
import { Fragment, useRef, useState } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { ArrowRight, Plus } from "lucide-react";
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

const kz = (v: number) => `${Math.round(v).toLocaleString("pt-AO")} Kz`;

function Slider({ label, value, max, onChange }: { label: string; value: number; max: number; onChange: (v: number) => void }) {
  return (
    <label className="block">
      <span className="block text-[14px] opacity-65">{label}</span>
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
    <section id="calculadora" className="scroll-mt-20 px-2 py-8 sm:px-4">
      <div className="mx-auto max-w-[1400px] rounded-[32px] bg-[#101c30] px-4 py-14 text-[#f3f1eb] sm:px-8 sm:py-20">
        <Reveal className="text-center">
          <h2 className="lp-title mx-auto max-w-[640px]">Faz a conta do teu mês.</h2>
          <p className="mx-auto mt-3 max-w-[480px] text-[16px] text-[#f3f1eb]/65">Move os dois valores e vê o que sobra antes das despesas.</p>
        </Reveal>
        <Reveal delay={100} className="mx-auto mt-10 max-w-[560px] space-y-3">
          <div className="space-y-8 rounded-[20px] border border-[#f3f1eb]/10 bg-[#f3f1eb]/[0.05] p-6">
            <Slider label="Vendas do mês" value={sales} max={10000000} onChange={setSales} />
            <Slider label="Custo dos produtos (CMV)" value={cost} max={6000000} onChange={setCost} />
          </div>
          <div aria-live="polite" className="rounded-[20px] border border-[#f3f1eb]/10 bg-[#f3f1eb]/[0.05] p-6 text-center">
            <p className="text-[14px] text-[#f3f1eb]/65">Lucro bruto</p>
            <p className={`mt-2 text-[clamp(34px,5vw,48px)] font-semibold tabular-nums leading-none tracking-[-0.05em] ${gross < 0 ? "text-[#f0a596]" : ""}`}>{kz(gross)}</p>
            <p className="mt-3 text-[15px]">Margem bruta <b>{margin.toFixed(0)}%</b></p>
            <p className="mx-auto mt-4 max-w-[380px] text-[13px] leading-relaxed text-[#f3f1eb]/65">Renda, salários e outras despesas ainda saem daqui. É isso que vemos contigo no diagnóstico.</p>
          </div>
          <a href={CTA.href} className="flex h-[52px] items-center justify-center gap-2 rounded-full bg-[#f3f1eb] text-[16px] font-semibold text-[#101c30] transition-colors hover:bg-white">
            {CTA.label}<ArrowRight size={17} strokeWidth={1.8} />
          </a>
        </Reveal>
      </div>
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
      <div className="lp-card mt-10 rounded-[24px] px-5 [&>details:last-child]:border-b-0">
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
          <a href="#sistema">Sistema</a><a href="#calculadora">Calculadora</a><a href="#perguntas">Perguntas</a><Link href="/entrar">Entrar</Link>
        </nav>
      </div>
    </footer>
  );
}
