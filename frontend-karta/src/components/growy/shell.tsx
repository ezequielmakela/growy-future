"use client";

import { useEffect, useLayoutEffect, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { NewtonsCradle } from "@/components/ui/newtons-cradle";
import { primary, secondary } from "@/app/control/_control/ui";
import { signOut, type Gate } from "@/lib/access";
import "@/app/control/_control/theme.css";

export type Theme = "light" | "dark";

export function useTheme(key: string, initial: Theme) {
  const [theme, setTheme] = useState<Theme>(initial);
  useLayoutEffect(() => {
    const saved = localStorage.getItem(key);
    if (saved === "light" || saved === "dark") setTheme(saved);
  }, [key]);
  const toggle = () => {
    const next = theme === "light" ? "dark" : "light";
    localStorage.setItem(key, next);
    setTheme(next);
  };
  return [theme, toggle] as const;
}

export function GateScreen({ gate, theme }: { gate: Gate; theme: Theme }) {
  const [error, setError] = useState("");
  return (
    <main data-gc={theme} className="gc-root flex min-h-dvh flex-col items-center justify-center gap-5 bg-(--bg) px-6 text-center text-(--ink)">
      {gate.status === "denied" ? (
        <>
          <p className="max-w-xs text-[15px] font-medium">{gate.reason}</p>
          <div className="flex gap-2">
            <a href="/entrar" className={secondary}>Voltar</a>
            <button type="button" className={primary} onClick={() => signOut().catch((e: Error) => setError(e.message))}>Trocar de conta</button>
          </div>
          <p role="alert" className="text-[13px] empty:hidden">{error}</p>
        </>
      ) : (
        <NewtonsCradle color="var(--ink)" label="A validar o acesso" />
      )}
    </main>
  );
}

export function Toast({ message, onClose }: { message: string; onClose: () => void }) {
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(onClose, 5000);
    return () => clearTimeout(t);
  }, [message, onClose]);
  if (!message) return null;
  return (
    <div role="status" className="fixed inset-x-4 bottom-24 z-[70] mx-auto flex max-w-sm items-center justify-between gap-3 rounded-full bg-(--strong) py-2 pl-5 pr-2 text-[13px] font-medium text-(--on-strong) md:bottom-5">
      {message}
      <button type="button" onClick={onClose} aria-label="Fechar" className="p-1.5"><X size={15} /></button>
    </div>
  );
}

export function Confirm({ title, children, action, onConfirm, onCancel }: { title: string; children: ReactNode; action: string; onConfirm: () => void; onCancel: () => void }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && onCancel();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onCancel]);
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 p-3 sm:items-center" onClick={onCancel}>
      <div role="alertdialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()} className="w-full max-w-sm rounded-3xl border border-(--line) bg-(--card) p-6 text-(--ink) shadow-(--shadow-up)">
        <h2 className="text-[17px] font-semibold">{title}</h2>
        <p className="mt-2 text-[13px] text-(--muted)">{children}</p>
        <div className="mt-6 grid grid-cols-2 gap-2">
          <button type="button" autoFocus onClick={onCancel} className={secondary}>Cancelar</button>
          <button type="button" onClick={onConfirm} className={primary}>{action}</button>
        </div>
      </div>
    </div>
  );
}
