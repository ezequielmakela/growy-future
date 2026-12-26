import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { STATUS } from "./format";

const BTN = "inline-flex items-center justify-center gap-2 rounded-full text-[13px] font-medium transition-[opacity,background-color,transform] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50";
export const primary = cn(BTN, "h-10 bg-(--strong) px-4 text-(--on-strong) hover:opacity-90");
export const secondary = cn(BTN, "h-10 border border-(--line) bg-(--card) px-4 text-(--ink) hover:bg-(--soft)");
export const iconButton = cn(BTN, "h-10 w-10 shrink-0 text-(--muted) hover:bg-(--soft) hover:text-(--ink)");
export const input = "h-11 w-full rounded-xl border border-(--line) bg-(--card) px-3.5 text-[16px] text-(--ink) outline-none placeholder:text-(--muted) focus:border-(--muted) md:text-[14px]";

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cn("min-w-0 rounded-2xl border border-(--line) bg-(--card) shadow-(--shadow)", className)}>{children}</section>;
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
  return (
    <div className="flex max-w-full gap-1 overflow-x-auto rounded-full border border-(--line) bg-(--card) p-1 [scrollbar-width:none]">
      {options.map(([key, label]) => (
        <button key={key} type="button" onClick={() => onChange(key)} aria-pressed={value === key} className={cn("h-7 shrink-0 rounded-full px-3 text-[12px] font-medium transition-colors", value === key ? "bg-(--soft) text-(--ink)" : "text-(--muted) hover:text-(--ink)")}>
          {label}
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

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] text-(--muted)">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-[12px] text-(--muted)">{hint}</span>}
    </label>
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
