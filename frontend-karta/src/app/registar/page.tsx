"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check } from "lucide-react";
import { AuthShell } from "@/components/AuthShell";
import { BorderBeam } from "@/components/BorderBeam";
import { API } from "@/lib/api";
import { setCsrf } from "@/lib/session";

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

export default function RegistarPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    whatsapp: "",
    restaurant: "",
    slug: "",
    username: "",
    password: "",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const slug = form.slug || slugify(form.restaurant);
    try {
      const res = await fetch(`${API}/api/auth/register`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, slug }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.detail || "Não foi possível criar a conta.");
        return;
      }
      if (data.csrf) setCsrf(data.csrf);
      setDone(true);
    } catch {
      setError("Sem ligação ao servidor.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      headline="O teu restaurante,"
      accent="num só sistema."
      points={["Crias a conta", "Confirmamos o pagamento", "Entras e operas"]}
    >
      {done ? (
        <div>
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#b89a62] text-[#101b30]">
            <Check size={26} strokeWidth={3} />
          </span>
          <h1 className="mt-6 font-display text-4xl font-semibold tracking-[-0.03em]">
            Conta criada.
          </h1>
          <p className="mt-3 text-base text-white/60">
            O teu acesso fica ativo assim que a equipa Growy confirmar o pagamento.
            Envia o comprovativo no WhatsApp para acelerar.
          </p>
          <div className="mt-8 flex flex-col gap-3">
            <Link
              href="/entrar"
              className="flex h-12 items-center justify-center gap-2 rounded-full bg-[#f3f1eb] text-sm font-semibold text-[#101b30]"
            >
              Ir para Entrar <ArrowRight size={15} />
            </Link>
            <Link href="/" className="text-center text-sm text-[#858b94]">
              Voltar ao início
            </Link>
          </div>
        </div>
      ) : (
        <>
          <h1 className="font-display text-4xl font-semibold tracking-[-0.03em]">Criar conta</h1>
          <p className="mt-2 text-sm text-[#858b94]">
            Menos de um minuto, a conta é ativada após confirmação do pagamento.
          </p>

          <form onSubmit={submit} className="mt-6">
            <BorderBeam innerClassName="divide-y divide-white/[0.07] bg-[#0a1120]">
              {([
                { key: "restaurant", label: "Nome do restaurante", type: "text", auto: "organization" },
                { key: "slug", label: "Código do menu (slug)", type: "text", auto: "off" },
                { key: "name", label: "Seu nome", type: "text", auto: "name" },
                { key: "whatsapp", label: "WhatsApp", type: "tel", auto: "tel" },
                { key: "username", label: "Utilizador", type: "text", auto: "username" },
                { key: "password", label: "Palavra-passe (mín. 8)", type: "password", auto: "new-password" },
              ] as const).map((f) => (
                <label key={f.key} className="block px-5 py-2.5 focus-within:bg-white/[0.04]">
                  <span className="block text-[11px] text-[#858b94]">{f.label}</span>
                  <input
                    required={f.key !== "slug"}
                    type={f.type}
                    autoComplete={f.auto}
                    minLength={f.key === "password" ? 8 : undefined}
                    value={form[f.key]}
                    onChange={(e) => {
                      const v = e.target.value;
                      setForm((prev) => ({
                        ...prev,
                        [f.key]: v,
                        ...(f.key === "restaurant" && !prev.slug ? { slug: slugify(v) } : {}),
                      }));
                    }}
                    placeholder={f.key === "whatsapp" ? "+244 ..." : f.key === "slug" ? "petite-madame" : ""}
                    className="mt-0.5 h-7 w-full bg-transparent text-sm text-[#f3f1eb] outline-none placeholder:text-white/20"
                  />
                </label>
              ))}
            </BorderBeam>

            {error && <p className="mt-3 text-sm text-[#d9bd85]">{error}</p>}

            <button
              disabled={busy}
              type="submit"
              className="mt-4 flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#b89a62] text-sm font-semibold text-[#101b30] hover:bg-[#c8aa72] disabled:opacity-60"
            >
              {busy ? "A criar..." : "Criar conta"} <ArrowRight size={15} />
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-[#858b94]">
            Já pagaste e tens código?{" "}
            <Link href="/ativar" className="font-medium text-[#b89a62] hover:underline">
              Ativar conta
            </Link>
            {" · "}
            <Link href="/entrar" className="font-medium text-[#b89a62] hover:underline">
              Entrar
            </Link>
          </p>
        </>
      )}
    </AuthShell>
  );
}
