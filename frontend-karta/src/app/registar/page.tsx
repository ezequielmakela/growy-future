"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { AuthShell } from "@/components/AuthShell";
import { BorderBeam } from "@/components/BorderBeam";

const FIELDS = [
  { key: "name", label: "O teu nome", type: "text", auto: "name" },
  { key: "whatsapp", label: "WhatsApp", type: "tel", auto: "tel" },
  { key: "restaurant", label: "Restaurante", type: "text", auto: "organization" },
  { key: "city", label: "Cidade", type: "text", auto: "address-level2" },
] as const;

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
    const phone = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "244952355696";
    const text = encodeURIComponent(
      `Olá Growy! Quero ativar a conta do meu restaurante no Growy OS.\n\nNome: ${form.name}\nWhatsApp: ${form.whatsapp}\nRestaurante: ${form.restaurant}\nCidade: ${form.city}`
    );
    window.open(`https://wa.me/${phone}?text=${text}`, "_blank");
    setSent(true);
  };

  return (
    <AuthShell
      headline="O teu restaurante"
      accent="com controlo real."
      points={["Envias os dados", "A equipa Growy ativa", "Começas a vender"]}
    >
      {sent ? (
        <div role="status">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#b89a62] text-[#101b30]">
            <Check size={26} strokeWidth={3} />
          </span>
          <h1 className="mt-6 font-display text-4xl font-semibold tracking-[-0.03em]">Quase lá.</h1>
          <p className="mt-3 text-base text-white/50">
            Envia a mensagem no WhatsApp para concluirmos a tua conta.
          </p>
          <Link href="/" className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-[#b89a62]">
            Voltar ao início <ArrowRight size={14} />
          </Link>
        </div>
      ) : (
        <>
          <h1 className="font-display text-4xl font-semibold tracking-[-0.03em]">Criar conta</h1>
          <p className="mt-2 text-base text-white/45">Leva menos de um minuto.</p>

          <form onSubmit={submit} className="mt-8">
            <BorderBeam innerClassName="divide-y divide-white/[0.07] bg-[#0a1120]">
              {FIELDS.map((f) => (
                <label key={f.key} className="block px-5 py-3 transition-colors focus-within:bg-white/[0.04]">
                  <span className="block text-xs text-white/40">{f.label}</span>
                  <input
                    type={f.type}
                    autoComplete={f.auto}
                    required={f.key !== "city"}
                    value={form[f.key]}
                    onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                    placeholder={f.key === "whatsapp" ? "+244" : ""}
                    className="mt-0.5 h-7 w-full bg-transparent text-base text-[#f3f1eb] outline-none placeholder:text-white/20"
                  />
                </label>
              ))}
            </BorderBeam>

            <button
              type="submit"
              className="group mt-4 flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#f3f1eb] text-sm font-semibold text-[#101b30] transition hover:bg-white active:scale-[0.98]"
            >
              Continuar no WhatsApp
              <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-white/40">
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
