"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { AuthField, AuthFrame, Heading, SUBMIT } from "@/components/growy/AuthFrame";
import { NewtonsCradle } from "@/components/ui/newtons-cradle";
import { whyOffline } from "@/lib/offline";
import { API } from "@/lib/api";
import { setCsrf } from "@/lib/session";
import { CONTROL_ACTS } from "./story";

export function Login({ notStaff, warning, onReady }: { notStaff: string; warning: string; onReady: (username: string) => void }) {
  const [form, setForm] = useState({ username: "", password: "" });
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`${API}/api/control/auth/login`, { method: "POST", credentials: "include", cache: "no-store", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const data = await res.json().catch(() => ({}));
      if (res.status >= 500 || (res.status === 404 && !data.detail)) return setError(await whyOffline());
      if (!res.ok) return setError(typeof data.detail === "string" ? data.detail : "Utilizador ou palavra-passe incorrectos.");
      setCsrf(data.csrf || "", "control");
      if (!data.is_ops && !data.is_staff) return setError("Esta conta não tem acesso ao Growy Control.");
      onReady(data.username || form.username);
    } catch {
      setError(await whyOffline());
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthFrame acts={CONTROL_ACTS}>
      <Heading title="Growy Control">Entra com a tua conta da equipa Growy.</Heading>
      {notStaff && <p role="alert" className="mt-5 rounded-2xl border border-[#d6d3ca] px-4 py-3 text-[13px]">A conta {notStaff} não tem acesso ao Control.</p>}
      <form onSubmit={submit} className="mt-8 space-y-5">
        <AuthField label="Utilizador" required autoCapitalize="none" autoComplete="username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
        <AuthField
          label="Palavra-passe"
          required
          type={visible ? "text" : "password"}
          autoComplete="current-password"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          trailing={
            <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? "Ocultar palavra-passe" : "Mostrar palavra-passe"} className="flex h-10 w-10 items-center justify-center rounded-full text-[#66696f]">
              {visible ? <EyeOff size={17} strokeWidth={1.6} /> : <Eye size={17} strokeWidth={1.6} />}
            </button>
          }
        />
        <p role="alert" className="text-center text-[13px] font-medium empty:hidden">{error || warning}</p>
        <button disabled={busy} className={SUBMIT}>
          {busy ? <NewtonsCradle size={28} color="#f3f1eb" label="A entrar" /> : <>Entrar <ArrowRight size={16} /></>}
        </button>
      </form>
    </AuthFrame>
  );
}
