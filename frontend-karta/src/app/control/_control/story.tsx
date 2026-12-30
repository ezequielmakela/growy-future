"use client";

import { motion } from "framer-motion";
import { ArrowRightLeft, Banknote, CalendarDays, Check, CreditCard, House, Smartphone, Store, Wallet } from "lucide-react";
import { Chip, MUTED, Rings, Window } from "@/components/growy/mock";
import { EASE, useBeat, type Act } from "@/components/growy/stage";

/* gerir a Growy: o que há para fazer, o que entrou, quem activar. Exemplos, sem clientes reais. */
const ICONS = [House, Store, Wallet, CalendarDays];

function Overview() {
  const beat = useBeat(600);
  const rows = [
    ["03", "jan", "Restaurante B", "A expirar"],
    ["07", "jan", "Restaurante E", "Por activar"],
    ["12", "jan", "Restaurante A", "Visita"],
    ["21", "jan", "Restaurante D", "A expirar"],
    ["24", "jan", "Restaurante C", "Visita"],
    ["28", "jan", "Restaurante F", "A expirar"],
  ];
  return (
    <Window icons={ICONS}>
      <div className="grid grid-cols-3 gap-3">
        {[["Activos", "8"], ["Por activar", "1"], ["A renovar", "2"]].map(([k, v]) => (
          <div key={k} className="rounded-2xl border border-[#101c30]/[0.08] p-4">
            <p className={`text-[13px] ${MUTED}`}>{k}</p>
            <p className="mt-1.5 text-[30px] font-semibold tracking-[-0.04em]">{v}</p>
          </div>
        ))}
      </div>
      <p className="mt-7 text-[18px] font-semibold tracking-[-0.02em]">Para fazer</p>
      <ul className="mt-3 space-y-2.5">
        {rows.slice(0, Math.min(rows.length, beat + 1)).map(([day, month, name, what]) => (
          <motion.li key={name} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, ease: EASE }} className="flex items-center gap-4 rounded-2xl border border-[#101c30]/[0.08] p-3">
            <span className="flex h-12 w-12 flex-col items-center justify-center rounded-xl bg-[#101c30]/[0.06]">
              <span className="text-[16px] font-semibold leading-none">{day}</span>
              <span className={`text-[11px] ${MUTED}`}>{month}</span>
            </span>
            <span>
              <span className="block text-[15px] font-semibold">{name}</span>
              <span className={`block text-[13px] ${MUTED}`}>{what}</span>
            </span>
          </motion.li>
        ))}
      </ul>
    </Window>
  );
}

function Payments() {
  const beat = useBeat(1200);
  const total = 240000 + Math.min(4, beat) * 90000;
  return (
    <Rings>
      <div className="relative w-[250px] rounded-[28px] bg-[#101c30] p-8 text-center text-[#f5f7fa] shadow-[0_30px_50px_-30px_rgb(16_28_48/0.6)]">
        <p className="text-[14px] text-[#8a94a6]">Entrou este mês</p>
        <motion.p key={total} initial={{ opacity: 0.4, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-2 text-[34px] font-semibold tabular-nums tracking-[-0.045em]">
          {total.toLocaleString("pt-AO")}
        </motion.p>
        <p className="text-[14px] text-[#8a94a6]">Kz</p>
      </div>
      <Chip icon={ArrowRightLeft} label="Transferência" className="left-[10px] top-[110px]" delay={0.3} />
      <Chip icon={Smartphone} label="WiPay" className="right-[30px] top-[80px]" delay={0.6} />
      <Chip icon={Banknote} label="Numerário" className="bottom-[100px] left-[40px]" delay={0.9} />
      <Chip icon={CreditCard} label="Kursinha" className="bottom-[70px] right-[20px]" delay={1.2} />
    </Rings>
  );
}

function Activation() {
  const beat = useBeat(1100);
  return (
    <Window icons={ICONS}>
      <p className="text-[22px] font-semibold tracking-[-0.03em]">Clientes</p>
      <ul className="mt-5 space-y-3">
        {["Restaurante A", "Restaurante B", "Restaurante C", "Restaurante D", "Restaurante E", "Restaurante F"].map((name, i) => {
          const on = beat > i;
          return (
            <li key={name} className="flex items-center justify-between rounded-2xl border border-[#101c30]/[0.08] p-4">
              <span>
                <span className="block text-[16px] font-semibold">{name}</span>
                <span className={`block text-[13px] ${MUTED}`}>{on ? "90 dias de acesso" : "Registo novo"}</span>
              </span>
              <motion.span animate={on ? { scale: [1, 1.12, 1] } : {}} className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-medium ${on ? "bg-[#101c30] text-[#f5f7fa]" : "border border-[#101c30]/15"}`}>
                {on && <Check size={14} />}
                {on ? "Activo" : "Pendente"}
              </motion.span>
            </li>
          );
        })}
      </ul>
    </Window>
  );
}

export const CONTROL_ACTS: Act[] = [
  { accent: "O que fazer hoje,", title: "logo à entrada", note: "Quem activar, quem renovar, quem contactar.", layout: "window", scene: <Overview /> },
  { accent: "Cada pagamento", title: "no seu lugar", note: "O que entrou e por que método.", layout: "center", scene: <Payments /> },
  { accent: "Activas o acesso", title: "quando o dinheiro chega", note: "Um clique e o restaurante abre.", layout: "window", scene: <Activation /> },
];
