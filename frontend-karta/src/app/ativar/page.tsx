"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { AuthShell } from "@/components/AuthShell";
import { BorderBeam } from "@/components/BorderBeam";
import { API } from "@/lib/api";
import { setCsrf } from "@/lib/session";

export default function AtivarPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, "");
    if (hash) setCode(hash);
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`${API}/api/auth/redeem`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.trim(), username: username.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.detail || "Código inválido ou expirado.");
        return;
      }
      if (data.csrf) setCsrf(data.csrf);
      router.replace("/entrar");
    } catch {
      setError("Sem ligação ao servidor.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      headline="Ativa o teu"
      accent="espaço Growy."
      points={["Introduz o código", "Escolhe utilizador", "Define a tua palavra-passe"]}
    >
      <h1 className="font-display text-4xl font-semibold tracking-[-0.03em]">Ativar conta</h1>
      <p className="mt-2 text-sm text-[#858b94]">
        A Growy nunca vê a tua palavra-passe. Escolhe uma que só tu saibas.
      </p>

      <form onSubmit={submit} className="mt-6">
        <BorderBeam innerClassName="divide-y divide-white/[0.07] bg-[#0a1120]">
          {([
            { key: "code", label: "Código de ativação", type: "text", auto: "off" },
            { key: "username", label: "Utilizador", type: "text", auto: "username" },
            { key: "password", label: "Palavra-passe (mín. 8)", type: "password", auto: "new-password" },
          ] as const).map((f) => (
            <label key={f.key} className="block px-5 py-3 focus-within:bg-white/[0.04]">
              <span className="block text-xs text-[#858b94]">{f.label}</span>
              <input
                required
                type={f.type}
                autoComplete={f.auto}
                minLength={f.key === "password" ? 8 : undefined}
                value={f.key === "code" ? code : f.key === "username" ? username : password}
                onChange={(e) => {
                  if (f.key === "code") setCode(e.target.value);
                  if (f.key === "username") setUsername(e.target.value);
                  if (f.key === "password") setPassword(e.target.value);
                }}
                className="mt-0.5 h-7 w-full bg-transparent text-base text-[#f3f1eb] outline-none"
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
          {busy ? "A ativar..." : "Definir acesso"} <ArrowRight size={15} />
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-[#858b94]">
        Já tens conta? <Link href="/entrar" className="text-[#b89a62] hover:underline">Entrar</Link>
      </p>
    </AuthShell>
  );
}
