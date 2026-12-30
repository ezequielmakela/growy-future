"use client";

import { useId, type ReactNode } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { STATUS } from "./format";
import "@/components/ui/buttons.css";

export const EASE = [0.32, 0.72, 0, 1] as const;

const BTN = "gc-btn inline-flex items-center justify-center gap-2 rounded-full text-[13px] font-medium transition-[opacity,background-color,color,box-shadow,transform] duration-300 ease-[cubic-bezier(.32,.72,0,1)] active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50";
export const primary = cn(BTN, "h-10 bg-(--strong) px-4 text-(--on-strong)! hover:-translate-y-px hover:shadow-(--shadow-up)");
export const secondary = cn(BTN, "h-10 border border-(--line) bg-(--card) px-4 text-(--ink) hover:bg-(--soft)");
export const iconButton = cn(BTN, "h-10 w-10 shrink-0 text-(--muted) hover:bg-(--soft) hover:text-(--ink)");

export function Card({ children, className, id }: { children: ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={cn("min-w-0 scroll-mt-4 rounded-2xl border border-(--line) bg-(--card) shadow-(--shadow) transition-shadow duration-500 [--fi-surface:var(--card)] hover:shadow-(--shadow-up)", className)}>
      {children}
    </section>
  );
}

export function CardTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex min-h-12 flex-wrap items-center justify-between gap-2">
      <h2 className="text-[15px] font-semibold tracking-[-0.01em]">{title}</h2>
      {children}
    </div>
  );
}

export function Pills<T extends string>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  const id = useId();
  return (
    <div className="flex max-w-full gap-0.5 overflow-x-auto rounded-full border border-(--line) bg-(--card) p-1 [scrollbar-width:none]">
      {options.map(([key, label]) => (
        <button key={key} type="button" onClick={() => onChange(key)} aria-pressed={value === key} className={cn("relative h-7 shrink-0 rounded-full px-3 text-[12px] font-medium transition-colors duration-300", value === key ? "text-(--ink)" : "text-(--muted) hover:text-(--ink)")}>
          {value === key && <motion.span layoutId={id} transition={{ duration: 0.35, ease: EASE }} className="absolute inset-0 rounded-full bg-(--soft)" />}
          <span className="relative">{label}</span>
        </button>
      ))}
    </div>
  );
}

export function Badge({ status }: { status: string }) {
  const dot = status === "active" ? "bg-(--ink)" : status === "expired" || status === "suspended" ? "border border-(--muted)" : "bg-(--muted)";
  return (
    <span className="inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full border border-(--line) px-2.5 text-[12px] font-medium">
      <span className={cn("h-1.5 w-1.5 rounded-full", dot)} />
      {STATUS[status] ?? status}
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

export function Avatar({ name, src, size = 32 }: { name: string; src?: string; size?: number }) {
  return (
    <span className="flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-(--line) bg-(--soft) text-[12px] font-semibold" style={{ width: size, height: size }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src ? <img src={src} alt="" className="h-full w-full object-cover" /> : name.slice(0, 1).toUpperCase() || "G"}
    </span>
  );
}
