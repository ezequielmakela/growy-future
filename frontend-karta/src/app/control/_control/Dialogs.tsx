"use client";

import { useState, type FormEvent } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { cn } from "@/lib/utils";
import { body, call } from "./api";
import { METHODS, kz } from "./format";
import {
  Field,
  input,
  primary,
  secondary,
} from "./ui";

import type {
  Client,
  ContractAction,
} from "./types";

const PANEL = [
  "rounded-2xl",
  "border border-(--line)",
  "bg-(--card)",
  "text-(--ink)",
  "shadow-[0_24px_80px_-30px_rgba(0,0,0,0.28)]",
].join(" ");

const MAX_PAYMENT_AMOUNT = 100_000_000;

/* -------------------------------------------------------
   PAGAMENTO
------------------------------------------------------- */

export function PaymentDialog({
  theme,
  clients,
  client,
  onClose,
  onDone,
}: {
  theme: string;
  clients: Client[];
  client: Client | null;
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const [form, setForm] = useState({
    slug: client?.slug ?? "",
    amount: "",
    method: "wipay",
    reference: "",
  });

  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const target = clients.find(
    (c) => c.slug === form.slug,
  );

  const update = (
    key: keyof typeof form,
    value: string,
  ) => {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();

    const amount = Number(form.amount);

    if (!target) {
      setError("Selecciona o restaurante deste pagamento.");
      return;
    }

    if (!Number.isSafeInteger(amount) || amount <= 0) {
      setError("Indica um valor inteiro superior a zero.");
      return;
    }

    if (amount > MAX_PAYMENT_AMOUNT) {
      setError("O valor máximo permitido é 100.000.000 Kz.");
      return;
    }

    setBusy(true);
    setError("");

    try {
      await call(
        "payments",
        body({
          restaurant_slug: target.slug,
          amount,
          method: form.method,
          reference: form.reference.trim(),
          extends_days: 90,
        }),
      );

      onDone(`Pagamento registado para ${target.name}.`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <DialogContent
        data-gc={theme}
        data-lenis-prevent
        className={cn(
          PANEL,
          "max-h-[92dvh] max-w-[440px]",
          "overflow-y-auto p-6 sm:p-7",
        )}
      >
        <DialogHeader className="text-left">
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-(--muted)">
            Gestão financeira
          </p>

          <DialogTitle className="text-[20px] font-semibold tracking-[-0.035em]">
            Registar pagamento
          </DialogTitle>

          <DialogDescription className="max-w-sm text-[12px] leading-5 text-(--muted)">
            Só pagamentos já confirmados. O contrato
            estende-se por 90 dias.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={submit}
          className="mt-6 space-y-5"
        >
          <Field label="Restaurante">
            <select
              required
              value={form.slug}
              onChange={(e) => update("slug", e.target.value)}
              className={input}
            >
              <option value="" disabled>
                Seleccionar
              </option>

              {clients.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>

          <Field
            label="Valor recebido (Kz)"
            hint={
              Number(form.amount) > 0
                ? kz(Number(form.amount))
                : "Valor inteiro, até 100.000.000 Kz."
            }
          >
            <input
              required
              type="number"
              min={1}
              max={MAX_PAYMENT_AMOUNT}
              step={1}
              inputMode="numeric"
              placeholder=" "
              value={form.amount}
              onChange={(e) => update("amount", e.target.value)}
              className={input}
            />
          </Field>

          <Field label="Método">
            <select
              value={form.method}
              onChange={(e) => update("method", e.target.value)}
              className={input}
            >
              {Object.entries(METHODS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Referência (opcional)">
            <input
              maxLength={80}
              placeholder=" "
              value={form.reference}
              onChange={(e) => update("reference", e.target.value)}
              className={input}
            />
          </Field>

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-(--line) bg-(--soft) px-3.5 py-3 text-[12px] leading-5"
            >
              {error}
            </p>
          )}

          <div className="border-t border-(--line) pt-5">
            <button
              type="submit"
              disabled={busy}
              className={cn(
                primary,
                "!h-11 !w-full !rounded-xl",
              )}
            >
              {busy ? "A registar..." : "Confirmar pagamento"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* -------------------------------------------------------
   CONTRATOS
------------------------------------------------------- */

const COPY: Record<
  ContractAction,
  {
    title: string;
    text: (name: string) => string;
    button: string;
  }
> = {
  suspend: {
    title: "Suspender acesso?",
    text: (name) =>
      `${name} deixa de ter acesso. Fica registado na actividade.`,
    button: "Suspender",
  },

  activate: {
    title: "Activar contrato?",
    text: (name) =>
      `${name} fica activo por 90 dias, sem registar pagamento.`,
    button: "Activar 90 dias",
  },

  reactivate: {
    title: "Reactivar acesso?",
    text: (name) =>
      `${name} volta a ter acesso. Confirma que está regularizado.`,
    button: "Reactivar",
  },
};

export function ContractDialog({
  theme,
  client,
  action,
  onClose,
  onDone,
}: {
  theme: string;
  client: Client;
  action: ContractAction;
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const copy = COPY[action];

  const run = async () => {
    setBusy(true);
    setError("");

    try {
      await call(
        `restaurants/${encodeURIComponent(client.slug)}/${action}`,
        action === "activate"
          ? body({ extends_days: 90 })
          : { method: "POST" },
      );

      onDone(`${client.name}: feito.`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AlertDialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <AlertDialogContent
        data-gc={theme}
        className={cn(PANEL, "max-w-[400px] p-6")}
      >
        <AlertDialogHeader className="text-left">
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-(--muted)">
            Gestão de contrato
          </p>

          <AlertDialogTitle className="text-[19px] font-semibold tracking-[-0.03em]">
            {copy.title}
          </AlertDialogTitle>

          <AlertDialogDescription className="text-[12px] leading-5 text-(--muted)">
            {copy.text(client.name)}
          </AlertDialogDescription>
        </AlertDialogHeader>

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-(--line) bg-(--soft) px-3.5 py-3 text-[12px] leading-5"
          >
            {error}
          </p>
        )}

        <AlertDialogFooter className="mt-4 gap-2 sm:gap-2">
          <AlertDialogCancel
            disabled={busy}
            className={cn(
              secondary,
              "!h-10 !rounded-xl",
              "border-(--line) bg-transparent",
            )}
          >
            Cancelar
          </AlertDialogCancel>

          <AlertDialogAction
            disabled={busy}
            onClick={(e) => {
              e.preventDefault();
              void run();
            }}
            className={cn(
              primary,
              "!h-10 !rounded-xl",
            )}
          >
            {busy ? "Um momento..." : copy.button}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
