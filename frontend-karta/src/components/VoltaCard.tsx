"use client";

import { motion } from "framer-motion";
import { Coffee, Gift } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

const EASE = [0.22, 1, 0.36, 1] as const;

export interface VoltaCardProps {
  restaurant: string;
  customer: string;
  visits: number; // visitas pagas este mês (vem do servidor)
  goal?: number;
  reward: string;
  code: string; // identificador do cartão, lido pelo staff
  validUntil: string;
}

export function VoltaCard({
  restaurant,
  customer,
  visits,
  goal = 4,
  reward,
  code,
  validUntil,
}: VoltaCardProps) {
  const done = Math.min(visits, goal);
  const unlocked = done >= goal;
  const missing = goal - done;

  return (
    <motion.article
      initial={{ opacity: 0, y: 32 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, ease: EASE }}
      className="w-full max-w-[360px] overflow-hidden rounded-[32px] bg-[#f3f1eb] text-[#080d16] shadow-[0_40px_80px_-40px_rgba(0,0,0,0.8)]"
    >
      <header className="flex items-start justify-between gap-4 px-6 pt-6">
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold">{restaurant}</p>
          <p className="truncate text-sm text-[#080d16]/45">{customer}</p>
        </div>
        <p className="text-3xl font-semibold leading-none tabular-nums">
          {done}
          <span className="text-[#080d16]/25">/{goal}</span>
        </p>
      </header>

      <h2 className="px-6 pt-8 text-[28px] font-semibold leading-[1.1] tracking-[-0.03em]">
        {unlocked ? "O teu prémio" : missing === 1 ? "Falta só" : `Faltam ${missing}`}
        <br />
        <span className="font-light text-[#b89a62]">
          {unlocked ? "está pronto." : missing === 1 ? "uma visita." : "visitas."}
        </span>
      </h2>

      {/* carimbos */}
      <ol
        aria-label={`${done} de ${goal} visitas`}
        className="grid gap-3 px-6 pt-6"
        style={{ gridTemplateColumns: `repeat(${Math.min(goal, 5)}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: goal }, (_, i) => {
          const on = i < done;
          const Icon = i === goal - 1 ? Gift : Coffee;
          return (
            <li key={i} className="relative aspect-square">
              <span className="absolute inset-0 flex items-center justify-center rounded-full border border-dashed border-[#080d16]/20 text-[#080d16]/25">
                <Icon size={22} strokeWidth={1.5} />
              </span>
              {on && (
                <motion.span
                  initial={{ scale: 1.8, opacity: 0, rotate: -30 }}
                  animate={{ scale: 1, opacity: 1, rotate: 0 }}
                  transition={{ delay: 0.5 + i * 0.22, type: "spring", stiffness: 320, damping: 20 }}
                  className="absolute inset-0 flex items-center justify-center rounded-full bg-[#080d16] text-[#b89a62]"
                >
                  <Icon size={22} strokeWidth={1.8} />
                </motion.span>
              )}
            </li>
          );
        })}
      </ol>

      <p className="px-6 pt-5 text-sm text-[#080d16]/60">
        {reward} · válido até {validUntil}
      </p>

      {/* picote de bilhete */}
      <div className="relative my-6 border-t border-dashed border-[#080d16]/20">
        <span className="absolute -top-3 -left-3 h-6 w-6 rounded-full bg-[#080d16]" />
        <span className="absolute -top-3 -right-3 h-6 w-6 rounded-full bg-[#080d16]" />
      </div>

      <footer className="flex items-center gap-5 px-6 pb-6">
        <div className="shrink-0 rounded-2xl bg-white p-3">
          <QRCodeSVG value={code} size={96} fgColor="#080d16" />
        </div>
        <div>
          <p className="text-sm font-semibold">
            {unlocked ? "Mostra para resgatar" : "Mostra ao pagar"}
          </p>
          <p className="mt-1 text-xs tabular-nums text-[#080d16]/40">{code.slice(0, 8).toUpperCase()}</p>
        </div>
      </footer>
    </motion.article>
  );
}
