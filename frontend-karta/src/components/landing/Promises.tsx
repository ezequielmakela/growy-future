import { ArrowRight } from "lucide-react";
import { Reveal } from "./Reveal";

const CARDS = [
  ["qr", "O cliente pede sem instalar nada."],
  ["sino", "A cozinha vê logo o pedido."],
  ["chave", "Dono e gerente, cada um com o seu acesso."],
  ["equipa", "Uma equipa contigo, não só software."],
];

export function Promises() {
  return (
    <section className="lp-wrap py-20 sm:py-28">
      <Reveal className="text-center">
        <h2 className="lp-title mx-auto max-w-[640px]">Não é só um menu digital.</h2>
        <p className="mx-auto mt-4 max-w-[520px] text-[16px] leading-relaxed text-[#5e636b] lg:text-[18px]">Entramos no teu restaurante com o sistema e com as pessoas.</p>
      </Reveal>
      <div className="mt-12 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-6">
        {CARDS.map(([icon, text], i) => (
          <Reveal key={icon} delay={i * 80} className="flex flex-col items-center rounded-[24px] border border-[#101c30]/[0.08] bg-[#fbfaf7] px-3 pb-7 pt-6 text-center lg:rounded-[28px] lg:px-6 lg:pb-10 lg:pt-9">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/3d/${icon}.webp`} alt="" width={140} height={140} loading="lazy" className="h-24 w-24 drop-shadow-[0_18px_18px_rgb(16_28_48/0.16)] lg:h-[140px] lg:w-[140px]" />
            <h3 className="mt-5 max-w-[220px] text-[15px] font-medium leading-snug tracking-[-0.02em] lg:mt-7 lg:text-[19px]">{text}</h3>
          </Reveal>
        ))}
      </div>
      <div className="mt-10 text-center">
        <a href="#calculadora" className="lp-primary h-12 px-7 text-[16px] lg:h-14 lg:text-[17px]">Fazer as contas<ArrowRight size={17} strokeWidth={1.8} /></a>
        <p className="mt-3 text-[13px] text-[#5e636b]"><b className="text-[#101c30]">Sem instalar apps.</b> Basta a câmara do telemóvel.</p>
      </div>
    </section>
  );
}
