import { CTA } from "./cta";
import { Button } from "./Button";
import { Words } from "./Reveal";
import { Shot } from "./Shot";

export function Hero() {
  return (
    <section className="relative">
      <div aria-hidden className="lp-stripes" />
      <div className="lp-wrap relative pt-28 sm:pt-36">
        <h1 className="max-w-[560px] text-[32px] font-semibold leading-[1.08] tracking-[-0.045em] sm:text-[48px]">
          <Words text="Vendes todos os dias." />
          <br />
          <Words text="Sabes quanto ficas?" start={4} />
        </h1>
        <p className="lp-rise mt-4 max-w-[440px] text-[15px] leading-relaxed text-[#5e636b] sm:text-[16px]" style={{ animationDelay: "380ms" }}>
          Pedidos, cozinha e vendas num só lugar, e uma equipa que te ajuda a controlar custos e a perceber a margem.
        </p>
        <div className="lp-rise mt-7 flex flex-col gap-2.5 sm:flex-row" style={{ animationDelay: "460ms" }}>
          <Button href={CTA.href}>{CTA.label}</Button>
          <a href="#sistema" className="lp-secondary h-11 px-5 text-[14px]">Ver o sistema</a>
        </div>

        <div className="lp-rise lp-fade relative mt-12 sm:mt-16" style={{ animationDelay: "560ms" }}>
          <div className="rounded-[14px] border border-[#101c30]/10 bg-[#f9f8f4] p-1 shadow-[0_30px_60px_-40px_rgb(16_28_48/0.45)] sm:rounded-[20px] sm:p-2">
            <Shot name="dashboard.png" alt="Painel de gerência da Growy" className="rounded-[11px] sm:rounded-[13px]" />
          </div>
        </div>
      </div>
    </section>
  );
}
