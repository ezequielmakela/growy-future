/*
 * From Uiverse.io by dovatgabriel - https://uiverse.io/dovatgabriel/jolly-kangaroo-36
 * MIT License, Copyright (c) dovatgabriel (Gabriel)
 */
import type { CSSProperties } from "react";
import styles from "./newtons-cradle.module.css";

export function NewtonsCradle({ size = 50, color = "#474554", label = "A carregar" }: { size?: number; color?: string; label?: string }) {
  return (
    <div role="status" aria-label={label} className={styles.cradle} style={{ "--uib-size": `${size}px`, "--uib-color": color } as CSSProperties}>
      <div className={styles.dot} />
      <div className={styles.dot} />
      <div className={styles.dot} />
      <div className={styles.dot} />
    </div>
  );
}
