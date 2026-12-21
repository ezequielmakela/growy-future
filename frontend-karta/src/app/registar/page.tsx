"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function RegistarPage() {
  const [sent, setSent] = useState(false);
  const [form, setForm] = useState({
    name: "",
    whatsapp: "",
    restaurant: "",
    city: "Luanda",
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const phone = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "244900000000";
    const text = encodeURIComponent(
      `Olá Growy! Quero criar a conta do meu restaurante no Growy OS.\n\nNome: ${form.name}\nWhatsApp: ${form.whatsapp}\nRestaurante: ${form.restaurant}\nCidade: ${form.city}`
    );
    window.open(`https://wa.me/${phone}?text=${text}`, "_blank");
    setSent(true);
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
          Criar conta
        </h1>
        <p className="text-sm text-muted-foreground mb-8">
          Envia os dados do teu restaurante. A equipa Growy ativa o teu
          workspace com o menu e os módulos prontos.
        </p>

        {sent ? (
          <div className="p-8 rounded-3xl border border-border bg-card text-center space-y-4">
            <CheckCircle2 className="w-10 h-10 text-[#5a9e77] mx-auto" />
            <h2 className="font-display text-xl font-semibold">
              Pedido enviado
            </h2>
            <p className="text-sm text-muted-foreground">
              Vamos contactar-te no WhatsApp para concluir a criação da conta.
            </p>
            <Link href="/">
              <Button variant="outline" className="rounded-full mt-2">
                Voltar ao início
              </Button>
            </Link>
          </div>
        ) : (
          <form
            onSubmit={submit}
            className="p-6 rounded-3xl border border-border bg-card space-y-4"
          >
            <div>
              <Label className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground font-semibold mb-1.5 block">
                Seu nome
              </Label>
              <Input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="bg-background border-border h-11"
              />
            </div>

            <div>
              <Label className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground font-semibold mb-1.5 block">
                WhatsApp
              </Label>
              <Input
                required
                value={form.whatsapp}
                onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                placeholder="+244 ..."
                className="bg-background border-border h-11"
              />
            </div>

            <div>
              <Label className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground font-semibold mb-1.5 block">
                Nome do restaurante
              </Label>
              <Input
                required
                value={form.restaurant}
                onChange={(e) =>
                  setForm({ ...form, restaurant: e.target.value })
                }
                className="bg-background border-border h-11"
              />
            </div>

            <div>
              <Label className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground font-semibold mb-1.5 block">
                Cidade
              </Label>
              <Input
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="bg-background border-border h-11"
              />
            </div>

            <Button
              type="submit"
              className="w-full h-12 rounded-full bg-[#101b30] text-[#f3f1eb] dark:bg-[#f3f1eb] dark:text-[#101b30] font-semibold flex items-center justify-center gap-2"
            >
              Criar conta Growy OS
              <ArrowUpRight size={15} />
            </Button>

            <p className="text-xs text-center text-muted-foreground">
              Já tens conta?{" "}
              <Link href="/entrar" className="text-[#b89a62] underline">
                Entrar
              </Link>
            </p>
          </form>
        )}
      </div>
    </main>
  );
}
