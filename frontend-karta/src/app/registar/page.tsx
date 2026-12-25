"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { AuthShell } from "@/components/AuthShell";
import { API } from "@/lib/api";

const FIELDS = [
  { key: "restaurant", label: "Nome do restaurante", type: "text", auto: "organization", min: 2 },
  { key: "whatsapp", label: "WhatsApp", type: "tel", auto: "tel", min: 9 },
  { key: "username", label: "Utilizador (sem espaços)", type: "text", auto: "username", min: 3 },
  { key: "password", label: "Palavra-passe (10 ou mais)", type: "password", auto: "new-password", min: 10 },
] as const;

export default function RegistarPage() {
  const [form, setForm] = useState({ restaurant: "", whatsapp: "", username: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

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
      setDone(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      headline="O teu restaurante,"
      accent="num só sistema."
      points={["Crias a conta", "A Growy ativa", "Começas a vender"]}
    >
      {done ? (
        <div>
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#b89a62] text-[#080d16]">
            <Check size={26} strokeWidth={3} />
          </span>
          <h1 className="mt-6 text-4xl font-semibold tracking-[-0.03em]">Conta criada.</h1>
          <p className="mt-3 text-base text-white/60">
            O acesso fica ativo assim que a equipa Growy confirmar o pagamento.
            Fala connosco no WhatsApp para acelerar.
          </p>
          <div className="mt-8 space-y-3">
            <a
              href={`https://wa.me/${process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "244900000000"}?text=${encodeURIComponent(
                `Olá Growy! Criei a conta do ${form.restaurant} (${form.username}) e quero ativar o Growy OS.`
              )}`}
              target="_blank"
              rel="noreferrer"
              className="flex h-12 items-center justify-center gap-2 rounded-full bg-[#f3f1eb] text-sm font-semibold !text-[#080d16]"
            >
              Falar com a Growy no WhatsApp
            </a>
            <Link
              href="/entrar"
              className="flex h-12 items-center justify-center gap-2 rounded-full border border-white/[0.12] text-sm font-semibold text-[#f3f1eb]"
            >
              Ir para Entrar
            </Link>
          </div>
        </div>
      ) : (
        <>
          <h1 className="text-4xl font-semibold tracking-[-0.03em]">Criar conta</h1>
          <p className="mt-2 text-base text-white/45">Menos de um minuto.</p>

          <form onSubmit={submit} className="mt-8">
            <div className="space-y-3">
              {FIELDS.map((f) => (
                <label key={f.key} className="block">
                  <span className="block text-[11px] uppercase tracking-[0.14em] text-white/40">
                    {f.label}
                  </span>
                  <input
                    required
                    minLength={f.min}
                    type={f.type}
                    autoComplete={f.auto}
                    autoCapitalize={f.key === "restaurant" ? "words" : "none"}
                    value={form[f.key]}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        [f.key]:
                          f.key === "username" ? e.target.value.replace(/\s/g, "") : e.target.value,
                      })
                    }
                    className="mt-1 h-11 w-full rounded-xl bg-white/[0.06] px-4 text-base text-[#f3f1eb] outline-none focus:ring-2 focus:ring-[#b89a62]"
                  />
                </label>
              ))}
            </div>
            <button
              disabled={busy}
              className="mt-4 flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#f3f1eb] text-sm font-semibold !text-[#080d16] active:scale-[0.98] disabled:opacity-60"
            >
              {busy ? "A criar..." : "Criar conta"} <ArrowRight size={15} />
            </button>
          </form>

          <p role="alert" className="mt-3 min-h-6 text-sm text-[#b89a62]">
            {error}
          </p>

          <p className="mt-2 text-center text-sm text-white/40">
            Já tens conta?{" "}
            <Link href="/entrar" className="font-medium text-[#b89a62] hover:underline">
              Entrar
            </Link>
          </p>
        </>
      )}
    </AuthShell>
  );
}
