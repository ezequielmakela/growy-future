import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { CTA } from "./cta";

export function Hero() {
  return (
    <section className="lp-hero pb-14 pt-24 sm:pb-16 sm:pt-28">
      <div aria-hidden className="lp-hero-bg" />

      <div className="lp-wrap relative z-10">
        <h1 className="max-w-[620px] text-[clamp(28px,3.8vw,46px)] font-semibold leading-[1.06] tracking-[-0.045em]">
          Vendes todos os dias,
          <br />
          sabes <span className="text-[#80603f]">quanto realmente fica?</span>
        </h1>

        <p className="mt-4 max-w-[430px] text-[15px] leading-relaxed text-[#5e636b]">
          Pedidos, cozinha e vendas num só lugar, e uma equipa que te ajuda a controlar custos e a perceber melhor a margem.
        </p>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <a href={CTA.href} className="lp-primary h-11 px-6 text-[13.5px]">
            {CTA.label} <ArrowRight size={15} />
          </a>
          <a href="#sistema" className="lp-secondary h-11 px-5 text-[13.5px]">
            Ver o sistema
          </a>
        </div>

        <div className="mt-12 w-full max-w-[1000px] sm:mt-14">
          <div
            className="rounded-[24px] p-1.5 sm:rounded-[32px] sm:p-2.5"
            style={{
              background: "linear-gradient(180deg, rgba(162,123,85,.34) 0%, rgba(16,28,48,.14) 46%, rgba(139,144,153,.28) 100%)",
              boxShadow: "inset 0 1px 0 rgba(255,255,255,.6), 0 30px 60px -44px rgba(16,28,48,.28)",
            }}
          >
            <div className="rounded-[18px] bg-[#f3f1eb] p-1.5 sm:rounded-[25px] sm:p-2">
              <div className="overflow-hidden rounded-[14px] border border-[#101c30]/10 bg-white sm:rounded-[19px]">
                <Image
                  src="/dashboard-preview.png"
                  alt="Painel Growy OS"
                  width={1600}
                  height={1000}
                  unoptimized
                  priority
                  className="block h-auto w-full object-contain"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
