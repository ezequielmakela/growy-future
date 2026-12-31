import { ChefHat, LayoutDashboard, QrCode } from "lucide-react";
import { CTA } from "./cta";
import { Button } from "./Button";
import { Words } from "./Reveal";
import { Dashboard, Scaled } from "./Screens";

export function Hero() {
  return (
    <section className="lp-wrap pb-6 pt-28 sm:pt-36">
      <div className="lp-rise flex items-center gap-3 text-[14px] text-[#4a5568]">
        <span className="flex -space-x-2">
          {[QrCode, ChefHat, LayoutDashboard].map((Icon, i) => (
            <span key={i} className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#f5f7fa] bg-[#101c30] text-white"><Icon size={14} strokeWidth={1.8} /></span>
          ))}
        </span>
        Menu QR, cozinha e gerência
      </div>
      <h1 className="mt-5 text-[36px] font-semibold leading-[1.1] tracking-[-0.04em] sm:text-[44px] lg:text-[54px]">
        <Words text="Vende mais." />
        <br />
        <Words text="E sabe quanto fica." start={2} />
      </h1>
      <p className="lp-rise mt-5 max-w-[480px] text-[16px] leading-[1.6] text-[#4a5568] lg:text-[17px]" style={{ animationDelay: "200ms" }}>
        Vês o que entrou, o que falta cobrar e quanto sobra depois do custo de cada prato. Assim sabes o que vale a pena vender mais.
      </p>
      <div className="lp-rise mt-8 flex flex-col gap-3 sm:flex-row" style={{ animationDelay: "260ms" }}>
        <Button href={CTA.href}>{CTA.label}</Button>
        <a href="#sistema" className="lp-secondary h-12 px-6 text-[16px]">Ver o sistema</a>
      </div>

      <div className="lp-rise lp-fade relative mt-12 lg:mt-16" style={{ animationDelay: "320ms" }}>
        <div className="rounded-l-[20px] border border-[#e7eaf0] bg-white p-1.5 max-sm:-mr-6 max-sm:border-r-0 sm:rounded-[28px] sm:p-2.5">
          <div className="overflow-hidden rounded-l-[15px] border border-[#e7eaf0] sm:rounded-[19px]">
            <Scaled width={1100} height={690} min={0.5}><Dashboard /></Scaled>
          </div>
        </div>
      </div>
      <p className="mt-3 text-right text-[12px] text-[#8a94a6]">Valores de exemplo</p>
    </section>
  );
}
