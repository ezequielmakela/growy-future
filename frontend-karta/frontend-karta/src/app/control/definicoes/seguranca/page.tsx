"use client";

import { useState, type FormEvent } from "react";
import { setCsrf } from "@/lib/session";
import { call, post } from "../../_control/api";
import { useControl } from "../../_control/context";
import { Card, PageHead, field, primary } from "../../_control/kit";

const EMPTY = { current: "", next: "", repeat: "" };
const FIELDS = [["current", "Palavra-passe actual", "current-password"], ["next", "Nova palavra-passe (10 ou mais caracteres)", "new-password"], ["repeat", "Repetir a nova", "new-password"]] as const;

export default function SecurityPage() {
  const { notify } = useControl();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (form.next !== form.repeat) return setError("As palavras-passe novas não são iguais.");
    setBusy(true);
    setError("");
    try {
      const res = await call<{ csrf: string }>("me/password", post({ current_password: form.current, new_password: form.next }));
      setCsrf(res.csrf, "control");
      setForm(EMPTY);
      notify("Palavra-passe alterada.");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-xl">
      <PageHead title="Segurança" note="A tua palavra-passe de acesso." />
      <Card className="p-5">
        <form onSubmit={submit} className="space-y-4">
          {FIELDS.map(([key, label, auto]) => (
            <label key={key} className="block">
              <span className="mb-1.5 block text-[12px] text-(--muted)">{label}</span>
              <input required type="password" minLength={key === "current" ? 1 : 10} autoComplete={auto} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className={field} />
            </label>
          ))}
          <p role="alert" className="text-[13px] font-medium empty:hidden">{error}</p>
          <button disabled={busy} className={primary}>{busy ? "A guardar..." : "Alterar palavra-passe"}</button>
        </form>
      </Card>
    </div>
  );
}
