"use client";

import { Suspense, useState, type FormEvent, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";
import { call, post } from "../../_control/api";
import { useControl, useData } from "../../_control/context";
import { METHODS, date, kz, parse } from "../../_control/format";
import { Card, ErrorBar, Loading, PageHead, field, primary } from "../../_control/kit";
import type { Client } from "../../_control/types";

const DAYS = 90;

/* o mesmo cálculo do servidor, só para mostrar antes de confirmar */
function nextEnd(client: Client) {
  const now = Date.now();
  const end = client.contract_ends_at ? parse(client.contract_ends_at).getTime() : 0;
  return new Date(Math.max(end, now) + DAYS * 864e5).toISOString();
}

function Label({ text, children }: { text: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[12px] text-(--muted)">{text}</span>
      {children}
    </label>
  );
}

function Form() {
  const router = useRouter();
  const preset = useSearchParams().get("cliente") ?? "";
  const { data: clients, error: loadError, reload } = useData<Client[]>("clients");
  const { notify, refresh, cache } = useControl();
  const [form, setForm] = useState({ slug: preset, amount: "", method: "wipay", reference: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (!clients) return loadError ? <ErrorBar message={loadError} onRetry={reload} /> : <Loading />;

  const target = clients.find((c) => c.slug === form.slug);
  const amount = Number(form.amount);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!target) return setError("Escolhe o restaurante.");
    if (!Number.isSafeInteger(amount) || amount <= 0) return setError("Escreve o valor em kwanzas, sem vírgulas.");
    setBusy(true);
    setError("");
    try {
      await call("payments", post({ restaurant_slug: target.slug, amount, method: form.method, reference: form.reference.trim(), extends_days: DAYS }));
      /* os números mudaram: nada de valores antigos em memória */
      cache.clear();
      notify(`Pagamento de ${target.name} registado.`);
      refresh();
      router.push(`/control/clientes/${target.slug}`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  const summary = [
    ["Restaurante", target?.name ?? "—"],
    ["Valor", amount > 0 ? kz(amount) : "—"],
    ["Método", METHODS[form.method]],
    ["Contrato actual", target?.contract_ends_at ? date(target.contract_ends_at) : "Sem contrato"],
    ["Passa a valer até", target ? date(nextEnd(target)) : "—"],
  ];

  return (
    <form onSubmit={submit} className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
      <Card className="space-y-5 p-5">
        <Label text="Restaurante">
          <select required value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className={cn(field, "bg-(--card)")}>
            <option value="" disabled>Escolher</option>
            {clients.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select>
        </Label>
        <Label text="Valor recebido (Kz)">
          <input required inputMode="numeric" autoComplete="off" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value.replace(/\D/g, "").slice(0, 9) })} placeholder="0" className={cn(field, "!h-14 !text-[22px] font-semibold tabular-nums")} />
        </Label>
        <fieldset>
          <legend className="mb-1.5 text-[12px] text-(--muted)">Método</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {Object.entries(METHODS).map(([v, l]) => (
              <label key={v} className={cn("flex h-11 cursor-pointer items-center justify-center rounded-xl border text-[13px] font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-(--muted)", form.method === v ? "border-(--strong) bg-(--soft)" : "border-(--line) text-(--muted) hover:text-(--ink)")}>
                <input type="radio" name="method" value={v} checked={form.method === v} onChange={() => setForm({ ...form, method: v })} className="sr-only" />
                {l}
              </label>
            ))}
          </div>
        </fieldset>
        <Label text="Referência (opcional)">
          <input maxLength={80} autoComplete="off" value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} className={field} />
        </Label>
      </Card>

      <Card className="h-fit p-5">
        <dl className="divide-y divide-(--line) text-[13px]">
          {summary.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3 py-2.5">
              <dt className="text-(--muted)">{k}</dt>
              <dd className="min-w-0 truncate text-right font-medium">{v}</dd>
            </div>
          ))}
        </dl>
        {target?.contract_status === "suspended" && <p className="mt-3 text-[12px] text-(--muted)">Este pagamento também reactiva o acesso, que está suspenso.</p>}
        <p role="alert" className="mt-3 text-[13px] font-medium empty:hidden">{error}</p>
        <button disabled={busy} className={cn(primary, "mt-4 !h-11 w-full")}>{busy ? "A registar..." : "Confirmar pagamento"}</button>
        <p className="mt-3 text-center text-[12px] text-(--muted)">Confirma só o que já entrou na conta.</p>
      </Card>
    </form>
  );
}

export default function NewPaymentPage() {
  return (
    <>
      <PageHead title="Registar pagamento" note="Cada pagamento dá 90 dias de acesso." />
      <Suspense fallback={<Loading />}>
        <Form />
      </Suspense>
    </>
  );
}
