"use client";

import { useEffect, useState, type CSSProperties, type FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, BookOpen, ChartColumn, ChefHat, Eye, EyeOff, Wallet } from "lucide-react";
import { Art, type ArtName } from "@/components/growy/art";
import { HeroBackground } from "@/components/HeroBackground";
import { FloatingInput } from "@/components/ui/floating-input";
import { NewtonsCradle } from "@/components/ui/newtons-cradle";
import { API } from "@/lib/api";
import { setCsrf } from "@/lib/session";
import { Logo } from "./Logo";
import { EASE } from "./ui";

/* 3 cenas em ciclo. Para usar fotografias: põe os ficheiros em public/login/ e preenche "image". */
const SLIDES: { lead: string; strong: string; tail: string; note: string; art: ArtName; image?: string }[] = [
  { lead: "Cada ", strong: "pagamento", tail: " no seu lugar.", note: "Vê o que entrou hoje, este mês e este ano.", art: "cash" },
  { lead: "Contratos ", strong: "sem surpresas", tail: ".", note: "Sabe quem está a expirar antes de expirar.", art: "calendar" },
  { lead: "Do registo ao ", strong: "restaurante aberto", tail: ".", note: "Activa o acesso assim que o pagamento chega.", art: "store" },
];

const CHIPS = [
  { label: "Karta", icon: BookOpen, className: "left-[17%] top-[14%]" },
  { label: "Cozinha", icon: ChefHat, className: "right-[9%] top-[7%]" },
  { label: "Gerência", icon: ChartColumn, className: "left-[8%] top-[52%]" },
  { label: "Pagamentos", icon: Wallet, className: "right-[7%] top-[54%]" },
];

/* variáveis do campo flutuante sobre o nosso branco */
const SURFACE = { "--fi-surface": "#f3f1eb", "--fi-border": "#d6d3ca", "--fi-focus": "#1b1b1d", "--fi-label": "#66696f" } as CSSProperties;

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
    <aside data-gc="light" className="relative hidden min-h-[640px] overflow-hidden rounded-[24px] bg-[#e9e7df] text-[#1b1b1d] lg:block">
      {/* anéis concêntricos, centrados na ilustração */}
      <div aria-hidden className="absolute left-1/2 top-[38%]">
        {[260, 390, 520, 650, 780].map((size) => (
          <span key={size} className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#f9f8f4]" style={{ width: size, height: size }} />
        ))}
      </div>
      {CHIPS.map((c, i) => (
        <motion.span key={c.label} aria-hidden animate={reduce ? undefined : { y: [0, -6, 0] }} transition={{ duration: 6, delay: i * 0.9, repeat: Infinity, ease: "easeInOut" }} className={`absolute flex items-center gap-2 rounded-full bg-[#f9f8f4]/90 px-4 py-2.5 text-[12.5px] font-medium text-[#66696f] shadow-[0_12px_30px_-18px_rgb(27_27_29/0.45)] ${c.className}`}>
          <c.icon size={15} strokeWidth={1.7} />
          {c.label}
        </motion.span>
      ))}
      <AnimatePresence initial={false}>
        <motion.div key={index} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.7, ease: EASE }} className="absolute inset-0">
          {slide.image ? (
            <Image src={slide.image} alt="" fill sizes="560px" className="object-cover" />
          ) : (
            <Art name={slide.art} size={230} className="absolute left-1/2 top-[38%] -translate-x-1/2 -translate-y-1/2" />
          )}
          <div className="absolute inset-x-8 bottom-16 text-center">
            <h2 className="mx-auto max-w-[440px] text-[30px] font-semibold leading-[1.12] tracking-[-0.035em] text-[#8a8c91]">
              {slide.lead}<span className="text-[#1b1b1d]">{slide.strong}</span>{slide.tail}
            </h2>
            <p className="mt-3 text-[13px] text-[#66696f]">{slide.note}</p>
          </div>
        </motion.div>
      </AnimatePresence>
      <div className="absolute inset-x-0 bottom-5 flex justify-center gap-1.5">
        {SLIDES.map((s, i) => (
          <button key={s.strong} type="button" aria-label={`${s.lead}${s.strong}${s.tail}`} aria-current={i === index} onClick={() => setIndex(i)} className="flex h-5 items-center">
            <span className={`h-1.5 rounded-full transition-all duration-500 ease-[cubic-bezier(.32,.72,0,1)] ${i === index ? "w-7 bg-[#1b1b1d]" : "w-1.5 bg-[#1b1b1d]/20"}`} />
          </button>
        ))}
      </div>
    </aside>
  );
}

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
    <main className="gc-font relative isolate flex min-h-dvh flex-col lg:items-center lg:justify-center lg:p-8">
      <HeroBackground />

      {/* telemóvel: o logótipo respira sobre o fundo e o formulário sobe de baixo */}
      <div className="flex min-h-40 flex-1 items-center justify-center text-[#f3f1eb] lg:hidden">
        <Logo height={44} maxWidth={200} />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: EASE }}
        style={SURFACE}
        className="w-full rounded-t-[32px] bg-[#f3f1eb] text-[#1b1b1d] shadow-[0_40px_100px_-30px_rgb(0_0_0/0.65)] lg:grid lg:max-w-[1060px] lg:grid-cols-[1fr_1.12fr] lg:rounded-[32px] lg:p-3"
      >
        <div className="relative flex flex-col justify-center px-6 pb-[max(2rem,env(safe-area-inset-bottom))] pt-8 sm:px-12 lg:py-8">
          <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-[radial-gradient(#1b1b1d1f_1px,transparent_1px)] [background-size:10px_10px] [mask-image:linear-gradient(to_top,black,transparent)]" />
          <div className="relative mx-auto w-full max-w-[360px]">
            <div className="mb-6 hidden justify-center lg:flex">
              <Logo height={34} maxWidth={170} />
            </div>
            <h1 className="text-center text-[28px] font-semibold leading-tight tracking-[-0.035em]">Boas-vindas à Growy</h1>
            <p className="mt-2 text-center text-[14px] text-[#66696f]">Entra com a tua conta da equipa Growy.</p>
            {notStaff && <p role="alert" className="mt-5 rounded-2xl border border-[#d6d3ca] px-4 py-3 text-[13px]">A conta {notStaff} não tem acesso ao Control.</p>}

            <form onSubmit={submit} className="mt-8 space-y-5">
              <FloatingInput label="Utilizador" required autoCapitalize="none" autoComplete="username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
              <FloatingInput
                label="Palavra-passe"
                required
                type={visible ? "text" : "password"}
                autoComplete="current-password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                trailing={
                  <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? "Ocultar palavra-passe" : "Mostrar palavra-passe"} className="flex h-10 w-10 items-center justify-center rounded-full text-[#66696f] transition-colors duration-300 hover:text-[#1b1b1d]">
                    {visible ? <EyeOff size={17} strokeWidth={1.6} /> : <Eye size={17} strokeWidth={1.6} />}
                  </button>
                }
              />
              <p role="alert" className="text-[13px] font-medium empty:hidden">{error || warning}</p>
              <button disabled={busy} className="group flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#1b1b1d] text-[14px] font-medium text-[#f3f1eb] transition-[transform,box-shadow] duration-300 ease-[cubic-bezier(.32,.72,0,1)] hover:-translate-y-px hover:shadow-[0_16px_32px_-16px_rgb(27_27_29/0.6)] active:scale-[0.99] disabled:pointer-events-none">
                {busy ? (
                  <NewtonsCradle size={28} color="#f3f1eb" label="A entrar" />
                ) : (
                  <>
                    Entrar
                    <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" />
                  </>
                )}
              </button>
            </form>
          </div>

          <Link href="/" className="relative mt-6 text-center text-[13px] text-[#66696f] transition-colors duration-300 hover:text-[#1b1b1d]">
            Voltar à Growy
          </Link>
        </div>
        <Carousel />
      </motion.div>
    </main>
  );
}
