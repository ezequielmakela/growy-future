"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronDown, ExternalLink, LogOut, PanelLeftClose, PanelLeftOpen, ChefHat, Users, Wallet, type LucideIcon } from "lucide-react";
import { Logo } from "@/app/control/_control/Logo";
import { cn } from "@/lib/utils";

export interface Section {
  id: string;
  label: string;
}
export interface Group {
  label: string;
  icon: LucideIcon;
  items: Section[];
}

const PIN = "growy:admin-menu";
const SMOOTH = "duration-[420ms] ease-[cubic-bezier(.32,.72,0,1)]";
const ITEM = "flex h-10 w-full items-center gap-3 rounded-xl px-[11px] text-[13px] font-medium transition-colors duration-300";

export function Rail({ groups, current, onGo, slug, owner, money, name, onLogout }: { groups: Group[]; current: string; onGo: (id: string) => void; slug: string; owner: boolean; money: boolean; name: string; onLogout: () => void }) {
  const [hover, setHover] = useState(false);
  const [pinned, setPinned] = useState(false);
  const home = groups.find((g) => g.items.some((i) => i.id === current))?.label ?? "";
  const [expanded, setExpanded] = useState(home);
  const open = hover || pinned;
  useEffect(() => {
    const saved = localStorage.getItem(PIN);
    setPinned(saved ? saved === "1" : window.innerWidth >= 1024);
  }, []);
  useEffect(() => setExpanded(home), [home]);

  const reveal = cn("whitespace-nowrap transition-[opacity,transform]", SMOOTH, open ? "translate-x-0 opacity-100" : "-translate-x-1 opacity-0");
  const quiet = "text-(--muted) hover:bg-(--soft) hover:text-(--ink)";
  const links = [
    ...(money ? [{ href: `/konta/${slug}`, label: "Konta", icon: Wallet }] : []),
    { href: `/kds/${slug}`, label: "Cozinha", icon: ChefHat },
    { href: `/karta/${slug}`, label: "Ver o menu", icon: ExternalLink },
    ...(owner ? [{ href: `/equipa/${slug}`, label: "Equipa", icon: Users }] : []),
  ];

  return (
    <div className={cn("relative z-30 my-3 ml-3 hidden shrink-0 transition-[width] md:block print:!hidden", SMOOTH, pinned ? "w-[240px]" : "w-[62px]")}>
      <aside
        onPointerEnter={(e) => e.pointerType !== "touch" && setHover(true)}
        onPointerLeave={(e) => e.pointerType !== "touch" && setHover(false)}
        className={cn("absolute inset-y-0 left-0 flex flex-col overflow-hidden rounded-[24px] border p-[9px] transition-[width,background-color,border-color,box-shadow]", SMOOTH, open ? "w-[240px] border-(--line) bg-(--shell)" : "w-[62px] border-transparent bg-transparent", hover && !pinned && "shadow-(--shadow-up)")}
      >
        <div className="flex h-12 shrink-0 items-center pl-[6px]">
          <Logo height={28} maxWidth={open ? 140 : 30} />
          <button type="button" inert={!open} aria-label={pinned ? "Recolher menu" : "Fixar menu aberto"} onClick={() => { localStorage.setItem(PIN, pinned ? "0" : "1"); setPinned(!pinned); setHover(false); }} className={cn("ml-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-lg", quiet, reveal)}>
            {pinned ? <PanelLeftClose size={16} strokeWidth={1.6} /> : <PanelLeftOpen size={16} strokeWidth={1.6} />}
          </button>
        </div>

        <nav aria-label="Principal" className="gc-scroll mt-5 min-h-0 flex-1 space-y-1 overflow-y-auto overflow-x-hidden">
          {groups.map((g) => {
            const inside = g.items.some((i) => i.id === current);
            const many = g.items.length > 1;
            const show = open && many && expanded === g.label;
            return (
              <div key={g.label}>
                <button type="button" aria-label={g.label} aria-expanded={many ? show : undefined} onClick={() => { if (!open) setHover(true); if (many) setExpanded(expanded === g.label ? "" : g.label); else onGo(g.items[0].id); }} className={cn(ITEM, inside && !show ? "bg-(--soft) text-(--ink)" : inside ? "text-(--ink)" : quiet)}>
                  <g.icon size={18} strokeWidth={1.6} className="shrink-0" />
                  <span className={reveal}>{g.label}</span>
                  {many && <ChevronDown size={14} className={cn("ml-auto opacity-60 transition-transform", show && "rotate-180", reveal)} />}
                </button>
                {many && (
                  <div inert={!show} className={cn("grid transition-[grid-template-rows,opacity]", SMOOTH, show ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}>
                    <div className="min-h-0 overflow-hidden">
                      <ul className="ml-[20px] mt-1 space-y-0.5 border-l border-(--line) pb-1 pl-2">
                        {g.items.map((i) => (
                          <li key={i.id}>
                            <button type="button" aria-current={current === i.id ? "page" : undefined} onClick={() => onGo(i.id)} className={cn("flex h-9 w-full items-center whitespace-nowrap rounded-lg px-2.5 text-[12.5px]", current === i.id ? "bg-(--soft) font-medium text-(--ink)" : quiet)}>{i.label}</button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="space-y-1 pt-3">
          {links.map((l) => (
            <Link key={l.href} href={l.href} aria-label={l.label} className={cn(ITEM, quiet)}>
              <l.icon size={18} strokeWidth={1.6} className="shrink-0" />
              <span className={reveal}>{l.label}</span>
            </Link>
          ))}
          <button type="button" onClick={onLogout} aria-label="Terminar sessão" className={cn(ITEM, quiet)}>
            <LogOut size={18} strokeWidth={1.6} className="shrink-0" />
            <span className={reveal}>Terminar sessão</span>
          </button>
          <div className="flex h-12 items-center gap-3 pl-[4px]">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-(--soft) text-[13px] font-semibold">{name.slice(0, 1).toUpperCase()}</span>
            <span className={cn("min-w-0 truncate text-[13px] font-semibold", reveal)}>{name}</span>
          </div>
        </div>
      </aside>
    </div>
  );
}
