"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function ContactoPage() {
  const [sent, setSent] = useState(false);
  const [form, setForm] = useState({
    name: "",
    whatsapp: "",
    restaurant: "",
    revenue: "",
    segment: "",
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const phone = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "244900000000";
    const text = encodeURIComponent(
      `Olá Growy! Quero falar com um especialista.\n\nNome: ${form.name}\nWhatsApp: ${form.whatsapp}\nRestaurante: ${form.restaurant}\nFaturamento: ${form.revenue}\nSegmento: ${form.segment}`
    );
    window.open(`https://wa.me/${phone}?text=${text}`, "_blank");
    setSent(true);
  };

  return (
    <main className="min-h-screen bg-background text-foreground px-4 sm:px-6 py-12">
      <div className="max-w-4xl mx-auto">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground hover:text-foreground mb-10"
        >
          <ArrowLeft size={14} /> Voltar
        </Link>

        <div className="grid md:grid-cols-2 gap-10 items-start">
          <div>
            <h1 className="font-display text-4xl font-semibold tracking-tight leading-tight">
              Fale com um
              <br />
              <span className="italic font-normal text-[#b89a62]">
                especialista.
              </span>
            </h1>
            <p className="mt-4 text-sm text-muted-foreground leading-relaxed">
              Mostra-nos a tua operação. Em 30 minutos dizemos onde está o
              vazamento de margem e como o Growy OS resolve.
            </p>
          </div>

          <div>
            {sent ? (
              <div className="p-8 rounded-3xl border border-border bg-card text-center space-y-4">
                <CheckCircle2 className="w-10 h-10 text-[#5a9e77] mx-auto" />
                <h2 className="font-display text-xl font-semibold">
                  Pedido aberto no WhatsApp
                </h2>
                <Button variant="outline" onClick={() => setSent(false)}>
                  Enviar outro
                </Button>
              </div>
            ) : (
              <form
                onSubmit={submit}
                className="p-6 rounded-3xl border border-border bg-card space-y-4"
              >
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground font-semibold mb-1.5 block">
                      Nome
                    </Label>
                    <Input
                      required
                      value={form.name}
                      onChange={(e) =>
                        setForm({ ...form, name: e.target.value })
                      }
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
                      onChange={(e) =>
                        setForm({ ...form, whatsapp: e.target.value })
                      }
                      className="bg-background border-border h-11"
                    />
                  </div>
                </div>

                <div>
                  <Label className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground font-semibold mb-1.5 block">
                    Restaurante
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

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground font-semibold mb-1.5 block">
                      Faturamento
                    </Label>
                    <Select
                      value={form.revenue}
                      onValueChange={(v) => setForm({ ...form, revenue: v })}
                    >
                      <SelectTrigger className="bg-background border-border h-11">
                        <SelectValue placeholder="Selecione..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="< 500k Kz">Menos de 500k Kz</SelectItem>
                        <SelectItem value="500k - 1.5M Kz">
                          500k – 1.5M Kz
                        </SelectItem>
                        <SelectItem value="> 1.5M Kz">
                          Mais de 1.5M Kz
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground font-semibold mb-1.5 block">
                      Segmento
                    </Label>
                    <Select
                      value={form.segment}
                      onValueChange={(v) => setForm({ ...form, segment: v })}
                    >
                      <SelectTrigger className="bg-background border-border h-11">
                        <SelectValue placeholder="Selecione..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Restaurante">Restaurante</SelectItem>
                        <SelectItem value="Pizzaria">Pizzaria</SelectItem>
                        <SelectItem value="Hamburgueria">
                          Hamburgueria
                        </SelectItem>
                        <SelectItem value="Cafetaria/Gelataria">
                          Cafetaria / Gelataria
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full h-12 rounded-full bg-[#101b30] text-[#f3f1eb] dark:bg-[#f3f1eb] dark:text-[#101b30] font-semibold flex items-center justify-center gap-2"
                >
                  Receber contacto
                  <span className="w-6 h-6 rounded-full bg-accent text-[#101b30] flex items-center justify-center">
                    <ArrowUpRight size={14} />
                  </span>
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
