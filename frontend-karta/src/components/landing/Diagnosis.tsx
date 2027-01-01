import { Button } from "./Button";
import { CTA } from "./cta";
import { Metodo } from "./Metodo";
import { Reveal } from "./Reveal";

/* Método Growy 360. O id fica "diagnostico" porque o header e o rodapé apontam para aqui. */
export function Diagnosis() {
  return (
    <section id="diagnostico" className="scroll-mt-20">
      <div className="lp-wrap py-20 sm:py-28">
        <Reveal>
          <h2 className="lp-title max-w-[820px] text-[#6b7585]">Encontramos <span className="text-[#101c30]">onde o teu lucro se perde</span></h2>
          <p className="lp-sub !mx-0 !max-w-[560px]">Não vendemos software e desaparecemos. Entramos, olhamos para a operação real e arrumamos o que está a travar a margem.</p>
        </Reveal>
        <Metodo />
        <div className="mt-10 text-center lg:text-left">
          <Button href={CTA.href}>{CTA.label}</Button>
        </div>
      </div>
    </section>
  );
}
