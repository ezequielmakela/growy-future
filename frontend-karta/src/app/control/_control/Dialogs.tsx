"use client";

import { useState, type FormEvent } from "react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FloatingInput, FloatingSelect } from "@/components/ui/floating-input";
import { cn } from "@/lib/utils";
import { body, call } from "./api";
import { METHODS, kz } from "./format";
import { primary } from "./ui";
import type { Client, ContractAction } from "./types";

const PANEL = "rounded-2xl border border-(--line) bg-(--card) text-(--ink) [--fi-surface:var(--card)]";

export function PaymentDialog({ theme, clients, client, onClose, onDone }: { theme: string; clients: Client[]; client: Client | null; onClose: () => void; onDone: (m: string) => void }) {
  const [form, setForm] = useState({ slug: client?.slug ?? "", amount: "", method: "wipay", reference: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const target = clients.find((c) => c.slug === form.slug);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const amount = Number(form.amount);
    if (!target) return setError("Selecciona o restaurante deste pagamento.");
    if (!Number.isSafeInteger(amount) || amount <= 0) return setError("Indica um valor inteiro superior a zero.");
    setBusy(true);
    setError("");
    try {
      await call("payments", body({ restaurant_slug: target.slug, amount, method: form.method, reference: form.reference.trim(), extends_days: 90 }));
      onDone(`Pagamento registado para ${target.name}.`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent data-gc={theme} data-lenis-prevent className={cn(PANEL, "max-h-[92dvh] max-w-[440px] overflow-y-auto")}>
        <DialogHeader className="text-left">
          <DialogTitle className="text-[18px] font-semibold">Registar pagamento</DialogTitle>
          <DialogDescription className="text-[13px] text-(--muted)">Só pagamentos já confirmados. O contrato estende 90 dias.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-5 pt-2">
          <FloatingSelect label="Restaurante" required value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })}>
            <option value="" disabled>Seleccionar</option>
            {clients.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </FloatingSelect>
          <div>
            <FloatingInput label="Valor recebido (Kz)" required type="number" min={1} step={1} inputMode="numeric" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            {Number(form.amount) > 0 && <p className="mt-1.5 px-4 text-[12px] tabular-nums text-(--muted)">{kz(Number(form.amount))}</p>}
          </div>
          <FloatingSelect label="Método" value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}>
            {Object.entries(METHODS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </FloatingSelect>
          <FloatingInput label="Referência (opcional)" maxLength={80} value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} />
          <p role="alert" className="text-[13px] font-medium empty:hidden">{error}</p>
          <button disabled={busy} className={cn(primary, "w-full !h-11")}>{busy ? "A registar..." : "Confirmar pagamento"}</button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const COPY: Record<ContractAction, { title: string; text: (n: string) => string; button: string }> = {
  suspend: { title: "Suspender acesso?", text: (n) => `${n} deixa de ter acesso. Fica registado na actividade.`, button: "Suspender" },
  activate: { title: "Activar contrato?", text: (n) => `${n} fica activo por 90 dias, sem registar pagamento.`, button: "Activar 90 dias" },
  reactivate: { title: "Reactivar acesso?", text: (n) => `${n} volta a ter acesso. Confirma que está regularizado.`, button: "Reactivar" },
};

export function ContractDialog({ theme, client, action, onClose, onDone }: { theme: string; client: Client; action: ContractAction; onClose: () => void; onDone: (m: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const copy = COPY[action];

  const run = async () => {
    setBusy(true);
    setError("");
    try {
      await call(`restaurants/${encodeURIComponent(client.slug)}/${action}`, action === "activate" ? body({ extends_days: 90 }) : { method: "POST" });
      onDone(`${client.name}: feito.`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AlertDialog open onOpenChange={(o) => !o && !busy && onClose()}>
      <AlertDialogContent data-gc={theme} className={cn(PANEL, "max-w-[400px]")}>
        <AlertDialogHeader>
          <AlertDialogTitle className="text-[17px]">{copy.title}</AlertDialogTitle>
          <AlertDialogDescription className="text-[13px] text-(--muted)">{copy.text(client.name)}</AlertDialogDescription>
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
