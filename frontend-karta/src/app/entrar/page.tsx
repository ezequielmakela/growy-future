"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, ChefHat, LayoutDashboard, Lock, QrCode, Wallet } from "lucide-react";
import { AuthShell } from "@/components/AuthShell";
import { BorderBeam } from "@/components/BorderBeam";

const MODULES = [
  { key: "admin", label: "Gerência", hint: "Admin", Icon: LayoutDashboard },
  { key: "kds", label: "Cozinha", hint: "KDS", Icon: ChefHat },
  { key: "karta", label: "Menu digital", hint: "Karta", Icon: QrCode },
  { key: "konta", label: "Financeiro", hint: "Konta", Icon: Wallet },
] as const;

/* restaurante fictício, só para demonstração. Tem de existir no backend. */
const DEMO_SLUG = "demo-growy";

export default function EntrarPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [restrictedMsg, setRestrictedMsg] = useState("");

  const handleSelect = (module: (typeof MODULES)[number]["key"]) => {
    const clean = code.trim().toLowerCase();
    if (!clean) {
      setRestrictedMsg("Escreve primeiro o código do restaurante.");
      return;
    }
    // Apenas demonstração pública autorizada; restantes workspaces exigem ativação Growy
    if (clean === "demo") {
      router.push(`/${module}/${DEMO_SLUG}`);
      return;
    }
    setRestrictedMsg("Acesso restrito. A equipa Growy ativa o teu workspace após o diagnóstico.");
  };

  return (
    <AuthShell
      headline="Bem-vindo"
      accent="de volta."
      points={["Escreve o código", "Escolhe a área", "Trabalha em tempo real"]}
    >
      <h1 className="font-display text-4xl font-semibold tracking-[-0.03em]">Entrar</h1>
      <p className="mt-2 text-base text-white/45">Código do restaurante e área.</p>

      <BorderBeam className="mt-8" innerClassName="bg-[#0a1120]">
        <div className="flex items-center gap-3 px-5">
          <input
            aria-label="Código do restaurante"
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              setRestrictedMsg("");
            }}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="O teu código"
            className="h-16 w-full min-w-0 bg-transparent font-display text-xl text-[#f3f1eb] outline-none placeholder:text-white/25"
          />
          <button
            type="button"
            onClick={() => {
              setCode("demo");
              setRestrictedMsg("");
            }}
            className="shrink-0 rounded-full bg-white/[0.07] px-3 py-1.5 text-xs font-medium text-[#b89a62] transition-colors hover:bg-white/[0.12]"
          >
            Usar demo
          </button>
        </div>
      </BorderBeam>

      <div className="mt-3 grid grid-cols-2 gap-3">
        {MODULES.map(({ key, label, hint, Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => handleSelect(key)}
            className="group flex h-28 flex-col justify-between rounded-3xl bg-white/[0.04] p-4 text-left transition hover:-translate-y-0.5 hover:bg-white/[0.08] focus-visible:outline-2 focus-visible:outline-[#b89a62] active:scale-[0.97]"
          >
            <span className="flex w-full items-center justify-between">
              <Icon size={22} strokeWidth={1.6} className="text-[#b89a62]" />
              <ArrowUpRight size={15} className="text-white/20 transition-colors group-hover:text-white" />
            </span>
            <span>
              <span className="block text-sm font-semibold">{label}</span>
              <span className="block text-xs text-white/35">{hint}</span>
            </span>
          </button>
        ))}
      </div>

      <p role="alert" className="mt-4 flex min-h-10 items-start gap-2 text-sm text-[#d9bd85]">
        {restrictedMsg && (
          <>
            <Lock size={14} className="mt-1 shrink-0" />
            {restrictedMsg}
          </>
        )}
      </p>

      <p className="mt-2 text-center text-sm text-white/40">
        Sem conta?{" "}
        <Link href="/registar" className="font-medium text-[#b89a62] hover:underline">
          Criar agora
        </Link>
      </p>
    </AuthShell>
  );
}
