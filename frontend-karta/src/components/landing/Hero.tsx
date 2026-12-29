import { ChefHat, LayoutDashboard, QrCode } from "lucide-react";
import { CTA } from "./cta";
import { Button } from "./Button";
import { Dashboard, Scaled } from "./Screens";

/* proporções: título 36 no telemóvel e 56 no computador, botões de 48/52, painel largo com moldura */
export function Hero() {
  return (
    <section className="lp-wrap pt-28 sm:pt-40">
      <div className="lp-rise flex items-center gap-3 text-[14px] text-[#5e636b]">
        <span className="flex -space-x-2">
          {[QrCode, ChefHat, LayoutDashboard].map((Icon, i) => (
            <span key={i} className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#f3f1eb] bg-[#101c30] text-[#f3f1eb]"><Icon size={14} strokeWidth={1.8} /></span>
          ))}
        </span>
        Menu QR, cozinha e gerência
      </div>
      <h1 className="lp-rise mt-5 max-w-[760px] text-[38px] font-semibold leading-[1.1] tracking-[-0.04em] lg:text-[64px]" style={{ animationDelay: "60ms" }}>
        Vendes todos os dias. Sabes quanto ficas?
      </h1>
      <p className="lp-rise mt-5 max-w-[500px] text-[16px] leading-[1.6] text-[#5e636b] lg:text-[18px]" style={{ animationDelay: "120ms" }}>
        Pedidos, cozinha e vendas num só lugar, e uma equipa que te ajuda a controlar custos e a perceber a margem.
      </p>
      <div className="lp-rise mt-8 flex flex-col gap-3 sm:flex-row" style={{ animationDelay: "180ms" }}>
        <Button href={CTA.href}>{CTA.label}</Button>
        <a href="#sistema" className="lp-secondary h-12 px-7 text-[16px] lg:h-14 lg:text-[17px]">Ver o sistema</a>
      </div>

      <div className="lp-rise lp-fade relative mt-10 lg:mt-16" style={{ animationDelay: "260ms" }}>
        <div className="rounded-l-[20px] bg-[#101c30]/[0.06] p-1.5 max-sm:-mr-5 sm:rounded-[28px] sm:p-2.5">
          <div className="overflow-hidden rounded-l-[15px] sm:rounded-[19px]">
            <Scaled width={1100} height={690} min={0.5}><Dashboard /></Scaled>
          </div>
        </div>
      </div>
      <p className="mt-3 text-right text-[12px] text-[#8b9099]">Valores de exemplo</p>
    </section>
  );
}
