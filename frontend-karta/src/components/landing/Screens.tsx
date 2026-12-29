"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Plus } from "lucide-react";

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
    <div ref={ref} aria-hidden className="w-full overflow-hidden" style={{ height: scale ? height * scale : undefined, aspectRatio: scale ? undefined : `${width}/${height}` }}>
      <div style={{ width, height, transform: `scale(${scale})`, transformOrigin: "0 0", visibility: scale ? "visible" : "hidden" }}>{children}</div>
    </div>
  );
}

const card = "rounded-2xl border border-[#101c30]/[0.08] bg-[#fbfaf7]";
const muted = "text-[#5e636b]";

export function MenuScreen() {
  return (
    <div className="flex h-[440px] w-[520px] items-end justify-center">
      <div className="h-[420px] w-[270px] rounded-t-[40px] border-[7px] border-b-0 border-[#101c30] bg-[#f9f8f4] p-5">
        <p className={`text-[12px] ${muted}`}>Mesa 4</p>
        <p className="text-[22px] font-semibold tracking-[-0.03em]">O nosso menu</p>
        {[["Bitoque", "4 500 Kz"], ["Hambúrguer da casa", "5 000 Kz"], ["Sumo natural", "1 500 Kz"], ["Brownie", "2 500 Kz"]].map(([n, v], i) => (
          <div key={n} className="mt-3 flex items-center gap-3 rounded-2xl border border-[#101c30]/[0.08] p-3">
            <span className="h-11 w-11 shrink-0 rounded-xl bg-[#101c30]/[0.07]" />
            <span className="min-w-0 flex-1">
              <b className="block truncate text-[13px]">{n}</b>
              <span className={`text-[12px] ${muted}`}>{v}</span>
            </span>
            <span className={`flex h-7 w-7 items-center justify-center rounded-full ${i ? "border border-[#101c30]/15" : "bg-[#a27b55] text-white"}`}>
              <Plus size={14} />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function KitchenScreen() {
  return (
    <div className="grid h-[440px] w-[520px] grid-cols-3 gap-3 p-6">
      {[
        ["Recebido", [["Mesa 2", "Salada, água"]]],
        ["Em preparo", [["Mesa 7", "2 hambúrgueres"]]],
        ["Pronto", [["Mesa 4", "Bitoque, sumo"], ["Mesa 1", "Brownie"]]],
      ].map(([title, list], c) => (
        <div key={title as string} className="rounded-2xl bg-[#101c30]/[0.045] p-3">
          <p className={`pb-3 text-[12px] ${muted}`}>{title as string}</p>
          {(list as string[][]).map(([t, i]) => (
            <div key={t} className={`mb-2 rounded-xl p-3 ${c === 2 ? "bg-[#101c30] text-[#f3f1eb]" : "bg-[#fbfaf7]"}`}>
              <b className="block text-[15px]">{t}</b>
              <span className="text-[12px] opacity-70">{i}</span>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export function ManageScreen() {
  return (
    <div className="h-[440px] w-[520px] p-6">
      <div className={`${card} p-5`}>
        <p className={`text-[13px] ${muted}`}>Total de vendas, hoje</p>
        <p className="mt-1 text-[40px] font-semibold tracking-[-0.045em]">87 500 Kz</p>
      </div>
      <div className={`${card} mt-3 px-5 py-2`}>
        {[["Bitoque", "Margem 58%"], ["Hambúrguer da casa", "Margem 52%"], ["Sumo natural", "Margem 64%"], ["Brownie", "Falta o custo"]].map(([n, v]) => (
          <p key={n} className="flex items-center justify-between border-b border-[#101c30]/[0.06] py-3.5 text-[14px] last:border-0">
            <span className="font-medium">{n}</span>
            <span className={`rounded-full px-3 py-1 text-[12px] ${v.startsWith("Falta") ? "bg-[#a27b55]/20 text-[#6b4f31]" : "border border-[#101c30]/10"}`}>{v}</span>
          </p>
        ))}
      </div>
    </div>
  );
}
