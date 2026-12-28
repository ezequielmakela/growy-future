/*
 * From Uiverse.io by _7948 - https://uiverse.io/_7948/kind-lizard-11
 * MIT License, Copyright (c) _7948 (BogdanMUIY)
 */
"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import styles from "./PeriodSwitch.module.css";
import type { Period } from "./types";

const PERIODS: [Period, string][] = [["today", "Hoje"], ["month", "Este mês"], ["30d", "30 dias"], ["year", "Este ano"], ["all", "Tudo"]];

export function PeriodSwitch({ value, onChange, only }: { value: Period; onChange: (p: Period) => void; only?: Period[] }) {
  const periods = only ? PERIODS.filter(([key]) => only.includes(key)) : PERIODS;
  const name = useId();
  const root = useRef<HTMLFieldSetElement>(null);
  const [box, setBox] = useState({ left: 0, width: 0 });
  const [ready, setReady] = useState(false);

  useLayoutEffect(() => {
    const measure = () => {
      const label = root.current?.querySelector<HTMLElement>(`[data-period="${value}"]`);
      if (label) setBox({ left: label.offsetLeft, width: label.offsetWidth });
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (root.current) observer.observe(root.current);
    return () => observer.disconnect();
  }, [value]);

  /* a primeira posição aparece sem deslizar */
  useEffect(() => {
    const frame = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <>
      <fieldset ref={root} aria-label="Período" className={`${styles.island} max-md:!hidden`}>
        <span aria-hidden className={styles.indicator} style={{ width: box.width, transform: `translateX(${box.left}px)`, transition: ready ? undefined : "none" }} />
        {periods.map(([key, label]) => (
          <span key={key} className="contents">
            <input type="radio" id={`${name}-${key}`} name={name} checked={value === key} onChange={() => onChange(key)} />
            <label htmlFor={`${name}-${key}`} data-period={key}>{label}</label>
          </span>
        ))}
      </fieldset>

      <label className="relative md:hidden">
        <select aria-label="Período" value={value} onChange={(e) => onChange(e.target.value as Period)} className="h-10 appearance-none rounded-full border border-(--line) bg-(--card) pl-4 pr-9 text-[16px] font-medium text-(--ink)">
          {periods.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
        <ChevronDown size={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-(--muted)" />
      </label>
    </>
  );
}
