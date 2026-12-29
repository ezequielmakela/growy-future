"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChefHat, House, Plus, QrCode, Settings, Utensils } from "lucide-react";
import { Logo } from "@/app/control/_control/Logo";
import { SalesPanel, type Sales } from "@/components/growy/SalesPanel";

/* valores de exemplo */
const MONTH: Sales = {
  period: "month",
  sales: { value: 1245000, change: 18 },
  orders: { value: 143, change: 9 },
  ticket: 8700,
  unpaid: 23500,
  cancelled: 3,
  top: "Bitoque",
  series: [31, 38, 35, 52, 61, 44, 29, 36, 40, 47, 58, 72, 55, 33, 39, 45, 50, 66, 80, 62, 37, 46, 54, 59, 75, 88, 70].map((v, i) => ({ date: `2026-12-${String(i + 1).padStart(2, "0")}`, value: v * 870 })),
};

/* desenhado num tamanho fixo e escalado ao espaço */
export function Scaled({ width, height, min = 0, children }: { width: number; height: number; min?: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setScale(Math.max(min, el.clientWidth / width));
    read();
    const observer = new ResizeObserver(read);
    observer.observe(el);
    return () => observer.disconnect();
  }, [width, min]);
  return (
    <div ref={ref} className="w-full overflow-hidden" style={{ height: scale ? height * scale : undefined, aspectRatio: scale ? undefined : `${width}/${height}` }}>
      <div inert style={{ width, height, transform: `scale(${scale})`, transformOrigin: "0 0", visibility: scale ? "visible" : "hidden" }}>{children}</div>
    </div>
  );
}

export function Dashboard() {
  const nav = [[House, "Início"], [Utensils, "Menu"], [QrCode, "Salão"], [ChefHat, "Cozinha"], [Settings, "Definições"]] as const;
  return (
    <div className="flex h-[690px] w-[1100px] bg-[#f3f1eb]">
      <div className="w-[220px] shrink-0 p-4">
        <div className="px-3 py-2"><Logo height={24} maxWidth={110} /></div>
        <div className="mt-5 space-y-1">
          {nav.map(([Icon, label], i) => (
            <p key={label} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-medium ${i ? "text-[#5e636b]" : "bg-[#101c30] text-[#f3f1eb]"}`}><Icon size={17} strokeWidth={1.6} />{label}</p>
          ))}
        </div>
      </div>
      <div className="min-w-0 flex-1 rounded-tl-[24px] border-l border-t border-[#101c30]/[0.08] bg-[#f9f8f4] p-6">
        <div className="mb-4 flex gap-2 text-[13px] font-medium">
          <span className="rounded-full border border-[#101c30]/10 px-4 py-2 text-[#5e636b]">Hoje</span>
          <span className="rounded-full border border-[#101c30]/15 bg-[#101c30]/[0.07] px-4 py-2 font-semibold">Este mês</span>
        </div>
        <SalesPanel data={MONTH} />
      </div>
    </div>
  );
}

const Title = ({ small, big }: { small: string; big: string }) => (
  <div className="mb-4 text-left">
    <p className="text-[12px] text-[#5e636b]">{small}</p>
    <p className="text-[22px] font-semibold tracking-[-0.03em]">{big}</p>
  </div>
);

function MenuScreen() {
  return (
    <>
      <Title small="Mesa 4" big="O nosso menu" />
      {[["Bitoque", "4 500 Kz"], ["Hambúrguer da casa", "5 000 Kz"], ["Sumo natural", "1 500 Kz"], ["Brownie", "2 500 Kz"]].map(([n, v]) => (
        <div key={n} className="mb-3 flex items-center gap-3 rounded-2xl border border-[#101c30]/[0.08] p-4 text-left">
          <span className="min-w-0 flex-1"><b className="block truncate text-[14px]">{n}</b><span className="text-[13px] text-[#5e636b]">{v}</span></span>
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#101c30] text-[#f3f1eb]"><Plus size={15} strokeWidth={1.6} /></span>
        </div>
      ))}
    </>
  );
}

function KitchenScreen() {
  return (
    <>
      <Title small="Cozinha" big="3 pedidos" />
      {[["Mesa 4", "Bitoque, sumo", "Pronto"], ["Mesa 7", "2 hambúrgueres", "Em preparo"], ["Mesa 2", "Salada, água", "Recebido"]].map(([t, i, s], k) => (
        <div key={t} className={`mb-3 rounded-2xl p-4 text-left ${k ? "border border-[#101c30]/[0.08]" : "bg-[#101c30] text-[#f3f1eb]"}`}>
          <p className="flex justify-between text-[16px] font-semibold">{t}<span className="text-[12px] font-medium opacity-60">{s}</span></p>
          <p className="mt-1 text-[13px] opacity-70">{i}</p>
        </div>
      ))}
    </>
  );
}

export type ScreenName = "menu" | "cozinha" | "gerencia";

export function Phone({ screen }: { screen: ScreenName }) {
  return (
    <Scaled width={300} height={610}>
      <div className="h-[610px] w-[300px] overflow-hidden rounded-[48px] border-[8px] border-[#101c30] bg-[#f9f8f4] px-4 pt-3 text-[#101c30]">
        <div className="mx-auto mb-5 h-[22px] w-24 rounded-full bg-[#101c30]" />
        {screen === "menu" && <MenuScreen />}
        {screen === "cozinha" && <KitchenScreen />}
        {screen === "gerencia" && <><Title small="Gerência" big="Este mês" /><SalesPanel data={MONTH} compact /></>}
      </div>
    </Scaled>
  );
}
