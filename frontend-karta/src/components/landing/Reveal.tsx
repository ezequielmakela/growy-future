"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

/*
 * O conteúdo sai visível do servidor. Só se esconde o que ainda está abaixo do ecrã,
 * para entrar quando lá chegas: se algo falhar, o texto continua lá.
 */
export function Reveal({ children, from = "bottom", delay = 0, className = "" }: { children: ReactNode; from?: "bottom" | "left" | "right"; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"" | "lp-wait" | "lp-in">("");

  useEffect(() => {
    const el = ref.current;
    if (!el || el.getBoundingClientRect().top < window.innerHeight) return;
    setState("lp-wait");
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setState("lp-in");
        observer.disconnect();
      }
    }, { rootMargin: "0px 0px -8% 0px" });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} data-from={from} style={{ "--d": `${delay}ms` } as CSSProperties} className={`${state} ${className}`}>
      {children}
    </div>
  );
}

/* cada palavra sobe na sua vez (só CSS) */
export function Words({ text, start = 0, className = "" }: { text: string; start?: number; className?: string }) {
  return (
    <>
      {text.split(" ").map((word, i) => (
        <span key={i} className="lp-word">
          <span style={{ animationDelay: `${(start + i) * 60}ms` }} className={className}>{word}</span>{" "}
        </span>
      ))}
    </>
  );
}
