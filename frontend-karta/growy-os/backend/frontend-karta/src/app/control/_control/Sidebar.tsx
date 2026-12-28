"use client";

import { useEffect, useRef, useState, type FocusEvent, type PointerEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, LogOut, PanelLeftClose, PanelLeftOpen, X, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Logo } from "./Logo";
import { NAV, SETTINGS, activeHref, type Group } from "./nav";
import { Avatar, EASE } from "./kit";

interface Props {
  name: string;
  photo: string;
  clients?: number;
  onLogout: () => void;
}

const PIN_KEY = "growy-control:menu-fixo";
const SMOOTH = "duration-[420ms] ease-[cubic-bezier(.32,.72,0,1)]";
const reveal = (open: boolean) => cn("whitespace-nowrap transition-[opacity,transform]", SMOOTH, open ? "translate-x-0 opacity-100" : "-translate-x-1 opacity-0");
const ITEM = "flex h-10 w-full items-center gap-3 rounded-xl px-[11px] text-[13px] font-medium transition-colors duration-300";

function Row({ open, icon: Icon, label, count, chevron }: { open: boolean; icon: LucideIcon; label: string; count?: number; chevron?: boolean }) {
  return (
    <>
      <Icon size={18} strokeWidth={1.6} className="shrink-0" />
      <span className={reveal(open)}>{label}</span>
      <span className={cn("ml-auto flex items-center gap-2", reveal(open))}>
        {count !== undefined && <span className="text-[12px] tabular-nums opacity-60">{count}</span>}
        {chevron !== undefined && <ChevronDown size={14} className={cn("opacity-60 transition-transform", SMOOTH, chevron && "rotate-180")} />}
      </span>
    </>
  );
}

function Section({ group, open, current, expanded, onToggle, onGo, count }: { group: Group; open: boolean; current: string; expanded: boolean; onToggle: () => void; onGo: () => void; count?: number }) {
  const inside = group.href === current || !!group.children?.some((c) => c.href === current);
  /* fechada: o ícone mostra onde estás. Aberta: quem fica marcado é a página */
  const marked = inside && (!open || !group.children || !expanded);
  const style = cn(ITEM, marked ? "bg-(--soft) text-(--ink)" : inside ? "text-(--ink)" : "text-(--muted) hover:bg-(--soft) hover:text-(--ink)");
  const show = open && expanded && !!group.children;

  return (
    <div>
      {group.href ? (
        <Link href={group.href} onClick={onGo} aria-current={inside ? "page" : undefined} title={open ? undefined : group.label} className={style}>
          <Row open={open} icon={group.icon} label={group.label} />
        </Link>
      ) : (
        <button type="button" onClick={onToggle} aria-expanded={show} title={open ? undefined : group.label} className={style}>
          <Row open={open} icon={group.icon} label={group.label} count={count} chevron={expanded} />
        </button>
      )}
      {group.children && (
        <div className={cn("grid transition-[grid-template-rows,opacity]", SMOOTH, show ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")} inert={!show}>
          <div className="min-h-0 overflow-hidden">
            <ul className="ml-[20px] mt-1 space-y-0.5 border-l border-(--line) pb-1 pl-2">
              {group.children.map((c) => (
                <li key={c.href}>
                  <Link href={c.href} onClick={onGo} aria-current={c.href === current ? "page" : undefined} className={cn("flex h-9 items-center gap-2.5 whitespace-nowrap rounded-lg px-2.5 text-[12.5px] transition-colors duration-300", c.href === current ? "bg-(--soft) font-medium text-(--ink)" : "text-(--muted) hover:bg-(--soft) hover:text-(--ink)")}>
                    <c.icon size={15} strokeWidth={1.6} className="shrink-0" />
                    {c.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

function Content({ open, name, photo, clients, onLogout, onGo, pinned, onPin }: Props & { open: boolean; onGo: () => void; pinned?: boolean; onPin?: () => void }) {
  const current = activeHref(usePathname());
  const home = [...NAV, SETTINGS].find((g) => g.children?.some((c) => c.href === current))?.label ?? "";
  const [expanded, setExpanded] = useState(home);
  useEffect(() => setExpanded(home), [home]);

  const section = (group: Group) => (
    <Section
      key={group.label}
      group={group}
      open={open}
      current={current}
      expanded={expanded === group.label}
      onToggle={() => setExpanded((v) => (v === group.label ? "" : group.label))}
      onGo={onGo}
      count={group.label === "Clientes" ? clients : undefined}
    />
  );

  return (
    <>
      <div className="flex h-12 shrink-0 items-center pl-[6px] text-(--ink)">
        <Logo height={28} maxWidth={open ? 140 : 30} />
        {onPin && (
          <button type="button" onClick={onPin} inert={!open} aria-pressed={pinned} aria-label={pinned ? "Recolher menu" : "Fixar menu aberto"} title={pinned ? "Recolher menu" : "Fixar menu aberto"} className={cn("ml-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-(--muted) hover:bg-(--soft) hover:text-(--ink)", reveal(open))}>
            {pinned ? <PanelLeftClose size={16} strokeWidth={1.6} /> : <PanelLeftOpen size={16} strokeWidth={1.6} />}
          </button>
        )}
      </div>

      <nav aria-label="Principal" data-lenis-prevent className="gc-scroll mt-5 min-h-0 flex-1 space-y-1 overflow-y-auto overflow-x-hidden">
        {NAV.map(section)}
      </nav>

      <div className="space-y-1 pt-3">
        {section(SETTINGS)}
        <button type="button" onClick={onLogout} title={open ? undefined : "Terminar sessão"} aria-label="Terminar sessão" className={cn(ITEM, "text-(--muted) hover:bg-(--soft) hover:text-(--ink)")}>
          <Row open={open} icon={LogOut} label="Terminar sessão" />
        </button>
        <div className="flex h-12 items-center gap-3 pl-[4px]">
          <Avatar name={name} src={photo} />
          <span className={cn("min-w-0", reveal(open))}>
            <span className="block truncate text-[13px] font-semibold">{name || "Equipa Growy"}</span>
            <span className="block text-[12px] text-(--muted)">Equipa Growy</span>
          </span>
        </div>
      </div>
    </>
  );
}

/* abre quando o rato entra e fecha quando sai. Fechada não tem caixa nem borda */
function Rail(props: Props) {
  const [hover, setHover] = useState(false);
  const [pinned, setPinned] = useState(false);
  const open = hover || pinned;
  const ref = useRef<HTMLElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const touched = useRef(false);

  /* num portátil o menu começa aberto; depois vale a escolha da pessoa */
  useEffect(() => {
    const saved = localStorage.getItem(PIN_KEY);
    setPinned(saved ? saved === "1" : window.innerWidth >= 1280);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  const set = (value: boolean, delay = 0) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setHover(value), delay);
  };
  const pin = () => {
    localStorage.setItem(PIN_KEY, pinned ? "0" : "1");
    setPinned(!pinned);
    if (pinned) {
      clearTimeout(timer.current);
      setHover(false);
    }
  };

  /* em tablets: tocar fora fecha */
  useEffect(() => {
    if (!hover) return;
    const outside = (e: globalThis.PointerEvent) => !ref.current?.contains(e.target as Node) && setHover(false);
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [hover]);

  return (
    <div className={cn("relative z-30 my-3 ml-3 hidden shrink-0 transition-[width] md:block", SMOOTH, pinned ? "w-[240px]" : "w-[62px]")}>
      <aside
        ref={ref}
        onPointerEnter={(e: PointerEvent) => e.pointerType !== "touch" && set(true, 60)}
        onPointerLeave={(e: PointerEvent) => {
          if (e.pointerType === "touch") return;
          set(false, 140);
          if (ref.current?.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
        }}
        onFocus={(e: FocusEvent) => (e.target as HTMLElement).matches(":focus-visible") && set(true)}
        onBlur={(e: FocusEvent) => !e.currentTarget.contains(e.relatedTarget) && set(false, 140)}
        onPointerDown={(e) => (touched.current = e.pointerType === "touch" && !open)}
        onClickCapture={(e) => {
          if (!touched.current) return;
          touched.current = false;
          e.preventDefault();
          e.stopPropagation();
          set(true);
        }}
        className={cn(
          "absolute inset-y-0 left-0 flex flex-col overflow-hidden rounded-[24px] border p-[9px] transition-[width,background-color,border-color,box-shadow]",
          SMOOTH,
          open ? "w-[240px] border-(--line) bg-(--shell)" : "w-[62px] border-transparent bg-transparent",
          hover && !pinned && "shadow-(--shadow-up)",
        )}
      >
        <Content {...props} open={open} pinned={pinned} onPin={pin} onGo={() => {}} />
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
            <motion.button type="button" aria-label="Fechar menu" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} className="absolute inset-0 bg-black/60" />
            <motion.aside initial={{ x: "-105%" }} animate={{ x: 0 }} exit={{ x: "-105%" }} transition={{ duration: 0.42, ease: EASE }} className="absolute inset-y-2 left-2 flex w-[min(280px,82vw)] flex-col rounded-[24px] border border-(--line) bg-(--shell) p-3">
              <button type="button" aria-label="Fechar menu" onClick={onClose} className="absolute right-3 top-4 p-2 text-(--muted)">
                <X size={18} />
              </button>
              <Content {...props} open onGo={onClose} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
