"use client";

import { useEffect, useState, type CSSProperties, type FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  ChefHat,
  Copy,
  Eye,
  EyeOff,
  LayoutDashboard,
  MessageCircle,
  QrCode,
  Shield,
} from "lucide-react";
import { Art, type ArtName } from "@/components/growy/art";
import { HeroBackground } from "@/components/HeroBackground";
import { FloatingInput } from "@/components/ui/floating-input";
import { NewtonsCradle } from "@/components/ui/newtons-cradle";
import { API } from "@/lib/api";
import { authFetch, setCsrf } from "@/lib/session";

const EASE = [0.22, 1, 0.36, 1] as const;
const WHATSAPP = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "244900000000";

const SURFACE = {
  "--fi-surface": "#f3f1eb",
  "--fi-border": "#d6d3ca",
  "--fi-focus": "#1b1b1d",
  "--fi-label": "#66696f",
} as CSSProperties;

const SLIDES: { lead: string; strong: string; tail: string; note: string; art: ArtName }[] = [
  { lead: "O cliente pede em ", strong: "três toques", tail: ".", note: "Sem app. Sem ruído. Directo à cozinha.", art: "store" },
  { lead: "A cozinha recebe ", strong: "em tempo real", tail: ".", note: "Recebido, em preparo, pronto, pago.", art: "calendar" },
  { lead: "Vês a operação ", strong: "num só ecrã", tail: ".", note: "Faturamento, top pedidos, margem.", art: "cash" },
];

const MODULES = [
  { key: "admin", label: "Gerência", Icon: LayoutDashboard, roles: ["owner", "manager"] },
  { key: "kds", label: "Cozinha", Icon: ChefHat, roles: ["owner", "manager", "kitchen"] },
  { key: "karta", label: "Menu digital", Icon: QrCode, roles: ["owner", "manager", "kitchen"] },
];

interface Access {
  slug: string;
  name: string;
  role: string;
  is_demo?: boolean;
  contract_status: string;
  contract_ends_at?: string | null;
  grace_until?: string | null;
}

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

export default function EntrarPage() {
  const router = useRouter();
  const [form, setForm] = useState({ username: "", password: "" });
  const [access, setAccess] = useState<Access[] | null>(null);
  const [isOps, setIsOps] = useState(false);
  const [username, setUsername] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [visible, setVisible] = useState(false);
  const [copied, setCopied] = useState("");

  const enter = (data: { csrf: string; restaurants: Access[]; is_ops?: boolean; username?: string }) => {
    setCsrf(data.csrf);
    setIsOps(!!data.is_ops);
    setAccess(data.restaurants);
    setUsername(data.username || form.username);
    setPending(false);
    setError("");
  };

  useEffect(() => {
    fetch(`${API}/api/auth/me`, { credentials: "include", cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && enter(d))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const request = async (path: string, body?: object) => {
    setBusy(true);
    setError("");
    setPending(false);
    try {
      const res = await fetch(`${API}/api/auth/${path}`, {
        method: "POST",
        credentials: "include",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body ?? {}),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 429) {
        setError("Muitas tentativas. Espera um minuto.");
        return;
      }
      if (!res.ok) {
        const msg = typeof data.detail === "string" ? data.detail : "Utilizador ou palavra-passe errados.";
        if (msg.toLowerCase().includes("pendente")) {
          setPending(true);
          setUsername(form.username);
        } else {
          setError(msg);
        }
        return;
      }
      enter(data);
    } catch {
      setError("Sem ligação ao servidor.");
    } finally {
      setBusy(false);
    }
  };

  const logout = async () => {
    await authFetch("/api/auth/logout", { method: "POST" });
    setCsrf("");
    setAccess(null);
    setForm({ username: "", password: "" });
    setPending(false);
    setUsername("");
  };

  /* -------- Ecrã de acesso pendente (após login 403) -------- */
  if (pending) {
    return (
      <main className="gc-font relative isolate flex min-h-dvh flex-col lg:items-center lg:justify-center lg:p-8">
        <HeroBackground />
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: EASE }}
          style={SURFACE}
          className="w-full rounded-t-[32px] bg-[#f3f1eb] p-8 text-[#1b1b1d] shadow-[0_40px_100px_-30px_rgb(0_0_0/0.65)] sm:p-12 lg:max-w-[520px] lg:rounded-[32px]"
        >
          <div className="mx-auto w-full max-w-[380px] text-center">
            <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-full bg-[#b89a62] text-[#1b1b1d]">
              <Shield size={26} strokeWidth={2} />
            </div>
            <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.03em]">
              Acesso pendente
            </h1>
            <p className="mt-3 text-[14px] text-[#66696f]">
              A conta{" "}
              {username && <span className="font-medium text-[#1b1b1d]">{username} </span>}
              já existe. Falta a Growy ativar o teu restaurante.
            </p>
            <div className="mt-6 space-y-2.5 text-left">
              {[
                { label: "Conta criada", done: true },
                { label: "Pagamento", done: false },
                { label: "Menu no ar", done: false },
              ].map((s, i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 rounded-2xl border border-[#d6d3ca] px-4 py-3 text-[13px]"
                >
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-semibold ${
                      s.done ? "bg-[#1b1b1d] text-[#f3f1eb]" : "border border-[#d6d3ca] text-[#66696f]"
                    }`}
                  >
                    {s.done ? "✓" : i + 1}
                  </span>
                  <span className={s.done ? "text-[#1b1b1d]" : "text-[#66696f]"}>{s.label}</span>
                </div>
              ))}
            </div>
            <a
              href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(
                `Olá Growy! A conta ${username} está criada. Quero receber o link de pagamento para ativar o Growy OS.`
              )}`}
              target="_blank"
              rel="noreferrer"
              className="mt-6 flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#1b1b1d] text-[14px] font-medium text-[#f3f1eb] transition-[transform,box-shadow] duration-300 ease-[cubic-bezier(.32,.72,0,1)] hover:-translate-y-px hover:shadow-[0_16px_32px_-16px_rgb(27_27_29/0.6)] active:scale-[0.99]"
            >
              <MessageCircle size={16} /> Falar com a Growy
            </a>
            <button
              onClick={() => setPending(false)}
              className="mt-4 text-[13px] text-[#66696f] transition-colors hover:text-[#1b1b1d]"
            >
              Usar outra conta
            </button>
          </div>
        </motion.div>
      </main>
    );
  }

  /* -------- Ecrã principal -------- */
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

            {access ? (
              <>
                <h1 className="text-center text-[28px] font-semibold leading-tight tracking-[-0.035em]">
                  Escolhe a área
                </h1>
                <p className="mt-2 text-center text-[14px] text-[#66696f]">
                  {username ? `Sessão de ${username}` : "Sessão ativa"}
                </p>

                <div className="mt-8 space-y-6">
                  {access.length === 0 && !isOps && (
                    <p className="rounded-2xl border border-[#d6d3ca] px-4 py-3 text-center text-[13px] text-[#66696f]">
                      Esta conta ainda não tem restaurante ativo.
                    </p>
                  )}

                  {access.map((r) => {
                    const isPending = r.contract_status === "pending";
                    const isBlocked = ["suspended", "expired"].includes(r.contract_status);
                    const isDemo = !!r.is_demo;

                    return (
                      <div key={r.slug}>
                        <div className="mb-3 flex items-center justify-between">
                          <p className="text-[13px] font-medium text-[#1b1b1d]">{r.name}</p>
                          {isDemo && (
                            <span className="rounded-full bg-[#b89a62]/15 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#b89a62]">
                              Demo
                            </span>
                          )}
                        </div>

                        {isPending && (
                          <div className="rounded-2xl border border-[#d6d3ca] bg-white/60 px-4 py-3 text-[13px] text-[#66696f]">
                            Acesso pendente. Aguarda ativação Growy.
                          </div>
                        )}

                        {isBlocked && (
                          <div className="rounded-2xl border border-[#c76b5e]/30 bg-[#c76b5e]/10 px-4 py-3 text-[13px] text-[#c76b5e]">
                            Contrato terminou. Fala com a Growy.
                          </div>
                        )}

                        {!isPending && !isBlocked && (
                          <>
                            <div className="grid grid-cols-2 gap-2.5">
                              {MODULES.filter((m) => m.roles.includes(r.role)).map(
                                ({ key, label, Icon }) => (
                                  <button
                                    key={key}
                                    onClick={() => router.push(`/${key}/${r.slug}`)}
                                    className="group flex h-24 flex-col justify-between rounded-2xl border border-[#d6d3ca] bg-white/60 p-3.5 text-left transition hover:border-[#1b1b1d]/30 hover:bg-white active:scale-[0.98]"
                                  >
                                    <span className="flex w-full justify-between">
                                      <Icon size={20} strokeWidth={1.6} className="text-[#b89a62]" />
                                      <ArrowUpRight
                                        size={14}
                                        className="text-[#66696f]/40 transition group-hover:text-[#1b1b1d]"
                                      />
                                    </span>
                                    <span className="text-[13px] font-semibold text-[#1b1b1d]">
                                      {label}
                                    </span>
                                  </button>
                                )
                              )}
                            </div>
                            <button
                              onClick={() =>
                                navigator.clipboard
                                  .writeText(`${window.location.origin}/karta/${r.slug}`)
                                  .then(() => setCopied(r.slug))
                                  .catch(() => {})
                              }
                              className="mt-2.5 flex h-10 w-full items-center justify-center gap-2 rounded-full border border-[#d6d3ca] text-[12px] font-medium text-[#66696f] transition-colors hover:border-[#1b1b1d]/30 hover:text-[#1b1b1d]"
                            >
                              <Copy size={13} />
                              {copied === r.slug ? "Link copiado" : "Copiar link do menu"}
                            </button>
                          </>
                        )}
                      </div>
                    );
                  })}

                  {isOps && (
                    <Link
                      href="/control"
                      className="flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#b89a62] text-[14px] font-medium text-[#1b1b1d] transition-[transform,box-shadow] duration-300 ease-[cubic-bezier(.32,.72,0,1)] hover:-translate-y-px hover:shadow-[0_16px_32px_-16px_rgb(184_154_98/0.6)] active:scale-[0.99]"
                    >
                      <Shield size={16} /> Abrir Growy Control
                    </Link>
                  )}

                  <button
                    onClick={logout}
                    className="block w-full pt-2 text-center text-[13px] text-[#66696f] transition-colors hover:text-[#1b1b1d]"
                  >
                    Terminar sessão
                  </button>
                </div>
              </>
            ) : (
              <>
                <h1 className="text-center text-[28px] font-semibold leading-tight tracking-[-0.035em]">
                  Bem-vindo de volta
                </h1>
                <p className="mt-2 text-center text-[14px] text-[#66696f]">
                  Entra com a tua conta Growy OS.
                </p>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    request("login", form);
                  }}
                  className="mt-8 space-y-5"
                >
                  <FloatingInput
                    label="Utilizador"
                    required
                    autoCapitalize="none"
                    autoComplete="username"
                    value={form.username}
                    onChange={(e) => setForm({ ...form, username: e.target.value })}
                  />
                  <FloatingInput
                    label="Palavra-passe"
                    required
                    type={visible ? "text" : "password"}
                    autoComplete="current-password"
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
                      <NewtonsCradle size={28} color="#f3f1eb" label="A entrar" />
                    ) : (
                      <>
                        Entrar
                        <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" />
                      </>
                    )}
                  </button>
                </form>

                <div className="mt-4 space-y-3">
                  <button
                    onClick={() => request("demo")}
                    disabled={busy}
                    className="flex h-11 w-full items-center justify-center rounded-full border border-[#d6d3ca] text-[13px] font-medium text-[#66696f] transition-colors hover:border-[#1b1b1d]/30 hover:text-[#1b1b1d] disabled:opacity-50"
                  >
                    Experimentar a demo
                  </button>
                  <p className="text-center text-[13px] text-[#66696f]">
                    Ainda não tens conta?{" "}
                    <Link href="/registar" className="font-medium text-[#1b1b1d] hover:underline">
                      Criar conta
                    </Link>
                  </p>
                </div>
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
