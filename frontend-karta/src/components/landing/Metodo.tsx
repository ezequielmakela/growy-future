"use client";

import { useState } from "react";
import { Reveal } from "./Reveal";

/* Fotografias de banco (Pexels, uso comercial livre). Para trocar por fotografias da Growy,
   põe-nas em public/metodo/ e muda o caminho (ex.: "/metodo/diagnostico.jpg"). */
const pexels = (id: string, file = `pexels-photo-${id}`, ext = "jpeg") =>
  `https://images.pexels.com/photos/${id}/${file}.${ext}?auto=compress&cs=tinysrgb&w=1400`;

const PILLARS = [
  { name: "Diagnóstico", text: "Vendas, custos e operação, até encontrar onde o dinheiro se perde.", image: pexels("40468542") },
  { name: "Priorização", text: "Escolhemos o problema que mais pesa, um de cada vez.", image: pexels("38230254") },
  { name: "Estratégia", text: "Desenhamos a solução, com meta e prazo que se podem medir.", image: pexels("7095", "people-coffee-notes-tea", "jpg") },
  { name: "Implementação", text: "Aplicamos contigo: menu, sistema, processos e equipa.", image: pexels("10375828") },
  { name: "Optimização", text: "Comparamos os números e ajustamos o que ainda falha.", image: pexels("4473492") },
];

export function Metodo() {
  const [active, setActive] = useState(0);

  return (
    <>
      {/* computador: painéis que abrem */}
      <Reveal className="hidden lg:block">
        <ol className="mt-12 flex h-[480px] gap-3">
          {PILLARS.map((p, i) => {
            const on = active === i;
            return (
              <li key={p.name} className="min-w-0 basis-0 transition-[flex-grow] duration-700 ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none" style={{ flexGrow: on ? 5 : 1 }}>
                <button type="button" aria-expanded={on} aria-label={`${i + 1}. ${p.name}. ${p.text}`}
                  onPointerEnter={() => setActive(i)} onFocus={() => setActive(i)} onClick={() => setActive(i)}
                  className="relative block h-full w-full overflow-hidden rounded-xl border border-[#e7eaf0] text-left">
                  {/* fechado */}
                  <span aria-hidden className={`absolute inset-0 transition-opacity duration-500 ${on ? "opacity-0" : "opacity-100"}`}>
                    <span className="absolute right-0 top-7 select-none text-[170px] font-semibold leading-none tracking-[-0.06em] text-[#101c30]/[0.05]">{i + 1}</span>
                    <span className="absolute bottom-6 left-1/2 -translate-x-1/2 rotate-180 whitespace-nowrap text-[16px] font-medium tracking-[-0.01em] [writing-mode:vertical-rl]">{p.name}</span>
                  </span>
                  {/* aberto */}
                  <span aria-hidden className={`absolute inset-0 bg-[#101c30] text-white transition-opacity duration-500 ${on ? "opacity-100 delay-100" : "opacity-0"}`}>
                    <img src={p.image} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover saturate-[.7]" />
                    <span className="absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-[#0b1322] via-[#0b1322]/70 to-transparent" />
                    <span className="absolute bottom-7 left-7 block w-[330px]">
                      <span className="block text-[22px] font-semibold tracking-[-0.025em]">{i + 1}. {p.name}</span>
                      <span className="mt-2 block text-[14px] leading-relaxed text-white/75">{p.text}</span>
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </Reveal>

      {/* telemóvel e tablet: cartões com o número quase apagado */}
      <ol className="mx-auto mt-10 grid max-w-[520px] gap-3 lg:hidden">
        {PILLARS.map((p, i) => (
          <li key={p.name}>
            <Reveal delay={i * 60}>
              <div className="relative overflow-hidden rounded-xl border border-[#e7eaf0] bg-white/60 px-5 py-6 shadow-[0_14px_30px_-26px_rgb(16_28_48/0.45)]">
                <span aria-hidden className="absolute -right-2 -top-3 select-none text-[132px] font-semibold leading-none tracking-[-0.06em] text-[#101c30]/[0.05]">{i + 1}</span>
                <h3 className="relative text-[17px] font-semibold tracking-[-0.02em]">{i + 1}. {p.name}</h3>
                <p className="relative mt-1.5 max-w-[17rem] text-[13.5px] leading-relaxed text-[#4a5568]">{p.text}</p>
              </div>
            </Reveal>
          </li>
        ))}
      </ol>
    </>
  );
}
