"use client";

import { motion, useReducedMotion } from "framer-motion";

/* Luz que percorre a borda em loop */
export function BorderBeam({
  children,
  className = "",
  innerClassName = "",
  track = "rgba(255,255,255,0.08)",
}: {
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
  track?: string;
}) {
  const reduce = useReducedMotion();

  return (
    <div
      className={`relative overflow-hidden rounded-[28px] p-[1.5px] ${className}`}
      style={{ background: track }}
    >
      <motion.div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[250%]"
        style={{
          x: "-50%",
          y: "-50%",
          background:
            "conic-gradient(from 0deg, transparent 0 78%, rgba(184,154,98,0.35) 88%, #d9bd85 97%, transparent 100%)",
        }}
        animate={reduce ? undefined : { rotate: 360 }}
        transition={{ duration: 6, ease: "linear", repeat: Infinity }}
      />
      <div className={`relative overflow-hidden rounded-[26.5px] ${innerClassName}`}>
        {children}
      </div>
    </div>
  );
}
