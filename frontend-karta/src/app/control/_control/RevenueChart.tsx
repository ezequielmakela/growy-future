"use client";

import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { compact, kz, longDay, month, monthYear, parse } from "./format";
import type { Point } from "./types";

const W = 1000;
const H = 240;

/* curva sem exageros: cada troço sai e chega na horizontal, nunca desce abaixo de zero */
const curve = (p: [number, number][]) =>
  p.reduce((d, [x, y], i) => {
    if (!i) return `M${x},${y}`;
    const [px, py] = p[i - 1];
    const mid = (px + x) / 2;
    return `${d} C${mid},${py} ${mid},${y} ${x},${y}`;
  }, "");

export function RevenueChart({ points, monthly, cumulative, hidden }: { points: Point[]; monthly: boolean; cumulative: boolean; hidden: boolean }) {
  const fill = useId();
  const [hover, setHover] = useState<number | null>(null);

  let sum = 0;
  let before = 0;
  const data = points.map((p) => {
    sum += p.value;
    before += p.previous ?? 0;
    return { ...p, value: cumulative ? sum : p.value, previous: p.previous === null ? null : cumulative ? before : p.previous };
  });

  const n = data.length;
  const top = Math.max(1, ...data.flatMap((p) => [p.future ? 0 : p.value, p.previous ?? 0])) * 1.15;
  const x = (i: number) => ((i + 0.5) / n) * W;
  const y = (v: number) => H - 4 - (v / top) * (H - 16);
  const now = data.map((p, i) => ({ p, i })).filter(({ p }) => !p.future);
  const line = curve(now.map(({ p, i }) => [x(i), y(p.value)]));
  const old = curve(data.flatMap((p, i) => (p.previous === null ? [] : [[x(i), y(p.previous)] as [number, number]])));
  const hasOld = data.some((p) => p.previous);
  const last = now.at(-1);
  const shown = hover ?? last?.i ?? null;
  const point = shown === null ? null : data[shown];
  const every = n > 20 ? 6 : n > 12 ? 3 : 1;
  const money = (v: number) => (hidden ? "••••" : kz(v));

  /* sem dinheiro no período não há curva: um eixo vazio não diz nada */
  if (!data.some((p) => p.value || p.previous)) return <p className="py-10 text-center text-[13px] text-(--hero-muted)">Ainda sem pagamentos neste período</p>;

  return (
    <div className="mt-4 text-(--hero-ink)">
      <p role="status" className="flex h-4 flex-wrap gap-x-3 text-[12px] tabular-nums text-(--hero-muted)">
        {point && (
          <>
            <span className="first-letter:uppercase">{monthly ? monthYear(point.date) : longDay(point.date)}</span>
            {!point.future && <span className="font-semibold text-(--hero-ink)">{money(point.value)}</span>}
            {hover !== null && point.previous !== null && <span>Antes: {money(point.previous)}</span>}
          </>
        )}
      </p>

      <div className="relative mt-3 h-44 sm:h-48" onPointerLeave={() => setHover(null)}>
        {[0, 1, 2].map((i) => (
          <div key={i} aria-hidden className="absolute inset-x-0 border-t border-current/10" style={{ top: `${i * 33.33}%` }} />
        ))}
        <span aria-hidden className="absolute right-0 top-1 text-[11px] text-(--hero-muted)">{hidden ? "" : compact(top)}</span>

        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden className="absolute inset-0 h-full w-full overflow-visible">
          <defs>
            <linearGradient id={fill} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="currentColor" stopOpacity="0.2" />
              <stop offset="1" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
          </defs>
          {hasOld && <path d={old} fill="none" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1.5" strokeDasharray="4 5" vectorEffect="non-scaling-stroke" />}
          {now.length > 1 && (
            <>
              <path className="gc-fade" d={`${line} L${x(now[now.length - 1].i)},${H} L${x(now[0].i)},${H} Z`} fill={`url(#${fill})`} />
              <path className="gc-glow gc-reveal" d={line} fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            </>
          )}
        </svg>

        {point && shown !== null && !point.future && (
          <>
            {hover !== null && <div aria-hidden className="absolute inset-y-0 w-px bg-current/20" style={{ left: `${x(shown) / 10}%` }} />}
            <span aria-hidden className="gc-dot absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-current" style={{ left: `${x(shown) / 10}%`, top: `${(y(point.value) / H) * 100}%` }} />
          </>
        )}

        <div className="absolute inset-0 flex">
          {data.map((p, i) => (
            <button key={p.date} type="button" aria-label={`${monthly ? monthYear(p.date) : longDay(p.date)}: ${money(p.value)}`} onPointerEnter={() => setHover(i)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} onClick={() => setHover(i)} className="min-w-0 flex-1" />
          ))}
        </div>
      </div>

      <div aria-hidden className="mt-2 flex h-4 text-[11px] tabular-nums text-(--hero-muted)">
        {data.map((p, i) => (
          <span key={p.date} className={cn("flex min-w-0 flex-1 justify-center whitespace-nowrap", hover === i && "text-(--hero-ink)")}>
            {i % every === 0 ? (monthly ? month(p.date) : parse(p.date).getDate()) : ""}
          </span>
        ))}
      </div>
    </div>
  );
}
