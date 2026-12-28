"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { compact, kz, longDay, month, monthYear, num, parse } from "./format";
import type { Point } from "./types";

/* um número redondo acima do maior valor, para a escala se ler bem */
function ceiling(max: number) {
  if (max <= 0) return 1000;
  const step = 10 ** Math.floor(Math.log10(max));
  return [1, 2, 4, 5, 8, 10].map((m) => m * step).find((v) => v >= max) ?? 10 * step;
}

function accumulate(points: Point[]) {
  let value = 0;
  let previous = 0;
  return points.map((p) => {
    value += p.value;
    previous += p.previous ?? 0;
    return { ...p, value: p.future ? 0 : value, previous: p.previous === null ? null : previous };
  });
}

export function BarChart({ points, monthly, cumulative, hidden, unit = ["pagamento", "pagamentos"] }: { points: Point[]; monthly: boolean; cumulative?: boolean; hidden?: boolean; unit?: [string, string] }) {
  const value = (v: number) => (hidden ? "••••" : kz(v));
  const [hover, setHover] = useState<number | null>(null);
  const data = cumulative ? accumulate(points) : points;
  const top = ceiling(Math.max(0, ...data.flatMap((p) => [p.value, p.previous ?? 0])));
  const height = (v: number) => `${(v / top) * 100}%`;
  const every = data.length > 20 ? 5 : data.length > 12 ? 2 : 1;
  const active = hover === null ? null : data[hover];
  const delay = Math.min(22, 500 / Math.max(1, data.length));

  return (
    <div className="mt-5 flex gap-2 text-[11px] text-(--muted)">
      <div aria-hidden className="flex h-56 w-9 shrink-0 flex-col justify-between text-right tabular-nums">
        {[top, top / 2, 0].map((v, i) => <span key={i} className={cn("leading-none", i === 0 && "-translate-y-1", i === 2 && "translate-y-1")}>{hidden ? "••" : compact(v)}</span>)}
      </div>

      <div className="min-w-0 flex-1">
        <div className="relative h-56" onPointerLeave={() => setHover(null)}>
          <div aria-hidden className="absolute inset-x-0 top-0 border-t border-dashed border-(--line)" />
          <div aria-hidden className="absolute inset-x-0 top-1/2 border-t border-dashed border-(--line)" />
          <div className="absolute inset-0 flex items-stretch">
            {data.map((p, i) => (
              <button
                key={p.date}
                type="button"
                aria-label={`${monthly ? monthYear(p.date) : longDay(p.date)}: ${value(p.value)}`}
                onPointerEnter={() => setHover(i)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                onClick={() => setHover(i)}
                className={cn("relative min-w-0 flex-1 rounded-md outline-offset-[-2px]", hover === i && "bg-(--soft)")}
              >
                {!!p.previous && <span className="gc-bar absolute bottom-0 left-[8%] right-[8%] rounded-t-[4px] bg-(--ghost)" style={{ height: height(p.previous) }} />}
                <span
                  className={cn("gc-bar absolute bottom-0 rounded-t-[3px]", p.previous ? "left-[26%] right-[26%]" : "left-[18%] right-[18%]", p.value ? "bg-(--strong)" : p.future ? "bg-(--line)" : "bg-(--ghost)")}
                  style={{ height: p.value ? height(p.value) : 2, animationDelay: `${i * delay}ms` }}
                />
              </button>
            ))}
          </div>

          {active && hover !== null && (
            <div role="status" className="pointer-events-none absolute top-0 z-10 w-44 rounded-xl border border-(--line) bg-(--card) px-3 py-2.5 text-(--ink) shadow-(--shadow-up)" style={{ left: `clamp(0px, calc(${((hover + 0.5) / data.length) * 100}% - 88px), calc(100% - 176px))` }}>
              <p className="text-[12px] text-(--muted) first-letter:uppercase">{monthly ? monthYear(active.date) : longDay(active.date)}</p>
              <p className="mt-0.5 text-[15px] font-semibold tabular-nums">{value(active.value)}</p>
              {!cumulative && active.count > 0 && (
                <p className="truncate text-[12px] text-(--muted)">
                  {num(active.count)} {active.count === 1 ? unit[0] : unit[1]}
                  {active.names.length > 0 && `: ${active.names.join(", ")}`}
                </p>
              )}
              {active.previous !== null && <p className="mt-1 text-[12px] tabular-nums text-(--muted)">Antes: {value(active.previous)}</p>}
            </div>
          )}
        </div>

        <div aria-hidden className="mt-2 flex h-4 tabular-nums">
          {data.map((p, i) => {
            const label = monthly ? month(p.date) : parse(p.date).getDate();
            const sparse = i % every === 0;
            return (
              <span key={p.date} className={cn("flex min-w-0 flex-1 justify-center whitespace-nowrap", hover === i && "text-(--ink)")}>
                <span className={cn(!sparse && (data.length > 20 ? "invisible xl:visible" : "invisible sm:visible"))}>{label}</span>
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
