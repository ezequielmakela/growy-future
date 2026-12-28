import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Reveal, Words } from "@/components/Motion";

export function CtaFinal() {
  return (
    <section className="relative overflow-hidden border-t border-marfim/[0.06] bg-tinta px-5 py-20 text-marfim sm:px-6 sm:py-24">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-64 bg-[radial-gradient(ellipse_at_bottom,rgba(162,123,85,0.12),transparent_70%)]"
      />
      <div className="relative mx-auto max-w-2xl text-center">
        <Reveal>
          <h2 className="font-display text-2xl font-semibold leading-tight tracking-[-0.025em] sm:text-4xl">
            <Words text="Crescer é aumentar os números e" />{" "}
            <span className="text-bronze">
              <Words text="não perder o controlo do négocio." delay={0.15} />
            </span>
          </h2>
         

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/registar"
              className="inline-flex items-center gap-2 rounded-full bg-bronze px-6 py-3.5 text-sm font-semibold text-tinta transition-colors hover:bg-[#b38a62]"
            >
              Criar conta
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-tinta text-bronze">
                <ArrowUpRight size={14} />
              </span>
            </Link>

            <Link
              href="/entrar"
              className="inline-flex items-center gap-2 rounded-full border border-marfim/15 px-6 py-3.5 text-sm font-medium text-marfim/90 transition-colors hover:bg-marfim/[0.05]"
            >
              Entrar
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
