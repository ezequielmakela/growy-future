"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { AuthFrame, Heading, SUBMIT, type Slide } from "@/components/growy/AuthFrame";
import { FloatingInput } from "@/components/ui/floating-input";
import { NewtonsCradle } from "@/components/ui/newtons-cradle";
import { API } from "@/lib/api";
import { setCsrf } from "@/lib/session";

const SLIDES: Slide[] = [
  { lead: "Cada pagamento", strong: "no seu lugar.", note: "O que entrou hoje, este mês e este ano.", art: "cash" },
  { lead: "Contratos", strong: "sem surpresas.", note: "Vês quem vai expirar antes de expirar.", art: "calendar" },
  { lead: "Do registo ao", strong: "restaurante aberto.", note: "Activas o acesso quando o pagamento chega.", art: "qr" },
];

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
      const res = await fetch(`${API}/api/auth/login`, { method: "POST", credentials: "include", cache: "no-store", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return setError(typeof data.detail === "string" ? data.detail : "Utilizador ou palavra-passe incorrectos.");
      setCsrf(data.csrf || "");
      if (!data.is_ops && !data.is_staff) return setError("Esta conta não tem acesso ao Growy Control.");
      onReady(data.username || form.username);
    } catch {
      setError("Sem ligação ao servidor.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthFrame slides={SLIDES}>
      <Heading title="Growy Control">Entra com a tua conta da equipa Growy.</Heading>
      {notStaff && <p role="alert" className="mt-5 rounded-2xl border border-[#d6d3ca] px-4 py-3 text-[13px]">A conta {notStaff} não tem acesso ao Control.</p>}
      <form onSubmit={submit} className="mt-8 space-y-5">
        <FloatingInput label="Utilizador" required autoCapitalize="none" autoComplete="username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
        <FloatingInput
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
