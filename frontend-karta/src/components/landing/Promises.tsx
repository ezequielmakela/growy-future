"use client";

import { QRCodeSVG } from "qrcode.react";
import { Reveal } from "./Reveal";

const Chip = ({ on, children }: { on?: boolean; children: React.ReactNode }) => (
  <span className={`rounded-full px-3.5 py-2 text-[13px] font-medium ${on ? "bg-[#101c30] text-[#f3f1eb]" : "border border-[#101c30]/10 text-[#5e636b]"}`}>{children}</span>
);

const CARDS = [
  {
    title: "O cliente não instala nada.",
    text: "Aponta a câmara ao QR da mesa e o menu abre.",
    art: (
      <span className="lp-card rounded-2xl p-3">
        <QRCodeSVG value="https://app.growygrowth.com" size={76} fgColor="#101c30" bgColor="transparent" />
      </span>
    ),
  },
  {
    title: "Cada um vê só o seu.",
    text: "O dono vê tudo. O gerente gere. A cozinha recebe os pedidos.",
    art: (
      <span className="flex flex-wrap justify-center gap-2">
        <Chip on>Dono</Chip><Chip>Gerente</Chip><Chip>Cozinha</Chip>
      </span>
    ),
  },
  {
    title: "Não ficas sozinho com o software.",
    text: "Primeiro o diagnóstico, depois a implementação e o acompanhamento.",
    art: (
      <span className="w-full max-w-[200px] space-y-2 text-left text-[13px] font-medium">
        {["Diagnóstico", "Implementação", "Acompanhamento"].map((step, i) => (
          <span key={step} className="lp-card flex items-center gap-2.5 rounded-xl px-3 py-2">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#101c30] text-[11px] text-[#f3f1eb]">{i + 1}</span>{step}
          </span>
        ))}
      </span>
    ),
  },
];

/* três cartões: cada um mostra um pedaço real, não um ícone */
export function Promises() {
  return (
    <section className="lp-wrap py-16 sm:py-24">
      <Reveal className="text-center">
        <h2 className="lp-title mx-auto max-w-[560px]">Não é só um menu digital.</h2>
        <p className="mx-auto mt-3 max-w-[480px] text-[16px] leading-relaxed text-[#5e636b]">Entramos no teu restaurante com o sistema e com as pessoas.</p>
      </Reveal>
      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {CARDS.map((c, i) => (
          <Reveal key={c.title} delay={i * 90} className="lp-card flex flex-col rounded-[24px] p-6 text-center">
            <div aria-hidden className="flex h-40 items-center justify-center">{c.art}</div>
            <h3 className="mt-4 text-[18px] font-semibold tracking-[-0.025em]">{c.title}</h3>
            <p className="mx-auto mt-2 max-w-[280px] text-[14px] leading-relaxed text-[#5e636b]">{c.text}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
