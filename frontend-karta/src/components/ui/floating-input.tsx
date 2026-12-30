/*
 * From Uiverse.io by Maximinodotpy - https://uiverse.io/Maximinodotpy/thin-sheep-13
 * MIT License, Copyright (c) Maximinodotpy (Maxim Maeder)
 */
import { useId, type InputHTMLAttributes, type ReactNode, type Ref, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import styles from "./floating-input.module.css";

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  compact?: boolean;
  trailing?: ReactNode;
  ref?: Ref<HTMLInputElement>;
};

export function FloatingInput({ label, compact, trailing, className, id, ref, style, ...props }: InputProps) {
  const auto = useId();
  const inputId = id ?? auto;
  return (
    <div className={cn(styles.inputGroup, compact && styles.compact, className)}>
      {/* o placeholder vazio é o que permite ao CSS saber se o campo tem texto */}
      <input ref={ref} id={inputId} autoComplete="off" {...props} placeholder=" " style={{ paddingRight: trailing ? "3.2em" : undefined, ...style }} />
      <label htmlFor={inputId}>{label}</label>
      {trailing && <span className={styles.trailing}>{trailing}</span>}
    </div>
  );
}

export function FloatingSelect({ label, className, id, children, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { label: string }) {
  const auto = useId();
  const selectId = id ?? auto;
  return (
    <div className={cn(styles.inputGroup, className)}>
      <select id={selectId} {...props}>{children}</select>
      <label htmlFor={selectId}>{label}</label>
      <span className={cn(styles.trailing, "pointer-events-none !right-4")}>
        <ChevronDown size={16} strokeWidth={1.6} />
      </span>
    </div>
  );
}

export function FloatingTextarea({ label, className, id, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string }) {
  const auto = useId();
  const areaId = id ?? auto;
  return (
    <div className={cn(styles.inputGroup, className)}>
      <textarea id={areaId} {...props} placeholder=" " />
      <label htmlFor={areaId}>{label}</label>
    </div>
  );
}
