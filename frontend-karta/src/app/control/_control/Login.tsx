"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Eye, EyeOff } from "lucide-react";
import { HeroBackground } from "@/components/HeroBackground";
import { API } from "@/lib/api";
import { setCsrf } from "@/lib/session";

/* 3 cenas em ciclo. Para usar fotografias: põe os ficheiros em public/login/ e preenche "image". */
const SLIDES: { title: string; label: string; big: string; rows: [string, string][]; image?: string }[] = [
  { title: "Cada pagamento no seu lugar.", label: "Recebido este mês", big: "315 000 Kz", rows: [["Petite Madame", "45 000 Kz"], ["Kimbo Grill", "45 000 Kz"]] },
  { title: "Contratos sem surpresas.", label: "A expirar", big: "2 clientes", rows: [["Muxima Café", "em 4 dias"], ["Sabor da Ilha", "em 6 dias"]] },
  { title: "Do registo ao acesso.", label: "Por activar", big: "1 pedido", rows: [["Conta criada", "Feito"], ["Pagamento", "A confirmar"]] },
];

function Carousel() {
  const [index, setIndex] = useState(0);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (reduce) return;
    const t = setTimeout(() => setIndex((i) => (i + 1) % SLIDES.length), 5000);
    return () => clearTimeout(t);
  }, [index, reduce]);

  const slide = SLIDES[index];
  return (
    <aside className="relative hidden min-h-[600px] overflow-hidden rounded-[20px] bg-[#141518] text-[#f3f1eb] lg:block">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.div key={index} initial={{ opacity: 0, x: 32 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -32 }} transition={{ duration: 0.7, ease: [0.22, 0.8, 0.24, 1] }} className="absolute inset-0 flex flex-col justify-between p-10">
          {slide.image ? (
            <Image src={slide.image} alt="" fill sizes="520px" className="object-cover" />
          ) : null}
          <h2 className="relative max-w-xs text-[34px] font-medium leading-[1.12] tracking-[-0.03em]">{slide.title}</h2>
          {!slide.image && (
            <div className="relative mb-10 rounded-2xl border border-[#2b2d33] bg-[#1b1c20] p-6 tabular-nums shadow-[0_30px_60px_-30px_#000]">
              <p className="text-[13px] text-[#9298a1]">{slide.label}</p>
              <p className="mt-1 text-[36px] font-semibold tracking-[-0.035em]">{slide.big}</p>
              <ul className="mt-4">
                {slide.rows.map(([a, b]) => (
                  <li key={a} className="flex justify-between border-t border-[#2b2d33] py-3 text-[13px]">
                    <span>{a}</span>
                    <span className="text-[#9298a1]">{b}</span>
                  </li>
                ))}
              </ul>
              <p className="text-[11px] text-[#9298a1]">Exemplo</p>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
      <div className="absolute bottom-6 left-10 flex gap-2">
        {SLIDES.map((s, i) => (
          <button key={s.title} type="button" aria-label={s.title} aria-current={i === index} onClick={() => setIndex(i)} className="flex h-6 w-10 items-center">
            <span className={`h-0.5 w-full rounded-full transition-colors ${i === index ? "bg-[#f3f1eb]" : "bg-[#f3f1eb]/20"}`} />
          </button>
        ))}
      </div>
    </aside>
  );
}

/* 16px nos campos: abaixo disso o iPhone aproxima o ecrã */
const INPUT = "h-12 w-full rounded-xl border border-[#e3e2dd] bg-white px-3.5 text-[16px] text-[#1b1b1d] outline-none focus:border-[#1b1b1d]";

export function Login({ notStaff, warning, onReady }: { notStaff: string; warning: string; onReady: (username: string) => void }) {
  const [form, setForm] = useState({ username: "", password: "" });
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`${API}/api/auth/login`, { method: "POST", credentials: "include", cache: "no-store", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return setError(typeof data.detail === "string" ? data.detail : "Utilizador ou palavra-passe incorrectos.");
      setCsrf(data.csrf || "");
      if (!data.is_ops && !data.is_staff) return setError("Esta conta não tem acesso ao Growy Control.");
      onReady(data.username || form.username);
    } catch {
      setError("Sem ligação ao servidor.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="gc-font relative isolate flex min-h-dvh items-center justify-center p-4 sm:p-6">
      <HeroBackground />
      <div className="grid w-full max-w-[420px] gap-3 rounded-[28px] bg-[#f3f1eb] p-3 text-[#1b1b1d] shadow-[0_40px_100px_-30px_rgb(0_0_0/0.6)] lg:max-w-[1000px] lg:grid-cols-2">
        <Carousel />
        <div className="flex flex-col px-4 py-6 sm:px-8">
          <p className="text-[14px] font-semibold">Growy <span className="font-normal text-[#66696f]">Control</span></p>
          <div className="my-auto py-8">
            <h1 className="text-[32px] font-semibold tracking-[-0.035em]">Entrar</h1>
            {notStaff && <p role="alert" className="mt-4 rounded-xl border border-[#e3e2dd] bg-white px-4 py-3 text-[13px]">A conta {notStaff} não tem acesso ao Control.</p>}
            <form onSubmit={submit} className="mt-6 space-y-4">
              <label className="block text-[13px] text-[#66696f]">
                Utilizador
                <input required autoCapitalize="none" autoComplete="username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} className={`${INPUT} mt-1.5`} />
              </label>
              <label className="block text-[13px] text-[#66696f]">
                Palavra-passe
                <span className="relative mt-1.5 block">
                  <input required type={visible ? "text" : "password"} autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className={`${INPUT} pr-12`} />
                  <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? "Ocultar palavra-passe" : "Mostrar palavra-passe"} className="absolute inset-y-0 right-0 flex w-12 items-center justify-center">
                    {visible ? <EyeOff size={17} strokeWidth={1.6} /> : <Eye size={17} strokeWidth={1.6} />}
                  </button>
                </span>
              </label>
              <p role="alert" className="text-[13px] font-medium empty:hidden">{error || warning}</p>
              <button disabled={busy} className="h-12 w-full rounded-full bg-[#1b1b1d] text-[14px] font-medium text-[#f3f1eb] transition-opacity hover:opacity-90 disabled:opacity-50">
                {busy ? "A entrar..." : "Entrar"}
              </button>
            </form>
          </div>
          <Link href="/" className="text-[13px] text-[#66696f] hover:text-[#1b1b1d]">Voltar à Growy</Link>
        </div>
      </div>
    </main>
  );
}
