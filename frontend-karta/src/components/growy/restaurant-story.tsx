"use client";

import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { Check, ChefHat, Plus } from "lucide-react";
import { EASE, useBeat, type Act } from "./stage";

/* o que o restaurante vive: o cliente pede, a cozinha recebe, o dono vê. Valores de exemplo. */
const SHEET = "bg-[#f3f1eb] text-[#101c30] shadow-[0_50px_90px_-40px_rgb(0_0_0/0.8)]";
const MUTED = "text-[#5e636b]";
const kz = (v: number) => `${v.toLocaleString("pt-AO")} Kz`;

const DISHES = [
  { name: "Bitoque da casa", price: 6500 },
  { name: "Sumo natural", price: 1500 },
  { name: "Brownie", price: 2000 },
];

function Phone() {
  const beat = useBeat(900);
  const added = Math.min(DISHES.length, Math.max(0, beat - 1));
  const total = DISHES.slice(0, added).reduce((s, d) => s + d.price, 0);
  const sent = beat >= 6;
  return (
    <div className={`${SHEET} w-[270px] rounded-[38px] border-[7px] border-[#05080f] p-4`}>
      <div className="mx-auto h-1.5 w-16 rounded-full bg-[#101c30]/20" />
      <p className="mt-4 text-[17px] font-semibold tracking-[-0.02em]">Menu</p>
      <p className={`text-[11px] ${MUTED}`}>Mesa 4</p>
      <ul className="mt-3 space-y-2">
        {DISHES.map((d, i) => {
          const on = i < added;
          return (
            <li key={d.name} className="flex items-center gap-3 rounded-2xl bg-[#101c30]/[0.05] p-2.5">
              <span className="h-10 w-10 shrink-0 rounded-xl bg-[linear-gradient(140deg,#c59a70,#80603f)]" style={{ opacity: 1 - i * 0.22 }} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12px] font-semibold">{d.name}</span>
                <span className={`block text-[11px] ${MUTED}`}>{kz(d.price)}</span>
              </span>
              <motion.span animate={on ? { scale: [1, 1.35, 1] } : { scale: 1 }} transition={{ duration: 0.45 }} className={`flex h-7 w-7 items-center justify-center rounded-full ${on ? "bg-[#101c30] text-[#f3f1eb]" : "border border-[#101c30]/20"}`}>
                {on ? <Check size={13} /> : <Plus size={13} />}
              </motion.span>
            </li>
          );
        })}
      </ul>
      <motion.div animate={sent ? { scale: [1, 0.95, 1] } : {}} className="mt-4 flex h-11 items-center justify-between rounded-full bg-[#101c30] px-4 text-[12px] font-medium text-[#f3f1eb]">
        <span>{sent ? "Já está na cozinha" : "Enviar para a cozinha"}</span>
        <span className="tabular-nums">{kz(total)}</span>
      </motion.div>
    </div>
  );
}

const COLUMNS = ["Recebido", "Em preparo", "Pronto"];

function Kitchen() {
  const beat = useBeat(1500);
  const where = [Math.min(2, Math.max(0, beat)), Math.min(2, Math.max(0, beat - 2) + 1), 2];
  const tickets = [
    { id: "Mesa 4", items: "Bitoque, sumo, brownie" },
    { id: "Mesa 7", items: "2 hambúrgueres" },
    { id: "Mesa 2", items: "Salada, água" },
  ];
  return (
    <div className={`${SHEET} w-full max-w-[520px] rounded-3xl p-4`}>
      <p className="flex items-center gap-2 text-[13px] font-semibold">
        <ChefHat size={16} strokeWidth={1.7} /> Cozinha
      </p>
      <LayoutGroup>
        <div className="mt-3 grid min-h-[250px] grid-cols-3 gap-2">
          {COLUMNS.map((column, c) => (
            <div key={column} className="rounded-2xl bg-[#101c30]/[0.05] p-2">
              <p className={`px-1 pb-2 text-[11px] ${MUTED}`}>{column}</p>
              <div className="space-y-2">
                {tickets.map((t, i) =>
                  where[i] !== c ? null : (
                    <motion.div key={t.id} layoutId={t.id} transition={{ duration: 0.7, ease: EASE }} className={`rounded-xl p-2.5 ${c === 2 ? "bg-[#101c30] text-[#f3f1eb]" : "bg-white/80 shadow-[0_8px_18px_-12px_rgb(16_28_48/0.5)]"}`}>
                      <p className="text-[12px] font-semibold">{t.id}</p>
                      <p className="mt-0.5 text-[10.5px] leading-snug opacity-65">{t.items}</p>
                    </motion.div>
                  ),
                )}
              </div>
            </div>
          ))}
        </div>
      </LayoutGroup>
    </div>
  );
}

function Results() {
  const beat = useBeat(700);
  const sales = [96000, 118000, 134500, 152000, 171500, 187500];
  const value = sales[Math.min(sales.length - 1, beat)];
  return (
    <div className={`${SHEET} w-full max-w-[460px] rounded-3xl p-5`}>
      <p className={`text-[12px] ${MUTED}`}>Total de vendas, hoje</p>
      <p className="mt-1 text-[36px] font-semibold tabular-nums tracking-[-0.045em]">{kz(value)}</p>
      <svg viewBox="0 0 400 110" className="mt-3 w-full overflow-visible">
        <path d="M0,96 C60,96 80,80 130,82 C190,85 220,60 280,62 C330,63 350,44 400,42" fill="none" stroke="#8b9099" strokeWidth="1.4" strokeDasharray="4 5" />
        <motion.path d="M0,92 C40,92 50,66 90,66 C130,66 140,76 180,76 C220,76 230,34 280,34 C330,34 340,10 400,10" fill="none" stroke="#101c30" strokeWidth="2.6" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2.6, ease: EASE }} />
        <motion.circle cx="400" cy="10" r="5" fill="#a27b55" initial={{ scale: 0 }} animate={{ scale: [0, 1.6, 1] }} transition={{ delay: 2.4, duration: 0.6 }} />
      </svg>
      <div className="mt-4 divide-y divide-[#101c30]/10 border-t border-[#101c30]/10">
        <AnimatePresence>
          {[["Pedidos", "42"], ["Média por pedido", "4 464 Kz"], ["Prato mais vendido", "Bitoque"]].slice(0, Math.max(0, beat - 1)).map(([k, v]) => (
            <motion.p key={k} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="flex justify-between py-2.5 text-[12.5px]">
              <span>{k}</span>
              <span className="font-semibold">{v}</span>
            </motion.p>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

export const RESTAURANT_ACTS: Act[] = [
  { label: "O cliente pede", title: "Três toques e o pedido", accent: "segue.", note: "Sem instalar nada. Basta o QR da mesa.", scene: <Phone /> },
  { label: "A cozinha recebe", title: "Cada pedido no", accent: "seu lugar.", note: "Ninguém grita, ninguém se esquece.", scene: <Kitchen /> },
  { label: "Tu vês o resultado", title: "O teu dia num", accent: "só ecrã.", note: "Sabes se vendeste mais sem fazer contas.", scene: <Results /> },
];
