import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Reveal, Words } from "@/components/Motion";

export function CtaFinal() {
  return (
    <section
      aria-label="CTA final"
      className="bg-[#F3F1EB] px-5 pb-16 pt-2 sm:px-6 sm:pb-20"
    >
      <div className="mx-auto max-w-[1040px] overflow-hidden rounded-[28px] bg-[#101C30] px-6 py-14 text-center text-[#F3F1EB] sm:px-12 sm:py-16">
        <Reveal from="bottom">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#A27B55]">
            Growy OS · Growth Partner
          </p>
          <h2 className="mx-auto mt-3 max-w-[600px] font-display text-[26px] font-semibold leading-[1.12] tracking-[-0.03em] text-[#F3F1EB] sm:text-[38px]">
            <Words text="A tua operação pode estar no piloto automático em semanas." />
          </h2>
          <p className="mx-auto mt-3 max-w-[460px] text-[14px] leading-[1.6] text-[#8B9099]">
            Diagnóstico de 30 minutos para descobrir o que trava as tuas vendas
            e onde está a fuga de margem.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/registar"
              className="btn-shine inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#F3F1EB] px-7 text-[14px] font-semibold text-[#101C30] transition hover:bg-white"
            >
              Pedir diagnóstico
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#A27B55] text-[#F3F1EB]">
                <ArrowRight size={13} />
              </span>
            </Link>

            <Link
              href="/entrar"
              className="inline-flex h-12 items-center justify-center rounded-full border border-[#F3F1EB]/20 px-6 text-[14px] font-medium text-[#F3F1EB] transition hover:bg-[#F3F1EB]/[0.06]"
            >
              Entrar
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
