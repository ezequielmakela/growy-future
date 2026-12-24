"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, ChefHat, Copy, Heart, LayoutDashboard, QrCode, Wallet } from "lucide-react";
import { AuthShell } from "@/components/AuthShell";
import { BorderBeam } from "@/components/BorderBeam";
import { API } from "@/lib/api";
import { authFetch, setCsrf } from "@/lib/session";

const MODULES = [
  { key: "admin", label: "Gerência", Icon: LayoutDashboard, roles: ["owner", "manager"] },
  { key: "kds", label: "Cozinha", Icon: ChefHat, roles: ["owner", "manager", "kitchen"] },
  { key: "karta", label: "Menu digital", Icon: QrCode, roles: ["owner", "manager", "kitchen"] },
  { key: "volta", label: "Clientes", Icon: Heart, roles: ["owner", "manager"] },
  { key: "konta", label: "Financeiro", Icon: Wallet, roles: ["owner"] }, // o lucro é só do dono
];

interface Access {
  slug: string;
  name: string;
  role: string;
  is_demo?: boolean;
  approved?: boolean;
  active?: boolean;
}

export default function EntrarPage() {
  const router = useRouter();
  const [form, setForm] = useState({ username: "", password: "" });
  const [access, setAccess] = useState<Access[] | null>(null);
  const [isOps, setIsOps] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState("");

  const enter = (data: { csrf: string; restaurants: Access[]; is_ops?: boolean }) => {
    setCsrf(data.csrf);
    setIsOps(!!data.is_ops);
    setAccess(data.restaurants);
  };

  // já há sessão aberta?
  useEffect(() => {
    fetch(`${API}/api/auth/me`, { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && enter(d))
      .catch(() => {});
  }, []);

  const request = async (path: string, body?: object) => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`${API}/api/auth/${path}`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body ?? {}),
      });
      if (res.status === 429) return setError("Muitas tentativas. Espera um minuto.");
      if (!res.ok) return setError(path === "demo" ? "Demo indisponível." : "Utilizador ou palavra-passe errados.");
      enter(await res.json());
    } catch {
      setError("Sem ligação ao servidor.");
    } finally {
      setBusy(false);
    }
  };

  const logout = async () => {
    await authFetch(`${API}/api/auth/logout`, { method: "POST" });
    setCsrf("");
    setAccess(null);
    setForm({ username: "", password: "" });
  };

  return (
    <AuthShell headline="Bem-vindo" accent="de volta." points={["Entra com a tua conta", "Escolhe a área", "Trabalha em tempo real"]}>
      <h1 className="font-display text-4xl font-semibold tracking-[-0.03em]">{access ? "Escolhe a área" : "Entrar"}</h1>

      {access ? (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mt-8 space-y-8">
          {access.length === 0 && <p className="text-white/50">Esta conta ainda não tem restaurante.</p>}
          {access.map((r) => (
            <div key={r.slug}>
              <p className="mb-3 text-sm text-white/45">{r.name}</p>
              {r.approved === false ? (
                <div className="rounded-3xl bg-white/[0.05] p-5">
                  <p className="font-semibold">Conta criada.</p>
                  <p className="mt-1 text-sm text-white/55">A Growy activa depois de confirmar o pagamento.</p>
                  <a href={`https://wa.me/${process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "244900000000"}?text=${encodeURIComponent(`Olá Growy! Criei a conta do ${r.name} e quero activar.`)}`} target="_blank" rel="noreferrer" className="mt-4 flex h-12 items-center justify-center rounded-full bg-[#f3f1eb] text-sm font-semibold !text-[#101b30]">
                    Falar no WhatsApp
                  </a>
                </div>
              ) : r.active === false ? (
                <p className="rounded-3xl bg-white/[0.05] p-5 text-sm text-white/60">Conta suspensa. Fala com a Growy.</p>
              ) : (
              <>
              <div className="grid grid-cols-2 gap-3">
                {MODULES.filter((m) => m.roles.includes(r.role) || (r.is_demo && m.key === "konta")).map(({ key, label, Icon }) => (
                  <button
                    key={key}
                    onClick={() => router.push(`/${key}/${r.slug}`)}
                    className="group flex h-28 flex-col justify-between rounded-3xl bg-white/[0.05] p-4 text-left transition hover:bg-white/[0.09] active:scale-[0.97]"
                  >
                    <span className="flex w-full justify-between">
                      <Icon size={22} strokeWidth={1.6} className="text-[#b89a62]" />
                      <ArrowUpRight size={15} className="text-white/20 group-hover:text-white" />
                    </span>
                    <span className="text-sm font-semibold">{label}</span>
                  </button>
                ))}
              </div>
              <button
                onClick={() => navigator.clipboard.writeText(`${window.location.origin}/karta/${r.slug}`).then(() => setCopied(r.slug)).catch(() => {})}
                className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-white/[0.06] text-sm font-semibold text-[#d0b175]"
              >
                <Copy size={15} /> {copied === r.slug ? "Link copiado" : "Copiar link do menu"}
              </button>
              </>
              )}
            </div>
          ))}
          {isOps && (
            <Link href="/ops" className="flex h-12 items-center justify-center rounded-full bg-[#b89a62] text-sm font-semibold !text-[#101b30]">
              Gerir restaurantes
            </Link>
          )}
          <button onClick={logout} className="text-sm text-white/40 hover:text-white">
            Terminar sessão
          </button>
        </motion.div>
      ) : (
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              request("login", form);
            }}
            className="mt-8"
          >
            <BorderBeam innerClassName="divide-y divide-white/[0.07] bg-[#0a1120]">
              {(
                [
                  { key: "username", label: "Utilizador", type: "text", auto: "username" },
                  { key: "password", label: "Palavra-passe", type: "password", auto: "current-password" },
                ] as const
              ).map((f) => (
                <label key={f.key} className="block px-5 py-3 focus-within:bg-white/[0.04]">
                  <span className="block text-xs text-white/40">{f.label}</span>
                  <input
                    required
                    type={f.type}
                    autoComplete={f.auto}
                    autoCapitalize="none"
                    value={form[f.key]}
                    onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                    className="mt-0.5 h-7 w-full bg-transparent text-base outline-none"
                  />
                </label>
              ))}
            </BorderBeam>
            <button
              disabled={busy}
              className="mt-4 flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#f3f1eb] text-sm font-semibold !text-[#101b30] active:scale-[0.98] disabled:opacity-60"
            >
              Entrar <ArrowRight size={15} />
            </button>
          </form>
          <button onClick={() => request("demo")} disabled={busy} className="mt-3 h-12 w-full rounded-full bg-white/[0.06] text-sm font-semibold text-[#b89a62]">
            Experimentar a demo
          </button>
        </>
      )}

      <p role="alert" className="mt-4 min-h-6 text-sm text-[#d9bd85]">
        {error}
      </p>

      {!access && (
        <p className="mt-2 text-center text-sm text-white/40">
          Ainda não tens conta?{" "}
          <Link href="/registar" className="font-medium text-[#b89a62] hover:underline">
            Criar conta
          </Link>
        </p>
      )}
    </AuthShell>
  );
}
