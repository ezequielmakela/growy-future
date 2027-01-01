import { ArrowRight } from "lucide-react";
import { Reveal } from "./Reveal";
import { Rise } from "./Rise";

const CARDS = [
  ["dinheiro", "Vês o que entrou e o que falta cobrar."],
  ["barras", "Sabes quanto sobra do que vendes."],
  ["campainha", "A cozinha vê logo o pedido."],
  ["qr", "Ticket médio mais alto sem esforço."],
];

export function Promises() {
  return (
    <section className="lp-white">
      <div className="lp-wrap py-20 text-center sm:py-28">
        <Rise text="Menos correria na sala, mais clareza no caixa." />
        <p className="lp-sub">Não é só tecnologia, é a operação do teu restaurante a trabalhar a favor da margem.</p>
        <div className="mt-12 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">
          {CARDS.map(([icon, text], i) => (
            <Reveal key={icon} delay={i * 80} className="h-full">
              <div className="lp-card flex h-full flex-col items-center rounded-2xl px-3 pb-7 pt-6 lg:px-6 lg:pb-9 lg:pt-8">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/3d/${icon}.webp`} alt="" width={120} height={120} loading="lazy" className="h-24 w-24 drop-shadow-[0_14px_14px_rgb(16_28_48/0.13)] lg:h-[120px] lg:w-[120px]" />
                <h3 className="mt-5 max-w-[200px] text-[15px] font-medium leading-snug tracking-[-0.02em] lg:mt-6 lg:text-[17px]">{text}</h3>
              </div>
            </Reveal>
          ))}
        </div>
        <a href="#calculadora" className="lp-primary mt-10 h-12 px-6 text-[16px]">Fazer as contas<ArrowRight size={17} strokeWidth={1.8} /></a>
        <p className="mt-3 text-[13px] text-[#4a5568]">Implementação acompanhada pela<b className="text-[#101c30]"> Growy</b></p>
      </div>
    </section>
  );
}
