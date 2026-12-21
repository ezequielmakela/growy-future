"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function EntrarPage() {
  const router = useRouter();
  const [slug, setSlug] = useState("petite-madame");

  const go = (module: "admin" | "kds" | "karta" | "konta" | "volta") => {
    const clean = slug.trim().toLowerCase();
    if (!clean) return;
    router.push(`/${module}/${clean}`);
  };

  return (
    <main className="min-h-screen bg-background text-foreground px-4 sm:px-6 py-14 flex flex-col justify-center">
      <div className="max-w-md mx-auto w-full">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground mb-8"
        >
          <ArrowLeft size={14} /> Voltar
        </Link>

        <h1 className="font-display text-3xl font-semibold tracking-tight mb-2">
          Entrar no Growy OS
        </h1>
        <p className="text-sm text-muted-foreground mb-8">
          Introduz o código do teu restaurante para abrir o workspace.
        </p>

        <div className="p-6 rounded-3xl border border-border bg-card space-y-4">
          <div>
            <Label className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground font-semibold mb-1.5 block">
              Código do restaurante (slug)
            </Label>
            <Input
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="petite-madame"
              className="bg-background border-border h-11"
            />
          </div>

          <div className="grid grid-cols-1 gap-2 pt-2">
            <Button
              onClick={() => go("admin")}
              className="h-11 rounded-xl bg-[#101b30] text-[#f3f1eb] dark:bg-[#f3f1eb] dark:text-[#101b30] flex items-center justify-between px-4"
            >
              <span>Dono / Gerente (Admin)</span>
              <ArrowRight size={14} />
            </Button>
            <Button
              onClick={() => go("kds")}
              variant="outline"
              className="h-11 rounded-xl border-border justify-between px-4"
            >
              <span>Cozinha (KDS)</span>
              <ArrowRight size={14} />
            </Button>
            <Button
              onClick={() => go("karta")}
              variant="outline"
              className="h-11 rounded-xl border-border justify-between px-4"
            >
              <span>Menu Digital (Karta)</span>
              <ArrowRight size={14} />
            </Button>
            <Button
              onClick={() => go("konta")}
              variant="outline"
              className="h-11 rounded-xl border-border justify-between px-4"
            >
              <span>Painel Financeiro (Konta)</span>
              <ArrowRight size={14} />
            </Button>
          </div>
        </div>

        <p className="mt-6 text-xs text-muted-foreground text-center">
          Ainda não tens conta?{" "}
          <Link href="/registar" className="text-[#b89a62] underline">
            Criar conta agora
          </Link>
        </p>
      </div>
    </main>
  );
}
