"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Lock } from "lucide-react";

export default function EntrarPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [restrictedMsg, setRestrictedMsg] = useState("");

  const handleSelect = (module: "admin" | "kds" | "karta" | "konta") => {
    const clean = code.trim().toLowerCase();
    if (!clean) {
      setRestrictedMsg("Insere o código do restaurante atribuído pela Growy.");
      return;
    }
    // Apenas demonstração pública autorizada; restantes workspaces exigem ativação Growy
    if (clean === "demo") {
      router.push(`/${module}/petite-madame`);
      return;
    }
    setRestrictedMsg(
      "Módulo em preparação / acesso restrito. O teu workspace é ativado pela equipa Growy após o diagnóstico."
    );
  };

  return (
    <main className="min-h-screen bg-[#050912] text-[#f3f1eb] px-5 py-16 flex flex-col justify-center">
      <div className="max-w-md mx-auto w-full">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-[#858b94] hover:text-[#f3f1eb] mb-8"
        >
          <ArrowLeft size={14} /> Voltar
        </Link>

        <h1 className="font-display text-3xl font-semibold tracking-tight mb-2">
          Entrar no Growy OS
        </h1>
        <p className="text-sm text-[#858b94] mb-8">
          Introduz o código do restaurante atribuído pela Growy. Para testar a
          demonstração pública, usa{" "}
          <span className="font-mono-tech text-[#b89a62]">demo</span>.
        </p>

        <div className="p-6 rounded-2xl border border-white/[0.09] bg-[#0a1120] space-y-4">
          <div>
            <label className="block font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#858b94] mb-2">
              Código do restaurante
            </label>
            <input
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                setRestrictedMsg("");
              }}
              placeholder="codigo-do-restaurante"
              className="w-full h-11 rounded-xl bg-[#050912] border border-white/[0.12] px-4 text-sm text-[#f3f1eb] placeholder:text-[#858b94]/50 focus:outline-none focus:border-[#b89a62]"
            />
          </div>

          <div className="space-y-2 pt-2">
            {[
              { key: "admin" as const, label: "Dono / Gerente (Admin)" },
              { key: "kds" as const, label: "Cozinha (KDS)" },
              { key: "karta" as const, label: "Menu Digital (Karta)" },
              { key: "konta" as const, label: "Painel Financeiro (Konta)" },
            ].map((m) => (
              <button
                key={m.key}
                onClick={() => handleSelect(m.key)}
                className="w-full h-11 rounded-xl border border-white/[0.1] bg-[#070d19] hover:border-[#b89a62]/50 px-4 text-xs font-medium text-[#f3f1eb] flex items-center justify-between transition-colors"
              >
                <span>{m.label}</span>
                <ArrowRight size={14} className="text-[#b89a62]" />
              </button>
            ))}
          </div>

          {restrictedMsg && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#b89a62]/30 bg-[#b89a62]/10 p-3.5 text-xs text-[#f3f1eb]">
              <Lock size={14} className="text-[#b89a62] shrink-0 mt-0.5" />
              <span>{restrictedMsg}</span>
            </div>
          )}
        </div>

        <p className="mt-6 text-xs text-[#858b94] text-center">
          Ainda não tens conta?{" "}
          <Link href="/registar" className="text-[#b89a62] underline">
            Criar conta agora
          </Link>
        </p>
      </div>
    </main>
  );
}
