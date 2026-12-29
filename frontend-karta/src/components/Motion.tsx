"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";

const EASE = [0.16, 1, 0.3, 1] as const;

export function BrandMark({
  className = "",
  tone = "ink",
}: {
  className?: string;
  tone?: "ink" | "light";
}) {
  const bg = tone === "light" ? "#F3F1EB" : "#101C30";
  const fg = tone === "light" ? "#101C30" : "#F3F1EB";
  const text = tone === "light" ? "#F3F1EB" : "#101C30";

  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <svg
        width="22"
        height="22"
        viewBox="0 0 28 28"
        fill="none"
        aria-hidden
        className="shrink-0"
      >
        <rect width="28" height="28" rx="6" fill={bg} />
        <path
          d="M7.5 20.5V7.5H19.5M7.5 14H14.5M19.5 7.5L13 14"
          stroke={fg}
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span
        className="text-[15px] font-semibold tracking-[-0.03em]"
        style={{ color: text }}
      >
        Growy<span className="text-[#A27B55]">.</span>
      </span>
    </span>
  );
}

export function Words({
  text,
  className = "",
  delay = 0,
}: {
  text: string;
  className?: string;
  delay?: number;
}) {
  const words = text.split(" ");
  return (
    <span className={`inline ${className}`}>
      {words.map((word, i) => (
        <span
          key={`${word}-${i}`}
          className="inline-block overflow-hidden pb-[0.08em] align-bottom"
        >
          <motion.span
            className="inline-block will-change-transform"
            initial={{ y: "105%", opacity: 0 }}
            whileInView={{ y: "0%", opacity: 1 }}
            viewport={{ once: true, amount: 0.05 }}
            transition={{
              duration: 0.56,
              delay: delay + i * 0.03,
              ease: EASE,
            }}
          >
            {word}
            {i < words.length - 1 ? "\u00A0" : ""}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

export function Reveal({
  children,
  delay = 0,
  from = "bottom",
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  from?: "bottom" | "left" | "right" | "fade";
  className?: string;
}) {
  const initial =
    from === "left"
      ? { opacity: 0, x: -22 }
      : from === "right"
      ? { opacity: 0, x: 22 }
      : from === "fade"
      ? { opacity: 0 }
      : { opacity: 0, y: 18 };

  return (
    <motion.div
      initial={initial}
      whileInView={{ opacity: 1, x: 0, y: 0 }}
      viewport={{ once: true, amount: 0.05 }}
      transition={{ duration: 0.56, delay, ease: EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
