import { Reveal } from "@/components/Motion";

const ITEMS = [
  { title: "Sala cheia.", sub: "Caixa vazia." },
  { title: "Vende bem.", sub: "Lucra pouco." },
  { title: "No fim do mês,", sub: "o número não bate." },
];

export function ErroSection() {
  return (
    <section className="border-t border-tinta/10 bg-marfim px-5 py-20 text-tinta sm:px-6 sm:py-24">
      <div className="mx-auto max-w-5xl">
        <Reveal>
         
          <h2 className="mt-3 max-w-xl font-display text-2xl font-semibold leading-tight tracking-[-0.025em] sm:text-4xl">
            O erro que a maioria dos donos comete.
          </h2>
        </Reveal>

        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          {ITEMS.map((item, i) => (
            <Reveal key={item.title} delay={i * 0.08}>
              <div className="h-full rounded-2xl border border-tinta/10 bg-card-light p-6">
                <p className="font-display text-xl font-semibold leading-tight tracking-[-0.02em] sm:text-2xl">
                  {item.title}
                </p>
                <p className="mt-1 font-display text-xl font-semibold leading-tight tracking-[-0.02em] text-[#5E636B] sm:text-2xl">
                  {item.sub}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
