import type { CSSProperties } from "react";
import styles from "./NewtonsCradle.module.css";

/*
 * From Uiverse.io by dovatgabriel - https://uiverse.io/dovatgabriel/jolly-kangaroo-36
 * MIT License, Copyright (c) dovatgabriel (Gabriel)
 */

type NewtonsCradleProps = {
  size?: number;
  speed?: number;
  color?: string;
  className?: string;
  label?: string;
};

export function NewtonsCradle({
  size = 50,
  speed = 1.2,
  color = "#474554",
  className,
  label = "A preparar o painel",
}: NewtonsCradleProps) {
  const style = {
    "--gc-cradle-size": `${size}px`,
    "--gc-cradle-speed": `${speed}s`,
    "--gc-cradle-color": color,
  } as CSSProperties;

  return (
    <div
      className={[styles.cradle, className].filter(Boolean).join(" ")}
      style={style}
      role="status"
      aria-label={label}
    >
      <span className={styles.dot} aria-hidden="true" />
      <span className={styles.dot} aria-hidden="true" />
      <span className={styles.dot} aria-hidden="true" />
      <span className={styles.dot} aria-hidden="true" />
    </div>
  );
}

export default NewtonsCradle;
