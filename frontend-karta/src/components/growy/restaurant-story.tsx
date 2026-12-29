"use client";

import { LayoutGroup, motion } from "framer-motion";
import { ChefHat, House, Plus, QrCode, Settings, Utensils } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Chip, Line, MUTED, Rings, Window } from "./mock";
import { EASE, useBeat, type Act } from "./stage";

/* Gerência, Cozinha e Menu. Os valores são de exemplo. */
const ICONS = [House, Utensils, QrCode, Settings];
const kz = (v: number) => `${v.toLocaleString("pt-AO")} Kz`;

function Management() {
  const beat = useBeat(450);
  const sales = Math.min(187500, 62000 + beat * 17900);
  return (
    <Window icons={ICONS}>
      <div className="flex gap-2 text-[13px] font-medium">
        <span className="rounded-full bg-[#101c30] px-4 py-2 text-[#f3f1eb]">Hoje</span>
        <span className="rounded-full border border-[#101c30]/10 px-4 py-2">Este mês</span>
      </div>
      <p className={`mt-6 text-[14px] ${MUTED}`}>Total de vendas</p>
      <p className="mt-1 text-[46px] font-semibold tabular-nums leading-none tracking-[-0.045em]">{kz(sales)}</p>
      <div className="mt-6 grid grid-cols-3 gap-3">
        {[["Pedidos", "42"], ["Média por pedido", "4 464 Kz"], ["Falta cobrar", "9 500 Kz"]].map(([k, v]) => (
          <div key={k} className="rounded-2xl border border-[#101c30]/[0.08] p-4">
            <p className={`text-[13px] ${MUTED}`}>{k}</p>
            <p className="mt-1.5 text-[21px] font-semibold tracking-[-0.03em]">{v}</p>
          </div>
        ))}
      </div>
      <div className="mt-6">
        <Line d="M0,118 C60,118 80,80 140,84 C200,90 220,108 280,100 C350,90 360,42 430,46 C500,52 520,70 580,54 C630,40 650,22 700,18" previous="M0,126 C90,126 120,104 200,106 C290,110 340,78 420,82 C510,86 600,66 700,62" />
      </div>
      <p className="mt-7 text-[18px] font-semibold tracking-[-0.02em]">Mais vendidos</p>
      <ul className="mt-2">
        {[["Bitoque", "18", "81 000 Kz"], ["Hambúrguer da casa", "11", "55 000 Kz"], ["Sumo natural", "9", "13 500 Kz"], ["Brownie", "4", "10 000 Kz"]].map(([name, n, v]) => (
          <li key={name} className="flex items-center gap-4 border-b border-[#101c30]/[0.07] py-3.5 text-[15px]">
            <span className="flex-1 font-medium">{name}</span>
            <span className={`w-10 text-right tabular-nums ${MUTED}`}>{n}</span>
            <span className="w-28 text-right font-semibold tabular-nums">{v}</span>
          </li>
        ))}
      </ul>
    </Window>
  );
}

const COLUMNS = ["Recebido", "Em preparo", "Pronto"];
const TICKETS = [
  { id: "Mesa 4", items: "Bitoque, sumo, brownie" },
  { id: "Mesa 7", items: "2 hambúrgueres" },
  { id: "Mesa 2", items: "Salada, água" },
];

function Kitchen() {
  const beat = useBeat(1100);
  const where = [Math.min(2, beat), Math.min(2, Math.max(0, beat - 1)), Math.min(2, Math.max(0, beat - 2))];
  return (
    <Window icons={[ChefHat, House, Utensils]}>
      <p className="text-[22px] font-semibold tracking-[-0.03em]">Cozinha</p>
      <LayoutGroup>
        <div className="mt-5 grid h-[690px] grid-cols-3 gap-3">
          {COLUMNS.map((column, c) => (
            <div key={column} className="rounded-2xl bg-[#101c30]/[0.045] p-3">
              <p className={`px-1 pb-3 text-[13px] ${MUTED}`}>{column}</p>
              <div className="space-y-2.5">
                {TICKETS.map((t, i) =>
                  where[i] !== c ? null : (
                    <motion.div key={t.id} layoutId={t.id} transition={{ duration: 0.6, ease: EASE }} className={`rounded-xl p-4 ${c === 2 ? "bg-[#101c30] text-[#f3f1eb]" : "bg-white shadow-[0_10px_20px_-14px_rgb(16_28_48/0.45)]"}`}>
                      <p className="text-[17px] font-semibold">{t.id}</p>
                      <p className="mt-1 text-[13px] opacity-65">{t.items}</p>
                    </motion.div>
                  ),
                )}
              </div>
            </div>
          ))}
        </div>
      </LayoutGroup>
    </Window>
  );
}

function Menu() {
  return (
    <Rings>
      <div className="relative rounded-[28px] bg-[#f9f8f4] p-8 text-center shadow-[0_30px_50px_-30px_rgb(16_28_48/0.4)]">
        <QRCodeSVG value="https://growygrowth.com" size={170} bgColor="transparent" fgColor="#101c30" />
        <p className="mt-5 text-[16px] font-semibold">Mesa 4</p>
      </div>
      <Chip icon={Plus} label="Bitoque" className="left-[20px] top-[90px]" delay={0.3} />
      <Chip icon={Plus} label="Sumo natural" className="right-[0px] top-[170px]" delay={0.6} />
      <Chip icon={Plus} label="Brownie" className="bottom-[80px] left-[60px]" delay={0.9} />
      <Chip icon={ChefHat} label="Já está na cozinha" className="bottom-[40px] right-[30px]" delay={1.6} />
    </Rings>
  );
}

export const RESTAURANT_ACTS: Act[] = [
  { accent: "O teu dia", title: "num só ecrã", note: "Vendas, pedidos e o que falta cobrar.", layout: "window", scene: <Management /> },
  { accent: "Cada pedido", title: "chega à cozinha", note: "Recebido, em preparo, pronto.", layout: "window", scene: <Kitchen /> },
  { accent: "O cliente pede", title: "pelo QR da mesa", note: "Sem instalar nada.", layout: "center", scene: <Menu /> },
];
