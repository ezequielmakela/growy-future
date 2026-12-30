import { Button } from "./Button";
import { CTA } from "./cta";
import { Reveal } from "./Reveal";
import { Rise } from "./Rise";

const STEPS = [
  ["Diagnóstico", "Olhamos contigo para as vendas, os custos e a operação."],
  ["Implementação", "Montamos o menu, criamos os acessos e formamos a equipa."],
  ["Acompanhamento", "Voltamos aos números e ajustamos o que for preciso."],
];

export function Diagnosis() {
  return (
    <section id="diagnostico" className="scroll-mt-20">
      <div className="lp-wrap py-20 text-center sm:py-28">
        <Rise text="Não é só software." />
        <p className="lp-sub">Entramos no teu restaurante com o sistema e com as pessoas.</p>
        <ol className="mt-12 grid gap-3 text-left md:grid-cols-3 lg:gap-5">
          {STEPS.map(([title, text], i) => (
            <li key={title}>
              <Reveal delay={i * 90} className="h-full">
                <div className="lp-card h-full rounded-2xl p-6 lg:p-8">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e7eaf0] bg-white text-[14px] font-semibold">{i + 1}</span>
                  <h3 className="mt-6 text-[19px] font-semibold tracking-[-0.025em]">{title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-[#4a5568]">{text}</p>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
        <Button href={CTA.href} className="mt-10">{CTA.label}</Button>
      </div>
    </section>
  );
}
