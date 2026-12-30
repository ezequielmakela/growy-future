import { Button } from "./Button";
import { CTA } from "./cta";
import { Metodo } from "./Metodo";
import { Rise } from "./Rise";

/* Método Growy 360. O id fica "diagnostico" porque o header e o rodapé apontam para aqui. */
export function Diagnosis() {
  return (
    <section id="diagnostico" className="scroll-mt-20">
      <div className="lp-wrap py-20 sm:py-28">
        <div className="text-center lg:text-left">
          <Rise text="Primeiro o problema certo." />
          <p className="lp-sub lg:!mx-0">O Método 360 encontra o que está a custar dinheiro e resolve-o, em 5 etapas.</p>
        </div>
        <Metodo />
        <div className="mt-10 text-center lg:text-left">
          <Button href={CTA.href}>{CTA.label}</Button>
        </div>
      </div>
    </section>
  );
}
