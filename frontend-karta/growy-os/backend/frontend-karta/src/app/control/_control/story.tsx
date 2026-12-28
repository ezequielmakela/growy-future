"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowDownLeft, CalendarDays, House, Store, Wallet } from "lucide-react";
import { EASE, useBeat, type Act } from "@/components/growy/stage";

/* o lado de quem gere a Growy: o que entra, o que vem a seguir, quem chega. Exemplos, sem clientes reais. */
const MUTED = "text-[#8f9298]";
const kz = (v: number) => `${v.toLocaleString("pt-AO")} Kz`;

function Window({ children }: { children: React.ReactNode }) {
  return (
    <div className="w-full max-w-[580px] overflow-hidden rounded-2xl border border-white/10 bg-[#111214] text-[#f3f1eb] shadow-[0_60px_100px_-40px_rgb(0_0_0/0.9)]">
      <div className="flex h-8 items-center gap-1.5 border-b border-white/[0.07] px-3">
        {[0.35, 0.25, 0.18].map((o) => <span key={o} className="h-2.5 w-2.5 rounded-full bg-white" style={{ opacity: o }} />)}
        <span className={`mx-auto pr-10 text-[10px] ${MUTED}`}>Growy Control</span>
      </div>
      <div className="flex">
        <div className="flex w-11 shrink-0 flex-col items-center gap-4 border-r border-white/[0.07] py-4">
          {[House, Store, Wallet, CalendarDays].map((Icon, i) => <Icon key={i} size={14} strokeWidth={1.6} className={i ? MUTED : ""} />)}
        </div>
        <div className="min-w-0 flex-1 p-4">{children}</div>
      </div>
    </div>
  );
}

const ENTRIES = [
  { name: "Restaurante A", how: "Transferência", value: 90000 },
  { name: "Restaurante B", how: "WiPay", value: 120000 },
  { name: "Restaurante C", how: "Numerário", value: 90000 },
  { name: "Restaurante D", how: "Transferência", value: 150000 },
];

function Money() {
  const beat = useBeat(1300);
  const count = Math.min(ENTRIES.length, beat + 1);
  const total = 240000 + ENTRIES.slice(0, count).reduce((s, e) => s + e.value, 0);
  return (
    <Window>
      <p className={`text-[11px] ${MUTED}`}>Entrou este mês</p>
      <motion.p key={total} initial={{ opacity: 0.5, y: 4 }} animate={{ opacity: 1, y: 0 }} className="mt-1 text-[34px] font-semibold tabular-nums tracking-[-0.045em] [text-shadow:0_0_28px_rgb(243_241_235/0.35)]">
        {kz(total)}
      </motion.p>
      <svg viewBox="0 0 400 70" className="mt-2 w-full overflow-visible">
        <motion.path d="M0,62 C50,62 60,50 110,50 C160,50 170,36 220,36 C270,36 280,24 320,24 C360,24 370,6 400,6" fill="none" stroke="#fbfaf6" strokeWidth="2.2" strokeLinecap="round" style={{ filter: "drop-shadow(0 0 6px rgb(243 241 235 / 0.6))" }} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 3.5, ease: EASE }} />
      </svg>
      <ul className="mt-3 h-[168px] space-y-1.5 overflow-hidden">
        <AnimatePresence initial={false}>
          {ENTRIES.slice(0, count).reverse().map((e) => (
            <motion.li layout key={e.name} initial={{ opacity: 0, y: -18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }} className="flex items-center gap-3 rounded-xl bg-white/[0.05] px-3 py-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#f3f1eb] text-[#111214]"><ArrowDownLeft size={12} /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-[11.5px] font-medium">{e.name}</span>
                <span className={`block text-[10px] ${MUTED}`}>{e.how}</span>
              </span>
              <span className="text-[12px] font-semibold tabular-nums">+{kz(e.value)}</span>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </Window>
  );
}

function Agenda() {
  const beat = useBeat(800);
  const items = [
    ["03", "jan", "Restaurante B", "Renovar contrato"],
    ["07", "jan", "Restaurante E", "Activar após pagamento"],
    ["12", "jan", "Restaurante A", "Visita de acompanhamento"],
    ["21", "jan", "Restaurante D", "Renovar contrato"],
  ];
  return (
    <Window>
      <p className="text-[13px] font-semibold">Agenda</p>
      <p className={`text-[11px] ${MUTED}`}>Quem contactar, por ordem</p>
      <ul className="mt-3 min-h-[240px] space-y-2">
        {items.slice(0, Math.min(items.length, beat + 1)).map(([day, month, name, what], i) => (
          <motion.li key={name} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, ease: EASE }} className={`flex items-center gap-3 rounded-xl p-2 ${i === 0 ? "bg-[#f3f1eb] text-[#111214]" : "bg-white/[0.05]"}`}>
            <span className={`flex h-10 w-10 flex-col items-center justify-center rounded-lg ${i === 0 ? "bg-[#111214] text-[#f3f1eb]" : "bg-white/[0.07]"}`}>
              <span className="text-[13px] font-semibold leading-none">{day}</span>
              <span className="text-[9px] opacity-60">{month}</span>
            </span>
            <span>
              <span className="block text-[12px] font-semibold">{name}</span>
              <span className="block text-[10.5px] opacity-60">{what}</span>
            </span>
          </motion.li>
        ))}
      </ul>
    </Window>
  );
}

function Portfolio() {
  const beat = useBeat(600);
  const parts = [["Activos", 8, 1], ["A expirar", 2, 0.6], ["Pendentes", 1, 0.3]] as const;
  let start = 0;
  return (
    <Window>
      <p className="text-[13px] font-semibold">Carteira</p>
      <div className="mt-4 flex min-h-[250px] items-center gap-8">
        <div className="relative h-40 w-40 shrink-0">
          <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
            {parts.map(([label, n, opacity]) => {
              const size = (n / 11) * 100;
              const offset = start;
              start += size;
              return <motion.circle key={label} cx="60" cy="60" r="50" fill="none" stroke="#f3f1eb" strokeOpacity={opacity} strokeWidth="9" pathLength={100} strokeDashoffset={-offset} initial={{ strokeDasharray: "0 100" }} animate={{ strokeDasharray: `${size - 1.5} 100` }} transition={{ duration: 1.2, delay: offset / 80, ease: EASE }} />;
            })}
          </svg>
          <p className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-[30px] font-semibold leading-none">{Math.min(11, beat * 2)}</span>
            <span className={`text-[10px] ${MUTED}`}>restaurantes</span>
          </p>
        </div>
        <ul className="min-w-0 flex-1 space-y-3">
          {parts.map(([label, n, opacity]) => (
            <li key={label} className="flex items-center gap-2 text-[12px]">
              <span className="h-2 w-2 rounded-full bg-[#f3f1eb]" style={{ opacity }} />
              <span className={MUTED}>{label}</span>
              <span className="ml-auto font-semibold">{n}</span>
            </li>
          ))}
        </ul>
      </div>
    </Window>
  );
}

export const CONTROL_ACTS: Act[] = [
  { label: "Entradas", title: "Tudo o que está", accent: "a entrar.", note: "Cada pagamento aparece no momento em que é registado.", scene: <Money /> },
  { label: "Agenda", title: "O próximo passo,", accent: "já marcado.", note: "Renovações e activações por ordem de urgência.", scene: <Agenda /> },
  { label: "Carteira", title: "Quantos somos,", accent: "e como estão.", note: "Activos, a expirar e pendentes.", scene: <Portfolio /> },
];
