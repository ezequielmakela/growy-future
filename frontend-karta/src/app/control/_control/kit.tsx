"use client";

import { useId, type ReactNode } from "react";
import { motion } from "framer-motion";
import { ArrowDownRight, ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { STATUS } from "./format";
import type { Status } from "./types";
import "@/components/ui/buttons.css";

export const EASE = [0.32, 0.72, 0, 1] as const;

const BTN = "gc-btn inline-flex items-center justify-center gap-2 rounded-full text-[13px] font-medium transition-[opacity,background-color,color,transform] duration-300 ease-[cubic-bezier(.32,.72,0,1)] active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40";
export const primary = cn(BTN, "h-10 bg-(--strong) px-4 text-(--on-strong)! hover:opacity-90");
export const secondary = cn(BTN, "h-10 border border-(--line) px-4 text-(--ink) hover:bg-(--soft)");
export const iconButton = cn(BTN, "h-10 w-10 shrink-0 text-(--muted) hover:bg-(--soft) hover:text-(--ink)");
/* 16px no telemóvel para o iPhone não fazer zoom */
export const field = "h-11 w-full min-w-0 rounded-xl border border-(--line) bg-transparent px-3.5 text-[16px] text-(--ink) outline-none transition-colors placeholder:text-(--muted) focus:border-(--muted) md:text-[13px]";

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cn("min-w-0 rounded-2xl border border-(--line) bg-(--card) [--fi-surface:var(--card)]", className)}>{children}</section>;
}

export function CardTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex min-h-8 flex-wrap items-center justify-between gap-2">
      <h2 className="text-[14px] font-semibold tracking-[-0.01em]">{title}</h2>
      {children}
    </div>
  );
}

export function PageHead({ title, note, children }: { title: string; note?: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h2 className="truncate text-[22px] font-semibold tracking-[-0.03em]">{title}</h2>
        {note && <p className="mt-1 text-[13px] text-(--muted)">{note}</p>}
      </div>
      {children}
    </div>
  );
}

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  const id = useId();
  return (
    <div className="flex max-w-full gap-0.5 overflow-x-auto rounded-full border border-(--line) p-1 [scrollbar-width:none]">
      {options.map(([key, label]) => (
        <button key={key} type="button" onClick={() => onChange(key)} aria-pressed={value === key} className={cn("relative h-7 shrink-0 rounded-full px-3 text-[12px] font-medium transition-colors duration-300", value === key ? "text-(--ink)" : "text-(--muted) hover:text-(--ink)")}>
          {value === key && <motion.span layoutId={id} transition={{ duration: 0.35, ease: EASE }} className="absolute inset-0 rounded-full bg-(--soft)" />}
          <span className="relative">{label}</span>
        </button>
      ))}
    </div>
  );
}

export function Change({ value }: { value: number | null | undefined }) {
  if (value === null || value === undefined) return null;
  const Icon = value >= 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span className="inline-flex items-center gap-0.5 text-[12px] font-medium tabular-nums text-(--muted)">
      <Icon size={13} />
      {Math.abs(value).toLocaleString("pt-AO", { maximumFractionDigits: 0 })}%
    </span>
  );
}

export function Badge({ status }: { status: Status }) {
  const dot = status === "active" ? "bg-(--ink)" : status === "expired" || status === "suspended" ? "border border-(--muted)" : "bg-(--muted)";
  return (
    <span className="inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full border border-(--line) px-2.5 text-[12px] font-medium">
      <span className={cn("h-1.5 w-1.5 rounded-full", dot)} />
      {STATUS[status]}
    </span>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="px-6 py-10 text-center">
      <p className="text-[13px] font-medium">{title}</p>
      {children && <div className="mt-1 text-[13px] text-(--muted)">{children}</div>}
    </div>
  );
}

export function ErrorBar({ message, onRetry }: { message: string; onRetry: () => void }) {
  if (!message) return null;
  return (
    <div role="alert" className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-(--line) bg-(--card) px-4 py-3 text-[13px]">
      {message}
      <button type="button" onClick={onRetry} className="shrink-0 font-semibold underline underline-offset-4">
        Tentar de novo
      </button>
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse rounded-2xl bg-(--soft) motion-reduce:animate-none", className)} />;
}

export function Loading() {
  return (
    <div role="status" aria-label="A carregar" className="space-y-3">
      <Skeleton className="h-24" />
      <Skeleton className="h-64" />
    </div>
  );
}

export function Pager({ page, pages, onPage }: { page: number; pages: number; onPage: (p: number) => void }) {
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-end gap-2 pt-3 text-[12px] text-(--muted)">
      Página {page} de {pages}
      <button type="button" aria-label="Página anterior" disabled={page <= 1} onClick={() => onPage(page - 1)} className={cn(secondary, "!h-9 !w-9 !px-0")}>
        <ChevronLeft size={15} />
      </button>
      <button type="button" aria-label="Página seguinte" disabled={page >= pages} onClick={() => onPage(page + 1)} className={cn(secondary, "!h-9 !w-9 !px-0")}>
        <ChevronRight size={15} />
      </button>
    </div>
  );
}

export function Avatar({ name, src, size = 34 }: { name: string; src?: string; size?: number }) {
  return (
    <span className="flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-(--line) bg-(--soft) text-[12px] font-semibold text-(--ink)" style={{ width: size, height: size }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src ? <img src={src} alt="" className="h-full w-full object-cover" /> : name.slice(0, 1).toUpperCase() || "G"}
    </span>
  );
}
