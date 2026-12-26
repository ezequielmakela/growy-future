"use client";

import { useEffect, useState, type CSSProperties, type FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, Eye, EyeOff, MessageCircle } from "lucide-react";
import { Art, type ArtName } from "@/components/growy/art";
import { HeroBackground } from "@/components/HeroBackground";
import { FloatingInput } from "@/components/ui/floating-input";
import { NewtonsCradle } from "@/components/ui/newtons-cradle";
import { API } from "@/lib/api";

const EASE = [0.22, 1, 0.36, 1] as const;
const WHATSAPP = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "244900000000";

const SURFACE = {
  "--fi-surface": "#f3f1eb",
  "--fi-border": "#d6d3ca",
  "--fi-focus": "#1b1b1d",
  "--fi-label": "#66696f",
} as CSSProperties;

const SLIDES: { lead: string; strong: string; tail: string; note: string; art: ArtName }[] = [
  { lead: "Crias a conta em ", strong: "60 segundos", tail: ".", note: "Nome, WhatsApp, utilizador, palavra-passe.", art: "store" },
  { lead: "A Growy ", strong: "ativa depois do pagamento", tail: ".", note: "Confirmamos, ativamos, o menu fica pronto.", art: "cash" },
  { lead: "Começas a vender ", strong: "no mesmo dia", tail: ".", note: "QR nas mesas, pedidos na cozinha.", art: "calendar" },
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
    <aside
      data-gc="light"
      className="relative hidden min-h-[640px] overflow-hidden rounded-[24px] bg-[#e9e7df] text-[#1b1b1d] lg:block"
    >
      <div aria-hidden className="absolute left-1/2 top-[38%]">
        {[260, 390, 520, 650, 780].map((size) => (
          <span
            key={size}
            className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#f9f8f4]"
            style={{ width: size, height: size }}
          />
        ))}
      </div>
      <AnimatePresence initial={false}>
        <motion.div
          key={index}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.7, ease: EASE }}
          className="absolute inset-0"
        >
          <Art
            name={slide.art}
            size={230}
            className="absolute left-1/2 top-[38%] -translate-x-1/2 -translate-y-1/2"
          />
          <div className="absolute inset-x-8 bottom-16 text-center">
            <h2 className="mx-auto max-w-[440px] text-[30px] font-semibold leading-[1.12] tracking-[-0.035em] text-[#8a8c91]">
              {slide.lead}
              <span className="text-[#1b1b1d]">{slide.strong}</span>
              {slide.tail}
            </h2>
            <p className="mt-3 text-[13px] text-[#66696f]">{slide.note}</p>
          </div>
        </motion.div>
      </AnimatePresence>
      <div className="absolute inset-x-0 bottom-5 flex justify-center gap-1.5">
        {SLIDES.map((s, i) => (
          <button
            key={s.strong}
            type="button"
            aria-label={`${s.lead}${s.strong}${s.tail}`}
            aria-current={i === index}
            onClick={() => setIndex(i)}
            className="flex h-5 items-center"
          >
            <span
              className={`h-1.5 rounded-full transition-all duration-500 ease-[cubic-bezier(.32,.72,0,1)] ${
                i === index ? "w-7 bg-[#1b1b1d]" : "w-1.5 bg-[#1b1b1d]/20"
              }`}
            />
          </button>
        ))}
      </div>
    </aside>
  );
}

export default function RegistarPage() {
  const [form, setForm] = useState({ restaurant: "", whatsapp: "", username: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [visible, setVisible] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const whatsapp = form.whatsapp.replace(/[^\d+]/g, "");
    if (!/^\+?\d{9,15}$/.test(whatsapp)) {
      setError("Confirma o número de WhatsApp.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`${API}/api/auth/register`, {
        method: "POST",
        credentials: "include",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, whatsapp }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 429) throw new Error("Muitas tentativas. Tenta mais tarde.");
      if (!res.ok) throw new Error(typeof data.detail === "string" ? data.detail : "Confirma os dados.");
      setDone(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const waHref = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(
    `Olá Growy! Criei a conta do ${form.restaurant} (${form.username}) e quero ativar o Growy OS.`
  )}`;

  return (
    <main className="gc-font relative isolate flex min-h-dvh flex-col lg:items-center lg:justify-center lg:p-8">
      <HeroBackground />

      <div className="flex min-h-40 flex-1 items-center justify-center text-[#f3f1eb] lg:hidden">
        <Image
          src="/logo.jpg"
          alt="Growy"
          width={200}
          height={44}
          className="h-11 w-auto object-contain brightness-0 invert"
        />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: EASE }}
        style={SURFACE}
        className="w-full rounded-t-[32px] bg-[#f3f1eb] text-[#1b1b1d] shadow-[0_40px_100px_-30px_rgb(0_0_0/0.65)] lg:grid lg:max-w-[1060px] lg:grid-cols-[1fr_1.12fr] lg:rounded-[32px] lg:p-3"
      >
        <div className="relative flex flex-col justify-center px-6 pb-[max(2rem,env(safe-area-inset-bottom))] pt-8 sm:px-12 lg:py-8">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-[radial-gradient(#1b1b1d1f_1px,transparent_1px)] [background-size:10px_10px] [mask-image:linear-gradient(to_top,black,transparent)]"
          />
          <div className="relative mx-auto w-full max-w-[360px]">
            <div className="mb-6 hidden justify-center lg:flex">
              <Image
                src="/logo.jpg"
                alt="Growy"
                width={170}
                height={34}
                className="h-8 w-auto object-contain"
              />
            </div>

            {done ? (
              <div className="text-center">
                <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-full bg-[#1b1b1d] text-[#f3f1eb]">
                  <Check size={26} strokeWidth={3} />
                </div>
                <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.035em]">
                  Conta criada.
                </h1>
                <p className="mt-3 text-[14px] text-[#66696f]">
                  O acesso fica ativo assim que a Growy confirmar o pagamento.
                  Fala connosco no WhatsApp para acelerar.
                </p>
                <div className="mt-8 space-y-3">
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noreferrer"
                    className="flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#1b1b1d] text-[14px] font-medium text-[#f3f1eb] transition-[transform,box-shadow] duration-300 ease-[cubic-bezier(.32,.72,0,1)] hover:-translate-y-px hover:shadow-[0_16px_32px_-16px_rgb(27_27_29/0.6)] active:scale-[0.99]"
                  >
                    <MessageCircle size={16} /> Falar com a Growy
                  </a>
                  <Link
                    href="/entrar"
                    className="flex h-11 w-full items-center justify-center rounded-full border border-[#d6d3ca] text-[13px] font-medium text-[#66696f] transition-colors hover:border-[#1b1b1d]/30 hover:text-[#1b1b1d]"
                  >
                    Ir para entrar
                  </Link>
                </div>
              </div>
            ) : (
              <>
                <h1 className="text-center text-[28px] font-semibold leading-tight tracking-[-0.035em]">
                  Criar conta
                </h1>
                <p className="mt-2 text-center text-[14px] text-[#66696f]">
                  Menos de um minuto. A Growy ativa depois do pagamento.
                </p>

                <form onSubmit={submit} className="mt-8 space-y-4">
                  <FloatingInput
                    label="Nome do restaurante"
                    required
                    autoComplete="organization"
                    autoCapitalize="words"
                    value={form.restaurant}
                    onChange={(e) => setForm({ ...form, restaurant: e.target.value })}
                  />
                  <FloatingInput
                    label="WhatsApp"
                    required
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={form.whatsapp}
                    onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                  />
                  <FloatingInput
                    label="Utilizador"
                    required
                    autoCapitalize="none"
                    autoComplete="username"
                    value={form.username}
                    onChange={(e) =>
                      setForm({ ...form, username: e.target.value.replace(/\s/g, "") })
                    }
                  />
                  <FloatingInput
                    label="Palavra-passe (10+)"
                    required
                    type={visible ? "text" : "password"}
                    autoComplete="new-password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    trailing={
                      <button
                        type="button"
                        onClick={() => setVisible(!visible)}
                        aria-label={visible ? "Ocultar palavra-passe" : "Mostrar palavra-passe"}
                        className="flex h-10 w-10 items-center justify-center rounded-full text-[#66696f] transition-colors duration-300 hover:text-[#1b1b1d]"
                      >
                        {visible ? <EyeOff size={17} strokeWidth={1.6} /> : <Eye size={17} strokeWidth={1.6} />}
                      </button>
                    }
                  />

                  <p role="alert" className="text-[13px] font-medium text-[#c76b5e] empty:hidden">
                    {error}
                  </p>

                  <button
                    disabled={busy}
                    className="group flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#1b1b1d] text-[14px] font-medium text-[#f3f1eb] transition-[transform,box-shadow] duration-300 ease-[cubic-bezier(.32,.72,0,1)] hover:-translate-y-px hover:shadow-[0_16px_32px_-16px_rgb(27_27_29/0.6)] active:scale-[0.99] disabled:pointer-events-none"
                  >
                    {busy ? (
                      <NewtonsCradle size={28} color="#f3f1eb" label="A criar" />
                    ) : (
                      <>
                        Criar conta
                        <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" />
                      </>
                    )}
                  </button>
                </form>

                <p className="mt-5 text-center text-[13px] text-[#66696f]">
                  Já tens conta?{" "}
                  <Link href="/entrar" className="font-medium text-[#1b1b1d] hover:underline">
                    Entrar
                  </Link>
                </p>
              </>
            )}
          </div>

          <Link
            href="/"
            className="relative mt-6 text-center text-[13px] text-[#66696f] transition-colors duration-300 hover:text-[#1b1b1d]"
          >
            Voltar à Growy
          </Link>
        </div>

        <Carousel />
      </motion.div>
    </main>
  );
}
