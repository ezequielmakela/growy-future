import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { STATUS } from "./format";

/* -------------------------------------------------------
   BOTÕES
------------------------------------------------------- */

const BTN = [
  "inline-flex items-center justify-center gap-2",
  "rounded-full text-[13px] font-medium",
  "transition-[opacity,background-color,transform]",
  "duration-200 active:scale-[0.98]",
  "disabled:pointer-events-none disabled:opacity-50",
  "focus-visible:outline-none focus-visible:ring-2",
  "focus-visible:ring-(--muted)",
].join(" ");

export const primary = cn(
  BTN,
  "h-10 bg-(--strong) px-4",
  "text-(--on-strong) hover:opacity-90",
);

export const secondary = cn(
  BTN,
  "h-10 border border-(--line)",
  "bg-(--card) px-4 text-(--ink)",
  "hover:bg-(--soft)",
);

export const iconButton = cn(
  BTN,
  "h-10 w-10 shrink-0 rounded-xl",
  "text-(--muted)",
  "hover:bg-(--soft)",
  "hover:text-(--ink)",
);

/* -------------------------------------------------------
   INPUT — UIVERSE
------------------------------------------------------- */

export const input = [
  "gc-input",
  "h-[50px] w-full",
  "rounded-[20px]",
  "border-2 border-(--line)",
  "bg-transparent",
  "px-3.5",
  "text-[16px] text-(--ink)",
  "outline-none",
  "placeholder:text-transparent",
  "transition-colors duration-300",
  "focus:border-(--input-focus)",
  "disabled:cursor-not-allowed",
  "disabled:opacity-50",
  "md:text-[14px]",
].join(" ");

/* -------------------------------------------------------
   CARTÃO
------------------------------------------------------- */

export function Card({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "min-w-0 rounded-2xl",
        "border border-(--line)",
        "bg-(--card)",
        "shadow-(--shadow)",
        className,
      )}
    >
      {children}
    </section>
  );
}

/* -------------------------------------------------------
   TÍTULO DO CARTÃO
------------------------------------------------------- */

export function CardTitle({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex min-h-10 flex-wrap items-center justify-between gap-2">
      <h2 className="text-[14px] font-semibold tracking-[-0.01em]">
        {title}
      </h2>

      {children}
    </div>
  );
}

/* -------------------------------------------------------
   FILTROS
------------------------------------------------------- */

export function Pills<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: [T, string][];
  onChange: (value: T) => void;
}) {
  return (
    <div
      className={cn(
        "flex max-w-full gap-1 overflow-x-auto",
        "rounded-full border border-(--line)",
        "bg-(--card) p-1",
        "[scrollbar-width:none]",
        "[&::-webkit-scrollbar]:hidden",
      )}
    >
      {options.map(([key, label]) => (
        <button
          key={key}
          type="button"
          onClick={() => onChange(key)}
          aria-pressed={value === key}
          className={cn(
            "h-8 shrink-0 rounded-full px-3",
            "text-[11px] font-medium",
            "transition-colors duration-200",
            value === key
              ? "bg-(--soft) text-(--ink)"
              : "text-(--muted) hover:text-(--ink)",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

/* -------------------------------------------------------
   BADGE
------------------------------------------------------- */

export function Badge({
  status,
}: {
  status: string;
}) {
  const dot =
    status === "active"
      ? "bg-(--ink)"
      : status === "expired" || status === "suspended"
        ? "border border-(--muted)"
        : "bg-(--muted)";

  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.5",
        "whitespace-nowrap rounded-full",
        "border border-(--line) px-2.5",
        "text-[11px] font-medium",
      )}
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          dot,
        )}
      />

      {STATUS[status] ?? status}
    </span>
  );
}

/* -------------------------------------------------------
   ESTADO VAZIO
------------------------------------------------------- */

export function Empty({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="px-6 py-10 text-center">
      <p className="text-[12px] font-medium">
        {title}
      </p>

      {children && (
        <div className="mt-1 text-[12px] text-(--muted)">
          {children}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------
   FIELD — FLOATING INPUT
   From Uiverse.io by Maximinodotpy -
   https://uiverse.io/Maximinodotpy/thin-sheep-13
   MIT License, Copyright (c) Maximinodotpy (Maxim Maeder)
------------------------------------------------------- */

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="gc-inputGroup">
      <span className="gc-inputGroup__control">
        {children}
      </span>

      <span className="gc-inputGroup__label">
        {label}
      </span>

      {hint && (
        <span className="gc-inputGroup__hint">
          {hint}
        </span>
      )}
    </label>
  );
}

/* -------------------------------------------------------
   AVATAR
------------------------------------------------------- */

export function Avatar({
  name,
  src,
  size = 32,
}: {
  name: string;
  src?: string;
  size?: number;
}) {
  const initial =
    name?.trim().slice(0, 1).toUpperCase() || "G";

  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center",
        "overflow-hidden rounded-full",
        "border border-(--line)",
        "bg-(--soft)",
        "text-[12px] font-semibold",
        "text-(--muted)",
      )}
      style={{
        width: size,
        height: size,
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src ? (
        <img
          src={src}
          alt=""
          className="h-full w-full object-cover"
        />
      ) : (
        initial
      )}
    </span>
  );
}
