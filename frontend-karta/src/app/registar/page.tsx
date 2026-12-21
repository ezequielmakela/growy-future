"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, CheckCircle2 } from "lucide-react";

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
      `Olá Growy! Quero ativar a conta do meu restaurante no Growy OS.\n\nNome: ${form.name}\nWhatsApp: ${form.whatsapp}\nRestaurante: ${form.restaurant}\nCidade: ${form.city}`
    );
    window.open(`https://wa.me/${phone}?text=${text}`, "_blank");
    setSent(true);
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
          Criar conta
        </h1>
        <p className="text-sm text-[#858b94] mb-8">
          Envia os dados do teu restaurante. A equipa Growy ativa o teu
          workspace com o menu e os módulos prontos.
        </p>

        {sent ? (
          <div className="p-8 rounded-2xl border border-white/[0.09] bg-[#0a1120] text-center space-y-4">
            <CheckCircle2 className="w-10 h-10 text-[#b89a62] mx-auto" />
            <h2 className="font-display text-xl font-semibold">
              Pedido enviado
            </h2>
            <p className="text-sm text-[#858b94]">
              Vamos contactar-te no WhatsApp para concluir a criação da conta.
            </p>
            <Link
              href="/"
              className="inline-flex mt-2 px-5 py-2.5 rounded-full border border-white/[0.12] text-xs font-medium"
            >
              Voltar ao início
            </Link>
          </div>
        ) : (
          <form
            onSubmit={submit}
            className="p-6 rounded-2xl border border-white/[0.09] bg-[#0a1120] space-y-4"
          >
            {[
              { key: "name" as const, label: "Seu nome", placeholder: "Nome completo" },
              { key: "whatsapp" as const, label: "WhatsApp", placeholder: "+244 ..." },
              { key: "restaurant" as const, label: "Nome do restaurante", placeholder: "Nome do negócio" },
              { key: "city" as const, label: "Cidade", placeholder: "Luanda" },
            ].map((field) => (
              <div key={field.key}>
                <label className="block font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#858b94] mb-1.5">
                  {field.label}
                </label>
                <input
                  required={field.key !== "city"}
                  value={form[field.key]}
                  onChange={(e) =>
                    setForm({ ...form, [field.key]: e.target.value })
                  }
                  placeholder={field.placeholder}
                  className="w-full h-11 rounded-xl bg-[#050912] border border-white/[0.12] px-4 text-sm text-[#f3f1eb] placeholder:text-[#858b94]/45 focus:outline-none focus:border-[#b89a62]"
                />
              </div>
            ))}

            <button
              type="submit"
              className="btn-shine w-full h-12 rounded-full bg-[#b89a62] text-[#101b30] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#c8aa72] transition-colors mt-2"
            >
              Criar conta Growy OS <ArrowUpRight size={15} />
            </button>

            <p className="text-xs text-center text-[#858b94]">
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
