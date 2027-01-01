"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "./Button";
import { CTA } from "./cta";
import { Rise } from "./Rise";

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
    <section id="perguntas" className="lp-white scroll-mt-20">
      <div className="mx-auto max-w-[868px] px-6 py-20 sm:py-28">
        <Rise text="Perguntas frequentes" className="lp-title text-center" />
        <div className="mt-10 sm:mt-14">
          {QUESTIONS.map(([q, a]) => (
            <details key={q} name="faq" className="lp-faq group border-b border-[#e7eaf0]">
              <summary className="flex list-none items-center justify-between gap-4 py-5 text-[16px] font-medium sm:text-[17px]">
                {q}<Plus size={20} strokeWidth={2} className="shrink-0 transition-transform duration-300 group-open:rotate-45" />
              </summary>
              <p className="max-w-[640px] pb-5 text-[15px] leading-relaxed text-[#4a5568]">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Closing() {
  return (
    <section className="lp-white">
      <div className="lp-wrap border-t border-[#e7eaf0] py-20 text-center sm:py-24">
        <Rise text="Sabe quanto te fica, todos os dias." className="lp-title mx-auto max-w-[520px]" />
        <Button href={CTA.href} className="mt-8">{CTA.label}</Button>
      </div>
    </section>
  );
}

const COLUMNS: [string, [string, string][]][] = [
  ["Sistema", [["/sistema/menu-qr", "Menu QR"], ["/sistema/cozinha", "Cozinha"], ["/sistema/gerencia", "Gerência"]]],
  ["Para quem", [["/para/restaurantes", "Restaurantes"], ["/para/pizzarias", "Pizzarias"], ["/para/hamburguerias", "Hamburguerias"], ["/para/cafetarias", "Cafetarias"]]],
  ["Growy", [["/#diagnostico", "Diagnóstico"], ["/#calculadora", "Calculadora"], ["/#perguntas", "Perguntas"], ["/entrar", "Entrar"]]],
  ["Legal", [["/legal/termos", "Termos de uso"], ["/legal/privacidade", "Privacidade"]]],
];

export function Footer() {
  return (
    <footer className="bg-[#101c30] text-white">
      <div className="lp-wrap py-14 sm:py-20">
        <nav aria-label="Rodapé" className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4">
          {COLUMNS.map(([title, links]) => (
            <div key={title}>
              <p className="text-[15px] font-semibold">{title}</p>
              <ul className="mt-4 space-y-3 text-[14px]">
                {links.map(([href, label]) => <li key={href}><Link href={href} className="text-white/65 transition-colors hover:text-white">{label}</Link></li>)}
              </ul>
            </div>
          ))}
        </nav>
        <p className="mt-14 border-t border-white/10 pt-6 text-[13px] text-white/55">Growy. Growth Partner para restaurantes em Angola.</p>
      </div>
    </footer>
  );
}
