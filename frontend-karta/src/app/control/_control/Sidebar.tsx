"use client";

import Image from "next/image";
import { History, House, LogOut, Search, Settings, Store, Wallet, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar } from "./ui";
import type { Tab } from "./types";

export const NAV = [
  { id: "overview", label: "Início", icon: House },
  { id: "clients", label: "Clientes", icon: Store },
  { id: "payments", label: "Pagamentos", icon: Wallet },
  { id: "activity", label: "Actividade", icon: History },
] as const;

interface Props {
  tab: Tab;
  onTab: (t: Tab) => void;
  onSearch: () => void;
  onLogout: () => void;
  name: string;
  photo: string;
  clients: number;
}

/* fechada mostra só ícones; abre ao passar o rato ou com o teclado, por cima do conteúdo */
const reveal = "whitespace-nowrap md:opacity-0 md:transition-opacity md:duration-200 md:group-hover/side:opacity-100 md:group-focus-within/side:opacity-100";

function Item({ active, icon: Icon, label, count, onClick }: { active?: boolean; icon: typeof House; label: string; count?: number; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-current={active ? "page" : undefined} title={label} className={cn("flex h-10 w-full items-center gap-3 rounded-xl border px-[11px] text-[13px] font-medium transition-colors", active ? "border-(--line) bg-(--nav-on) text-(--nav-on-ink) shadow-(--shadow)" : "border-transparent text-(--muted) hover:bg-(--soft) hover:text-(--ink)")}>
      <Icon size={18} strokeWidth={1.6} className="shrink-0" />
      <span className={reveal}>{label}</span>
      {count !== undefined && <span className={cn("ml-auto text-[12px] tabular-nums opacity-70", reveal)}>{count}</span>}
    </button>
  );
}

function Content({ tab, onTab, onSearch, onLogout, name, photo, clients }: Props) {
  return (
    <>
      <div className="flex h-14 shrink-0 items-center gap-3 px-[5px]">
        <Image src="/logo.jpg" alt="Growy" width={36} height={36} className="h-9 w-9 shrink-0 rounded-[10px] object-cover" />
        <span className={cn("text-[14px] font-semibold", reveal)}>Growy Control</span>
      </div>
      <button type="button" onClick={onSearch} title="Procurar cliente" className="mt-3 flex h-10 w-full items-center gap-3 rounded-xl border border-(--line) bg-(--card) px-[11px] text-[13px] text-(--muted) hover:text-(--ink)">
        <Search size={18} strokeWidth={1.6} className="shrink-0" />
        <span className={reveal}>Procurar</span>
        <kbd className={cn("ml-auto rounded-md border border-(--line) px-1.5 font-sans text-[11px]", reveal)}>Ctrl K</kbd>
      </button>
      <p className={cn("mb-2 mt-5 px-3 text-[12px] text-(--muted)", reveal)}>Menu</p>
      <nav aria-label="Principal" className="space-y-1">
        {NAV.map((n) => (
          <Item key={n.id} icon={n.icon} label={n.label} active={tab === n.id} count={n.id === "clients" ? clients : undefined} onClick={() => onTab(n.id)} />
        ))}
      </nav>
      <div className="mt-auto space-y-1 border-t border-(--line) pt-3">
        <div className="flex h-12 items-center gap-3 px-[7px]">
          <Avatar name={name} src={photo} />
          <span className={cn("min-w-0", reveal)}>
            <span className="block truncate text-[13px] font-semibold">{name || "Equipa Growy"}</span>
            <span className="block text-[12px] text-(--muted)">Equipa Growy</span>
          </span>
        </div>
        <Item icon={Settings} label="Definições" active={tab === "settings"} onClick={() => onTab("settings")} />
        <Item icon={LogOut} label="Terminar sessão" onClick={onLogout} />
      </div>
    </>
  );
}

export function Sidebar({ open, onClose, ...props }: Props & { open: boolean; onClose: () => void }) {
  return (
    <>
      <div className="sticky top-3 z-30 hidden h-[calc(100dvh-24px)] w-[68px] shrink-0 md:block">
        <aside className="group/side absolute inset-y-0 left-0 z-40 flex w-[68px] flex-col overflow-hidden rounded-2xl border border-(--line) bg-(--shell) p-[11px] transition-[width,box-shadow] duration-300 ease-[cubic-bezier(.22,.8,.24,1)] hover:w-60 hover:shadow-[0_24px_60px_-24px_rgb(0_0_0/0.35)] focus-within:w-60">
          <Content {...props} />
        </aside>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button type="button" aria-label="Fechar menu" onClick={onClose} className="absolute inset-0 bg-black/50" />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col border-r border-(--line) bg-(--shell) p-3">
            <button type="button" aria-label="Fechar menu" onClick={onClose} className="absolute right-3 top-5 p-2 text-(--muted)">
              <X size={18} />
            </button>
            <Content {...props} onTab={(t) => { props.onTab(t); onClose(); }} onSearch={() => { props.onSearch(); onClose(); }} />
          </aside>
        </div>
      )}
    </>
  );
}
