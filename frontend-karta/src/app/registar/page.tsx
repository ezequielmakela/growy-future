"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { AuthShell } from "@/components/AuthShell";
import { BorderBeam } from "@/components/BorderBeam";
import { API } from "@/lib/api";
import { setCsrf } from "@/lib/session";

const FIELDS = [
  { key: "restaurant", label: "Nome do restaurante", type: "text", auto: "organization", min: 2 },
  { key: "whatsapp", label: "O teu WhatsApp", type: "tel", auto: "tel", min: 9 },
  { key: "username", label: "Utilizador (sem espaços)", type: "text", auto: "username", min: 3 },
  { key: "password", label: "Palavra-passe (10 ou mais)", type: "password", auto: "new-password", min: 10 },
] as const;

export default function RegistarPage() {
  const router = useRouter();
  const [form, setForm] = useState({ restaurant: "", whatsapp: "", username: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const whatsapp = form.whatsapp.replace(/[^\d+]/g, "");
    if (!/^\+?\d{9,15}$/.test(whatsapp)) return setError("Confirma o número de WhatsApp.");
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`${API}/api/auth/register`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, whatsapp }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 429) throw new Error("Muitas tentativas. Tenta mais tarde.");
      if (!res.ok) throw new Error(typeof data.detail === "string" ? data.detail : "Confirma os dados.");
      setCsrf(data.csrf);
      router.push("/entrar");
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <AuthShell headline="O teu restaurante," accent="num só sistema." points={["Crias a conta", "A Growy activa", "Começas a vender"]}>
      <h1 className="font-display text-4xl font-semibold tracking-[-0.03em]">Criar conta</h1>
      <p className="mt-2 text-base text-white/45">Menos de um minuto.</p>

      <form onSubmit={submit} className="mt-8">
        <BorderBeam innerClassName="divide-y divide-white/[0.07] bg-[#0a1120]">
          {FIELDS.map((f) => (
            <label key={f.key} className="block px-5 py-3 focus-within:bg-white/[0.04]">
              <span className="block text-xs text-white/40">{f.label}</span>
              <input
                required
                minLength={f.min}
                type={f.type}
                autoComplete={f.auto}
                autoCapitalize={f.key === "restaurant" ? "words" : "none"}
                value={form[f.key]}
                onChange={(e) => setForm({ ...form, [f.key]: f.key === "username" ? e.target.value.replace(/\s/g, "") : e.target.value })}
                className="mt-0.5 h-7 w-full bg-transparent text-base text-[#f3f1eb] outline-none"
              />
            </label>
          ))}
        </BorderBeam>
        <button disabled={busy} className="mt-4 flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#f3f1eb] text-sm font-semibold !text-[#101b30] active:scale-[0.98] disabled:opacity-60">
          Criar conta <ArrowRight size={15} />
        </button>
      </form>

      <p role="alert" className="mt-3 min-h-6 text-sm text-[#d9bd85]">{error}</p>
      <p className="mt-2 text-center text-sm text-white/40">
        Já tens conta? <Link href="/entrar" className="font-medium text-[#b89a62] hover:underline">Entrar</Link>
      </p>
    </AuthShell>
  );
}
