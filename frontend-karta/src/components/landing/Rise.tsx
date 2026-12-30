"use client";

import { motion, useReducedMotion } from "framer-motion";

/* título em que as palavras sobem uma a uma quando chega ao ecrã, uma só vez */
export function Rise({ text, className = "lp-title", as = "h2" }: { text: string; className?: string; as?: "h2" | "p" }) {
  const still = useReducedMotion();
  const Tag = as === "h2" ? motion.h2 : motion.p;
  return (
    <Tag className={className} initial={still ? false : "off"} whileInView="on" viewport={{ once: true, margin: "0px 0px -10% 0px" }} transition={{ staggerChildren: 0.06 }}>
      {text.split(" ").map((word, i) => (
        <span key={i} className="inline-block overflow-hidden pb-[0.1em] align-top -mb-[0.1em] whitespace-pre">
          <motion.span className="inline-block" variants={{ off: { y: "110%" }, on: { y: 0 } }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}>{word}</motion.span>{" "}
        </span>
      ))}
    </Tag>
  );
}
