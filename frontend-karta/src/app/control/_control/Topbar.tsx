"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, Menu, Moon, RefreshCw, Search, Sun, X, type LucideIcon } from "lucide-react";
import { FloatingInput } from "@/components/ui/floating-input";
import { cn } from "@/lib/utils";
import { STATUS } from "./format";
import { EASE, iconButton } from "./ui";
import type { Client } from "./types";

const POP = "absolute right-0 top-[calc(100%+8px)] z-40 overflow-hidden rounded-2xl border border-(--line) bg-(--card) text-(--ink) shadow-(--shadow-up)";
const pop = { initial: { opacity: 0, y: -6, scale: 0.98 }, animate: { opacity: 1, y: 0, scale: 1 }, exit: { opacity: 0, y: -4, scale: 0.99 }, transition: { duration: 0.22, ease: EASE } };

function useDismiss(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && close();
    const key = (e: globalThis.KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("keydown", key);
    };
  }, [open, close]);
  return ref;
}

function ClientSearch({ clients, onPick }: { clients: Client[]; onPick: (c: Client) => void }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [mobile, setMobile] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const [close] = useState(() => () => {
    setOpen(false);
    setMobile(false);
  });
  const ref = useDismiss(open || mobile, close);

  const needle = query.trim().toLocaleLowerCase("pt-AO");
  const results = needle ? clients.filter((c) => [c.name, c.slug, c.owner, c.whatsapp].join(" ").toLocaleLowerCase("pt-AO").includes(needle)).slice(0, 6) : [];

  useEffect(() => {
    const key = (e: globalThis.KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "k") return;
      e.preventDefault();
      setMobile(true);
      setTimeout(() => input.current?.focus(), 30);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  const pick = (c: Client) => {
    onPick(c);
    setQuery("");
    close();
    input.current?.blur();
  };

  const keys = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && results[index]) pick(results[index]);
  };

  return (
    <div ref={ref} className="md:relative">
      <button type="button" aria-label="Procurar" onClick={() => { setMobile(true); setTimeout(() => input.current?.focus(), 30); }} className={cn(iconButton, "md:!hidden")}>
        <Search size={18} strokeWidth={1.6} />
      </button>
      <div className={cn("items-center gap-1 md:static md:flex md:w-64 md:bg-transparent md:p-0 lg:w-80", mobile ? "absolute inset-x-0 top-0 z-40 flex h-full bg-(--bg)" : "hidden")}>
        <FloatingInput
          ref={input}
          compact
          label="Procurar cliente"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setIndex(0); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={keys}
          trailing={<kbd className="mr-2 hidden rounded-md border border-(--line) px-1.5 font-sans text-[11px] text-(--muted) lg:block">Ctrl K</kbd>}
        />
        <button type="button" aria-label="Fechar pesquisa" onClick={close} className={cn(iconButton, "md:!hidden")}>
          <X size={18} />
        </button>
      </div>
      <AnimatePresence>
        {open && needle && (
          <motion.div {...pop} className={cn(POP, "left-0 md:left-auto md:w-80")}>
            {results.length === 0 ? (
              <p className="px-4 py-5 text-center text-[13px] text-(--muted)">Nenhum cliente encontrado.</p>
            ) : (
              <ul className="p-1.5">
                {results.map((c, i) => (
                  <li key={c.slug}>
                    <button type="button" onPointerEnter={() => setIndex(i)} onClick={() => pick(c)} className={cn("flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors", i === index && "bg-(--soft)")}>
                      <span className="min-w-0">
                        <span className="block truncate text-[13px] font-medium">{c.name}</span>
                        <span className="block truncate text-[12px] text-(--muted)">{c.owner || c.slug}</span>
                      </span>
                      <span className="shrink-0 text-[12px] text-(--muted)">{STATUS[c.contract_status] ?? c.contract_status}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Notifications({ clients, onPay }: { clients: Client[]; onPay: (c: Client) => void }) {
  const [open, setOpen] = useState(false);
  const [close] = useState(() => () => setOpen(false));
  const ref = useDismiss(open, close);
  const items = ["grace", "expired", "pending", "expiring"].flatMap((s) => clients.filter((c) => c.contract_status === s));

  return (
    <div ref={ref} className="sm:relative">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label={`Notificações: ${items.length}`} className={cn(iconButton, "relative")}>
        <Bell size={18} strokeWidth={1.6} />
        {items.length > 0 && <span className="absolute right-2.5 top-2.5 h-1.5 w-1.5 rounded-full bg-(--ink) ring-2 ring-(--bg)" />}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div {...pop} className={cn(POP, "left-0 sm:left-auto sm:w-80")}>
            <div className="flex items-center justify-between border-b border-(--line) px-4 py-3">
              <p className="text-[13px] font-semibold">Notificações</p>
              <span className="text-[12px] text-(--muted)">{items.length}</span>
            </div>
            {items.length === 0 ? (
              <p className="px-4 py-8 text-center text-[13px] text-(--muted)">Está tudo em dia.</p>
            ) : (
              <ul data-lenis-prevent className="gc-scroll max-h-80 divide-y divide-(--line) overflow-y-auto">
                {items.map((c) => (
                  <li key={c.slug}>
                    <button type="button" onClick={() => { close(); onPay(c); }} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-(--soft)">
                      <span className="min-w-0">
                        <span className="block truncate text-[13px] font-medium">{c.name}</span>
                        <span className="block text-[12px] text-(--muted)">{STATUS[c.contract_status] ?? c.contract_status}</span>
                      </span>
                      <span className="shrink-0 text-[12px] font-medium">Registar</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Topbar({
  title, icon: Icon, theme, refreshing, clients, onMenu, onTheme, onRefresh, onPick, onPay,
}: {
  title: string;
  icon: LucideIcon;
  theme: "light" | "dark";
  refreshing: boolean;
  clients: Client[];
  onMenu: () => void;
  onTheme: () => void;
  onRefresh: () => void;
  onPick: (c: Client) => void;
  onPay: (c: Client) => void;
}) {
  return (
    <header className="relative flex h-14 shrink-0 items-center gap-1 px-1 [--fi-surface:var(--bg)] sm:px-2">
      <button type="button" onClick={onMenu} aria-label="Abrir menu" className={cn(iconButton, "md:!hidden")}>
        <Menu size={19} strokeWidth={1.6} />
      </button>
      <h1 className="mr-auto flex min-w-0 items-center gap-2.5 text-[14px] font-medium">
        <Icon size={17} strokeWidth={1.6} className="hidden shrink-0 text-(--muted) sm:block" />
        <span className="truncate">{title}</span>
      </h1>
      <ClientSearch clients={clients} onPick={onPick} />
      <button type="button" onClick={onRefresh} disabled={refreshing} aria-label="Actualizar" className={cn(iconButton, "max-[380px]:!hidden")}>
        <RefreshCw size={17} strokeWidth={1.6} className={refreshing ? "animate-spin" : ""} />
      </button>
      <Notifications clients={clients} onPay={onPay} />
      <button type="button" onClick={onTheme} aria-label={theme === "light" ? "Modo escuro" : "Modo claro"} className={iconButton}>
        {theme === "light" ? <Moon size={18} strokeWidth={1.6} /> : <Sun size={18} strokeWidth={1.6} />}
      </button>
    </header>
  );
}
