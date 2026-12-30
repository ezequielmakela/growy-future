"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, Check, Eye, EyeOff } from "lucide-react";
import { AuthField, AuthFrame, Heading, OUTLINE, SUBMIT, type Slide } from "@/components/growy/AuthFrame";
import { NewtonsCradle } from "@/components/ui/newtons-cradle";
import { whyOffline } from "@/lib/offline";
import { API } from "@/lib/api";

const WHATSAPP = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "244900000000";

const SLIDES: Slide[] = [
  { lead: "Crias a conta", strong: "num minuto.", note: "Restaurante, WhatsApp e palavra-passe.", art: "store" },
  { lead: "A Growy activa", strong: "depois do pagamento.", note: "Confirmamos e o acesso abre.", art: "cash" },
  { lead: "O menu fica", strong: "em cada mesa.", note: "QR nas mesas, pedidos na cozinha.", art: "qr" },
];

export default function RegistarPage() {
  const [form, setForm] = useState({ restaurant: "", whatsapp: "", username: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [visible, setVisible] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const whatsapp = form.whatsapp.replace(/[^\d+]/g, "");
    if (!/^\+?\d{9,15}$/.test(whatsapp)) return setError("Confirma o número de WhatsApp.");
    if (form.password.length < 10) return setError("A palavra-passe precisa de 10 caracteres ou mais.");
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`${API}/api/auth/register`, {
        method: "POST",
        credentials: "include",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, restaurant: form.restaurant.trim(), whatsapp }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status >= 500) return setError(await whyOffline());
      if (res.status === 429) return setError("Muitas tentativas. Tenta mais tarde.");
      if (!res.ok) return setError(typeof data.detail === "string" ? data.detail : "Confirma os dados.");
      setForm((f) => ({ ...f, password: "" })); // a palavra-passe não fica em memória
      setDone(true);
    } catch {
      setError(await whyOffline());
    } finally {
      setBusy(false);
    }
  };

  const wa = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Olá Growy! Criei a conta do ${form.restaurant} (${form.username}) e quero activar.`)}`;

  return (
    <AuthFrame slides={SLIDES}>
      {done ? (
        <div className="text-center">
          <span className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-full bg-[#1b1b1d] text-[#f3f1eb]"><Check size={26} /></span>
          <Heading title="Conta criada">O acesso abre quando a Growy confirmar o pagamento.</Heading>
          <div className="mt-8 space-y-2.5">
            <a href={wa} target="_blank" rel="noreferrer" className={SUBMIT}>Falar com a Growy</a>
            <Link href="/entrar" className={OUTLINE}>Ir para Entrar</Link>
          </div>
        </div>
      ) : (
        <>
          <Heading title="Criar conta">A Growy activa depois do pagamento.</Heading>
          <form onSubmit={submit} className="mt-8 space-y-4">
            <AuthField label="Nome do restaurante" required minLength={2} maxLength={80} autoComplete="organization" autoCapitalize="words" value={form.restaurant} onChange={(e) => setForm({ ...form, restaurant: e.target.value })} />
            <AuthField label="WhatsApp" required type="tel" autoComplete="tel" maxLength={18} value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} />
            <AuthField label="Utilizador" required minLength={3} maxLength={150} autoCapitalize="none" autoComplete="username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value.replace(/\s/g, "") })} />
            <AuthField
              label="Palavra-passe (10 ou mais)"
              required
              minLength={10}
              maxLength={128}
              type={visible ? "text" : "password"}
              autoComplete="new-password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              trailing={
                <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? "Ocultar palavra-passe" : "Mostrar palavra-passe"} className="flex h-10 w-10 items-center justify-center rounded-full text-[#66696f]">
                  {visible ? <EyeOff size={17} strokeWidth={1.6} /> : <Eye size={17} strokeWidth={1.6} />}
                </button>
              }
            />
            <p role="alert" className="text-center text-[13px] font-medium empty:hidden">{error}</p>
            <button disabled={busy} className={SUBMIT}>
              {busy ? <NewtonsCradle size={28} color="#f3f1eb" label="A criar" /> : <> Assumir o controlo agora<ArrowRight size={16} /></>}
            </button>
          </form>
          <p className="mt-5 text-center text-[13px] text-[#66696f]">
            Já tens conta? <Link href="/entrar" className="font-medium text-[#1b1b1d] hover:underline">Entrar</Link>
          </p>
        </>
      )}
    </AuthFrame>
  );
}
