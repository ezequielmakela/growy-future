"use client";

import { useState } from "react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { call, post } from "./api";
import type { ContractAction } from "./types";

const COPY: Record<ContractAction, { title: string; text: (n: string) => string; button: string; done: string }> = {
  pilot: { title: "Começar o piloto?", text: (n) => `${n} fica activo por 14 dias, sem pagamento. Só pode ser feito uma vez.`, button: "Começar 14 dias", done: "Piloto iniciado." },
  suspend: { title: "Suspender o acesso?", text: (n) => `${n} deixa de conseguir entrar e receber pedidos. Podes reactivar depois.`, button: "Suspender", done: "Acesso suspenso." },
  activate: { title: "Activar sem pagamento?", text: (n) => `${n} fica activo por 90 dias. Se o cliente pagou, usa antes "Registar pagamento".`, button: "Activar 90 dias", done: "Contrato activado." },
  reactivate: { title: "Reactivar o acesso?", text: (n) => `${n} volta a ter acesso. Confirma que está regularizado.`, button: "Reactivar", done: "Acesso reactivado." },
};

export function ContractDialog({ slug, name, action, onClose, onDone }: { slug: string; name: string; action: ContractAction; onClose: () => void; onDone: (m: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const copy = COPY[action];
  const theme = typeof document === "undefined" ? "light" : (document.querySelector(".gc-root")?.getAttribute("data-gc") ?? "light");

  const run = async () => {
    setBusy(true);
    setError("");
    try {
      await call(`restaurants/${encodeURIComponent(slug)}/${action}`, post(action === "activate" ? { extends_days: 90 } : undefined));
      onDone(copy.done);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <AlertDialog open onOpenChange={(o) => !o && !busy && onClose()}>
      <AlertDialogContent data-gc={theme} className="gc-control max-w-[400px] rounded-2xl border border-(--line) bg-(--card) text-(--ink)">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-[17px] font-semibold">{copy.title}</AlertDialogTitle>
          <AlertDialogDescription className="text-[13px] text-(--muted)">{copy.text(name)}</AlertDialogDescription>
        </AlertDialogHeader>
        <p role="alert" className="text-[13px] font-medium empty:hidden">{error}</p>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy} className="rounded-full border-(--line) bg-transparent">Cancelar</AlertDialogCancel>
          <AlertDialogAction disabled={busy} onClick={(e) => { e.preventDefault(); void run(); }} className="rounded-full bg-(--strong) text-(--on-strong) hover:opacity-90">
            {busy ? "Um momento..." : copy.button}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
