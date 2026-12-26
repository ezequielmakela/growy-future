"use client";

import { useEffect, useRef, useState, type FocusEvent, type PointerEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, LogOut, PanelLeftClose, PanelLeftOpen, Settings, X, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Logo } from "./Logo";
import { NAV } from "./nav";
import { Avatar, EASE } from "./ui";
import type { Tab } from "./types";

interface Props {
  tab: Tab;
  sub: string;
  onNavigate: (tab: Tab, sub?: string) => void;
  onLogout: () => void;
  name: string;
  photo: string;
  clients: number;
}

const PIN_KEY = "growy-control:menu-fixo";
const SMOOTH = "duration-[420ms] ease-[cubic-bezier(.32,.72,0,1)]";
const reveal = (open: boolean) => cn("whitespace-nowrap transition-[opacity,transform]", SMOOTH, open ? "translate-x-0 opacity-100" : "-translate-x-1 opacity-0");

function Item({ open, active, icon: Icon, label, count, chevron, onClick }: { open: boolean; active?: boolean; icon: LucideIcon; label: string; count?: number; chevron?: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-current={active ? "page" : undefined} aria-expanded={chevron} title={open ? undefined : label} className={cn("flex h-10 w-full items-center gap-3 rounded-xl border px-[12px] text-[13px] font-medium transition-[background-color,color,border-color,box-shadow] duration-300", active ? "border-(--nav-on) bg-(--nav-on) text-(--nav-on-ink) shadow-(--shadow)" : "border-transparent text-(--muted) hover:bg-(--soft) hover:text-(--ink)")}>
      <Icon size={18} strokeWidth={1.6} className="shrink-0" />
      <span className={reveal(open)}>{label}</span>
      <span className={cn("ml-auto flex items-center gap-2", reveal(open))}>
        {count !== undefined && <span className="text-[12px] tabular-nums opacity-60">{count}</span>}
        {chevron !== undefined && <ChevronDown size={14} className={cn("opacity-60 transition-transform", SMOOTH, chevron && "rotate-180")} />}
      </span>
    </button>
  );
}

function Content({ open, tab, sub, onNavigate, onLogout, name, photo, clients, pinned, onPin }: Props & { open: boolean; pinned?: boolean; onPin?: () => void }) {
  const [expanded, setExpanded] = useState<string>(tab);
  useEffect(() => setExpanded(tab), [tab]);

  return (
    <>
      <div className="flex h-14 shrink-0 items-center pl-[7px] text-(--ink)">
        <Logo height={28} maxWidth={open ? 140 : 30} />
        {onPin && (
          <button type="button" onClick={onPin} inert={!open} aria-pressed={pinned} aria-label={pinned ? "Recolher menu" : "Fixar menu aberto"} title={pinned ? "Recolher menu" : "Fixar menu aberto"} className={cn("ml-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-(--muted) hover:bg-(--soft) hover:text-(--ink)", reveal(open))}>
            {pinned ? <PanelLeftClose size={16} strokeWidth={1.6} /> : <PanelLeftOpen size={16} strokeWidth={1.6} />}
          </button>
        )}
      </div>

      <nav aria-label="Principal" data-lenis-prevent className="gc-scroll mt-4 min-h-0 flex-1 space-y-1 overflow-y-auto overflow-x-hidden">
        {NAV.map((item) => {
          const active = tab === item.id;
          const show = open && expanded === item.id && item.children.length > 0;
          return (
            <div key={item.id}>
              <Item
                open={open}
                icon={item.icon}
                label={item.label}
                active={active}
                count={item.id === "clients" ? clients : undefined}
                chevron={item.children.length ? expanded === item.id : undefined}
                onClick={() => {
                  if (active) setExpanded((v) => (v === item.id ? "" : item.id));
                  else onNavigate(item.id);
                }}
              />
              {item.children.length > 0 && (
                <div className={cn("grid transition-[grid-template-rows,opacity]", SMOOTH, show ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")} inert={!show}>
                  <ul className="min-h-0 overflow-hidden">
                    <div className="ml-[21px] mt-1 border-l border-(--line) pb-1 pl-2">
                      {item.children.map((c) => {
                        const on = active && sub === c.id;
                        return (
                          <li key={c.id}>
                            <button type="button" onClick={() => onNavigate(item.id, c.id)} className={cn("flex h-9 w-full items-center gap-2.5 whitespace-nowrap rounded-lg px-2.5 text-[12.5px] transition-colors duration-300", on ? "bg-(--soft) font-medium text-(--ink)" : "text-(--muted) hover:bg-(--soft) hover:text-(--ink)")}>
                              <c.icon size={15} strokeWidth={1.6} className="shrink-0" />
                              {c.label}
                            </button>
                          </li>
                        );
                      })}
                    </div>
                  </ul>
                </div>
              )}
            </div>
          );
        })}
      </nav>

      <div className="space-y-1 border-t border-(--line) pt-3">
        <div className="flex h-12 items-center gap-3 pl-[6px]">
          <Avatar name={name} src={photo} />
          <span className={cn("min-w-0", reveal(open))}>
            <span className="block truncate text-[13px] font-semibold">{name || "Equipa Growy"}</span>
            <span className="block text-[12px] text-(--muted)">Equipa Growy</span>
          </span>
        </div>
        <Item open={open} icon={Settings} label="Definições" active={tab === "settings"} onClick={() => onNavigate("settings")} />
        <Item open={open} icon={LogOut} label="Terminar sessão" onClick={onLogout} />
      </div>
    </>
  );
}

/* abre quando o rato entra e fecha quando sai, mesmo depois de um clique */
function Rail(props: Props) {
  const [hover, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const open = hover || pinned;
  useEffect(() => setPinned(localStorage.getItem(PIN_KEY) === "1"), []);
  const pin = () => {
    localStorage.setItem(PIN_KEY, pinned ? "0" : "1");
    setPinned(!pinned);
    if (pinned) {
      clearTimeout(timer.current);
      setOpen(false);
    }
  };
  const ref = useRef<HTMLElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const touched = useRef(false);

  const set = (value: boolean, delay = 0) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(value), delay);
  };

  useEffect(() => () => clearTimeout(timer.current), []);

  /* em tablets: tocar fora fecha */
  useEffect(() => {
    if (!open) return;
    const outside = (e: globalThis.PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  const enter = (e: PointerEvent) => e.pointerType !== "touch" && set(true, 60);
  const leave = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    set(false, 140);
    if (ref.current?.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
  };
  const focus = (e: FocusEvent) => (e.target as HTMLElement).matches(":focus-visible") && set(true);
  const blur = (e: FocusEvent) => !e.currentTarget.contains(e.relatedTarget) && set(false, 140);

  return (
    <div className={cn("relative z-30 hidden shrink-0 transition-[width] md:block", SMOOTH, pinned ? "w-[248px]" : "w-[70px]")}>
      <aside
        ref={ref}
        onPointerEnter={enter}
        onPointerLeave={leave}
        onFocus={focus}
        onBlur={blur}
        onPointerDown={(e) => (touched.current = e.pointerType === "touch" && !open)}
        onClickCapture={(e) => {
          if (!touched.current) return;
          touched.current = false;
          e.stopPropagation();
          set(true);
        }}
        className={cn("absolute inset-y-0 left-0 flex flex-col overflow-hidden rounded-[20px] border border-(--line) bg-(--shell) p-3 transition-[width,box-shadow]", SMOOTH, open ? "w-[248px]" : "w-[70px]", hover && !pinned && "shadow-(--shadow-up)")}
      >
        <Content {...props} open={open} pinned={pinned} onPin={pin} />
      </aside>
    </div>
  );
}

export function Sidebar({ menu, onClose, ...props }: Props & { menu: boolean; onClose: () => void }) {
  return (
    <>
      <Rail {...props} />
      <AnimatePresence>
        {menu && (
          <div className="fixed inset-0 z-50 md:hidden">
            <motion.button type="button" aria-label="Fechar menu" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} className="absolute inset-0 bg-black/50" />
            <motion.aside initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }} transition={{ duration: 0.42, ease: EASE }} className="absolute inset-y-2 left-2 flex w-[min(280px,82vw)] flex-col rounded-[20px] border border-(--line) bg-(--shell) p-3">
              <button type="button" aria-label="Fechar menu" onClick={onClose} className="absolute right-3 top-4 p-2 text-(--muted)">
                <X size={18} />
              </button>
              <Content
                {...props}
                open
                onNavigate={(t, s) => {
                  props.onNavigate(t, s);
                  /* ao escolher só a secção, o menu fica aberto para ver o que há dentro */
                  if (s || t === "activity" || t === "settings") onClose();
                }}
              />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
