"use client";

import { useEffect, useRef } from "react";
import { animate, useReducedMotion } from "framer-motion";

const plain = new Intl.NumberFormat("pt-AO", { maximumFractionDigits: 0 });
const defaultFormat = (v: number) => plain.format(v);

/* o número sobe do zero até ao valor real; quando muda, parte do valor anterior */
export function CountUp({ value, format = defaultFormat, duration = 1.6 }: { value: number; format?: (v: number) => string; duration?: number }) {
  const node = useRef<HTMLSpanElement>(null);
  const current = useRef(0);
  const reduce = useReducedMotion();

  useEffect(() => {
    const paint = (v: number) => {
      current.current = v;
      if (node.current) node.current.textContent = format(Math.round(v));
    };
    if (reduce) return paint(value);
    /* desacelera muito no fim, para "assentar" no valor */
    const controls = animate(current.current, value, { duration, ease: [0.16, 1, 0.3, 1], onUpdate: paint, onComplete: () => paint(value) });
    return () => controls.stop();
  }, [value, format, duration, reduce]);

  return (
    <>
      <span ref={node} aria-hidden className="tabular-nums">{format(0)}</span>
      <span className="sr-only">{format(value)}</span>
    </>
  );
}
