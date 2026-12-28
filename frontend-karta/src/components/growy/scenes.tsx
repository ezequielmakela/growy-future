"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, ChefHat, Check, Plus } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

/* pequenas versões do produto, desenhadas e animadas em código. Os valores são exemplos. */
export type SceneName = "dashboard" | "clients" | "menu" | "kitchen";

const EASE = [0.32, 0.72, 0, 1] as const;
const CARD = "rounded-2xl bg-[#f3f1eb] text-[#101c30] shadow-[0_24px_48px_-28px_rgb(0_0_0/0.7)]";
const MUTED = "text-[#5e636b]";

function Rise({ delay = 0, className, children }: { delay?: number; className?: string; children: React.ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.div initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay, duration: 0.7, ease: EASE }} className={className}>
      {children}
    </motion.div>
  );
}

function Line() {
  const reduce = useReducedMotion();
  const d = "M0,70 C22,70 24,52 46,52 C70,52 72,60 96,60 C120,60 122,30 148,30 C172,30 176,42 200,42 C226,42 230,8 260,8";
  return (
    <svg viewBox="0 0 260 80" className="mt-3 w-full overflow-visible">
      <path d="M0,74 C40,74 60,66 100,68 C150,70 180,50 260,48" fill="none" stroke="#8b9099" strokeWidth="1.2" strokeDasharray="3 4" />
      <motion.path d={d} fill="none" stroke="#101c30" strokeWidth="2.2" strokeLinecap="round" initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.4, duration: 1.8, ease: EASE }} />
      <motion.circle cx="260" cy="8" r="4" fill="#a27b55" initial={reduce ? false : { scale: 0 }} animate={{ scale: [0, 1.5, 1] }} transition={{ delay: 2.1, duration: 0.6 }} />
    </svg>
  );
}

function Dashboard() {
  return (
    <div className="w-[320px] space-y-3">
      <Rise className={`${CARD} p-5`}>
        <p className={`text-[12px] ${MUTED}`}>Total de vendas</p>
        <p className="mt-1 flex items-baseline gap-2">
          <span className="text-[30px] font-semibold tracking-[-0.04em]">428 500 Kz</span>
          <span className="flex items-center text-[12px] font-medium text-[#80603f]">
            <ArrowUpRight size={13} />
            12%
          </span>
        </p>
        <Line />
      </Rise>
      <div className="grid grid-cols-2 gap-3">
        {[["Pedidos", "143"], ["Ticket médio", "3 000 Kz"]].map(([label, value], i) => (
          <Rise key={label} delay={0.6 + i * 0.2} className={`${CARD} p-4`}>
            <p className={`text-[11px] ${MUTED}`}>{label}</p>
            <p className="mt-1 text-[18px] font-semibold tracking-[-0.03em]">{value}</p>
          </Rise>
        ))}
      </div>
    </div>
  );
}

function Rows({ title, rows }: { title: string; rows: [string, string, string][] }) {
  return (
    <div className={`${CARD} w-[310px] p-3`}>
      <p className={`px-2 pb-2 pt-1 text-[11px] ${MUTED}`}>{title}</p>
      {rows.map(([name, note, state], i) => (
        <Rise key={name} delay={0.35 + i * 0.55} className="mt-2 flex items-center justify-between gap-3 rounded-xl bg-[#101c30]/[0.05] px-4 py-3">
          <span>
            <span className="block text-[13px] font-semibold">{name}</span>
            <span className={`block text-[11px] ${MUTED}`}>{note}</span>
          </span>
          <span className="flex items-center gap-1.5 rounded-full bg-[#101c30] px-2.5 py-1 text-[11px] font-medium text-[#f3f1eb]">
            {state === "Pronto" || state === "Activo" ? <Check size={11} /> : <span className="h-1.5 w-1.5 rounded-full bg-[#a27b55]" />}
            {state}
          </span>
        </Rise>
      ))}
    </div>
  );
}

function Menu() {
  return (
    <div className="flex items-center gap-4">
      <Rise className={`${CARD} p-5 text-center`}>
        <QRCodeSVG value="https://growygrowth.com" size={112} bgColor="transparent" fgColor="#101c30" />
        <p className="mt-3 text-[11px] font-semibold">Mesa 4</p>
      </Rise>
      <div className="w-[150px] space-y-2.5">
        {[["Bitoque", "6 500 Kz"], ["Sumo natural", "1 500 Kz"], ["Brownie", "2 000 Kz"]].map(([name, price], i) => (
          <Rise key={name} delay={0.5 + i * 0.45} className={`${CARD} flex items-center justify-between p-3`}>
            <span>
              <span className="block text-[12px] font-semibold">{name}</span>
              <span className={`block text-[11px] ${MUTED}`}>{price}</span>
            </span>
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#101c30] text-[#f3f1eb]">
              <Plus size={12} />
            </span>
          </Rise>
        ))}
      </div>
    </div>
  );
}

export function Scene({ name }: { name: SceneName }) {
  if (name === "dashboard") return <Dashboard />;
  if (name === "menu") return <Menu />;
  if (name === "kitchen")
    return (
      <div className="relative">
        <Rows title="Cozinha" rows={[["Mesa 4", "2 pratos", "Em preparo"], ["Mesa 7", "1 prato", "Recebido"], ["Mesa 2", "3 pratos", "Pronto"]]} />
        <Rise delay={2.2} className="absolute -right-4 -top-4 flex h-11 w-11 items-center justify-center rounded-full bg-[#a27b55] text-[#101c30]">
          <ChefHat size={20} />
        </Rise>
      </div>
    );
  return <Rows title="Clientes" rows={[["Restaurante A", "Trimestral", "Activo"], ["Restaurante B", "Expira em 5 dias", "A expirar"], ["Restaurante C", "Novo registo", "Pendente"]]} />;
}
