import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";
import styles from "./FloatingInput.module.css";

/*
 * From Uiverse.io by Maximinodotpy - https://uiverse.io/Maximinodotpy/thin-sheep-13
 * MIT License, Copyright (c) Maximinodotpy (Maxim Maeder)
 */

export type FloatingInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "size"
> & {
  label: string;
  theme?: "light" | "dark";
  error?: string;
  adornment?: ReactNode;
  wrapperClassName?: string;
};

export const FloatingInput = forwardRef<HTMLInputElement, FloatingInputProps>(
  function FloatingInput(
    {
      id,
      label,
      theme = "light",
      error,
      adornment,
      className,
      wrapperClassName,
      required,
      placeholder,
      ...inputProps
    },
    ref,
  ) {
    const generatedId = useId();
    const inputId = id ?? `gc-input-${generatedId}`;

    return (
      <div
        className={[styles.inputGroup, wrapperClassName].filter(Boolean).join(" ")}
        data-theme={theme}
        data-invalid={Boolean(error)}
      >
        <div className={styles.controlWrap}>
          <input
            {...inputProps}
            ref={ref}
            id={inputId}
            required={required}
            placeholder={placeholder ?? " "}
            aria-invalid={error ? true : inputProps["aria-invalid"]}
            aria-describedby={error ? `${inputId}-error` : inputProps["aria-describedby"]}
            className={[styles.control, adornment ? styles.hasAdornment : "", className]
              .filter(Boolean)
              .join(" ")}
          />
          <label className={styles.label} htmlFor={inputId}>
            {label}
            {required ? <span aria-hidden="true"> *</span> : null}
          </label>
          {adornment ? <div className={styles.adornment}>{adornment}</div> : null}
        </div>
        {error ? (
          <p id={`${inputId}-error`} className={styles.error} role="alert">
            {error}
          </p>
        ) : null}
      </div>
    );
  },
);

FloatingInput.displayName = "FloatingInput";

export default FloatingInput;
