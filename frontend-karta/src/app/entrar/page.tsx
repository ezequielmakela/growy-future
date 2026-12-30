"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ArrowUpRight, ChefHat, Copy, Eye, EyeOff, LayoutDashboard, QrCode } from "lucide-react";
import { AuthField, AuthFrame, Heading, OUTLINE, SUBMIT, type Slide } from "@/components/growy/AuthFrame";
import { NewtonsCradle } from "@/components/ui/newtons-cradle";
import { isBlocked, signOut, useSessionGuard, type Access } from "@/lib/access";
import { whyOffline } from "@/lib/offline";
import { API } from "@/lib/api";
import { setCsrf } from "@/lib/session";

const WHATSAPP = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "244900000000";

const SLIDES: Slide[] = [
  { lead: "O cliente pede em", strong: "três toques.", note: "Sem app. Directo à cozinha.", art: "qr" },
  { lead: "A cozinha recebe", strong: "em tempo real.", note: "Recebido, em preparo, pronto, pago.", art: "dish" },
  { lead: "Vês o dinheiro", strong: "num só ecrã.", note: "Faturamento, pratos e margem.", art: "cash" },
];

const MODULES = [
  { key: "admin", label: "Gerência", Icon: LayoutDashboard, roles: ["owner", "manager"] },
  { key: "kds", label: "Cozinha", Icon: ChefHat, roles: ["owner", "manager", "kitchen"] },
  { key: "karta", label: "Menu digital", Icon: QrCode, roles: ["owner", "manager", "kitchen"] },
];

interface Session {
  csrf: string;
  restaurants: Access[];
  name?: string;
  username?: string;
  is_ops?: boolean;
}

export default function EntrarPage() {
  const router = useRouter();
  const [form, setForm] = useState({ username: "", password: "" });
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [visible, setVisible] = useState(false);
  const [copied, setCopied] = useState("");
  useSessionGuard();

  const enter = (data: Session, signing = false) => {
    setCsrf(data.csrf);
    /* a equipa interna não faz parte desta porta: aqui só entram restaurantes */
    if (data.is_ops && !data.restaurants?.length) {
      if (signing) setError("Esta conta não entra por aqui.");
      return;
    }
    /* primeira vez do dono: ainda não há pratos, começa pelo onboarding */
    const first = data.restaurants?.[0];
    if (signing && data.restaurants?.length === 1 && first && first.role === "owner" && !first.is_demo && !isBlocked(first.contract_status)) {
      void fetch(`${API}/api/admin/${first.slug}/setup`, { credentials: "include", cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((s: { dishes: number } | null) => s?.dishes === 0 && router.replace(`/comecar/${first.slug}`))
        .catch(() => {});
    }
    setSession({ ...data, restaurants: data.restaurants ?? [] });
    setForm({ username: "", password: "" });
    setPending(false);
  };

  useEffect(() => {
    let active = true;
    fetch(`${API}/api/auth/me`, { credentials: "include", cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => active && d && enter(d))
      .catch(() => {})
      .finally(() => active && setChecking(false));
    return () => {
      active = false;
    };
  }, []);

  const request = async (path: "login" | "demo") => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`${API}/api/auth/${path}`, {
        method: "POST",
        credentials: "include",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(path === "login" ? form : {}),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 429) return setError("Muitas tentativas. Espera um minuto.");
      if (res.status >= 500) return setError(await whyOffline());
      if (!res.ok) {
        const msg = typeof data.detail === "string" ? data.detail : "Utilizador ou palavra-passe errados.";
        if (msg.toLowerCase().includes("pendente")) return setPending(true);
        return setError(msg);
      }
      enter(data, true);
    } catch {
      setError(await whyOffline());
    } finally {
      setBusy(false);
    }
  };

  const logout = () => {
    setError("");
    signOut().catch((e: Error) => setError(e.message));
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void request("login");
  };

  const wa = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent("Olá Growy! Criei a conta e quero activar o meu restaurante.")}`;
  const alert = <p role="alert" className="text-center text-[13px] font-medium empty:hidden">{error}</p>;

  return (
    <AuthFrame slides={SLIDES}>
      {checking ? (
        <div className="flex min-h-64 items-center justify-center">
          <NewtonsCradle color="#1b1b1d" label="A verificar a sessão" />
        </div>
      ) : pending ? (
        <>
          <Heading title="Acesso pendente">A conta existe. Falta a Growy activar o teu restaurante.</Heading>
          <div className="mt-8 space-y-2.5">
            <a href={wa} target="_blank" rel="noreferrer" className={SUBMIT}>Falar com a Growy</a>
            <button type="button" onClick={() => setPending(false)} className={OUTLINE}>Usar outra conta</button>
          </div>
        </>
      ) : session ? (
        <>
          <Heading title="Escolhe a área">{session.name || session.username ? `Sessão de ${session.name || session.username}` : "Sessão activa"}</Heading>
          <div className="mt-8 space-y-6">
            {session.restaurants.length === 0 && <p className="rounded-2xl border border-[#d6d3ca] px-4 py-3 text-center text-[13px] text-[#66696f]">Esta conta não tem um restaurante activo.</p>}
            {session.restaurants.map((r) => (
              <section key={r.slug}>
                <p className="mb-2.5 flex items-center justify-between text-[13px] font-semibold">
                  {r.name}
                  {r.is_demo && <span className="rounded-full border border-[#d6d3ca] px-2.5 py-0.5 text-[11px] font-medium text-[#66696f]">Demo</span>}
                </p>
                {isBlocked(r.contract_status) && !r.is_demo ? (
                  <p className="rounded-2xl border border-[#d6d3ca] px-4 py-3 text-[13px] text-[#66696f]">
                    {r.contract_status === "pending" ? "À espera de activação pela Growy." : "Contrato terminado. Fala com a Growy."}
                  </p>
                ) : (
                  <>
                    <div className="space-y-2">
                      {MODULES.filter((m) => m.roles.includes(r.role)).map(({ key, label, Icon }) => (
                        <button key={key} type="button" onClick={() => router.push(`/${key}/${r.slug}`)} className="group flex h-14 w-full items-center gap-3 rounded-2xl border border-[#d6d3ca] px-4 text-left text-[14px] font-medium transition-colors hover:border-[#1b1b1d]/40 hover:bg-[#f9f8f4]">
                          <Icon size={18} strokeWidth={1.6} />
                          {label}
                          <ArrowUpRight size={15} className="ml-auto text-[#66696f] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                        </button>
                      ))}
                    </div>
                    <button type="button" onClick={() => navigator.clipboard.writeText(`${window.location.origin}/karta/${r.slug}`).then(() => setCopied(r.slug)).catch(() => setError("Não foi possível copiar."))} className="mt-2 flex h-9 w-full items-center justify-center gap-2 text-[12px] text-[#66696f] hover:text-[#1b1b1d]">
                      <Copy size={13} /> {copied === r.slug ? "Link copiado" : "Copiar link do menu"}
                    </button>
                  </>
                )}
              </section>
            ))}
            {alert}
            <button type="button" onClick={logout} className={OUTLINE}>Terminar sessão</button>
          </div>
        </>
      ) : (
        <>
          <Heading title="Boas-vindas à Growy">Entra com a tua conta.</Heading>
          <form onSubmit={submit} className="mt-8 space-y-5">
            <AuthField label="Utilizador" required autoCapitalize="none" autoComplete="username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
            <AuthField
              label="Palavra-passe"
              required
              type={visible ? "text" : "password"}
              autoComplete="current-password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              trailing={
                <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? "Ocultar palavra-passe" : "Mostrar palavra-passe"} className="flex h-10 w-10 items-center justify-center rounded-full text-[#66696f]">
                  {visible ? <EyeOff size={17} strokeWidth={1.6} /> : <Eye size={17} strokeWidth={1.6} />}
                </button>
              }
            />
            {alert}
            <button disabled={busy} className={SUBMIT}>
              {busy ? <NewtonsCradle size={28} color="#f3f1eb" label="A entrar" /> : <>Entrar <ArrowRight size={16} /></>}
            </button>
          </form>
          <button type="button" onClick={() => void request("demo")} disabled={busy} className={`${OUTLINE} mt-3`}>Experimentar a demo</button>
          <p className="mt-4 text-center text-[13px] text-[#66696f]">
            Ainda não tens conta? <Link href="/registar" className="font-medium text-[#1b1b1d] hover:underline">Criar conta</Link>
          </p>
        </>
      )}
    </AuthFrame>
  );
}
