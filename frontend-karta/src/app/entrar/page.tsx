"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  ChefHat,
  LayoutDashboard,
  QrCode,
  Shield,
  TrendingUp,
  Users,
} from "lucide-react";
import { AuthShell } from "@/components/AuthShell";
import { BorderBeam } from "@/components/BorderBeam";
import { API } from "@/lib/api";
import { authFetch, setCsrf } from "@/lib/session";

interface Access {
  slug: string;
  name: string;
  role: string;
  is_active: boolean;
  is_demo: boolean;
}

export default function EntrarPage() {
  const router = useRouter();
  const [form, setForm] = useState({ username: "", password: "" });
  const [access, setAccess] = useState<Access[] | null>(null);
  const [isStaff, setIsStaff] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const enter = (data: { csrf: string; restaurants: Access[]; is_staff?: boolean }) => {
    setCsrf(data.csrf);
    setAccess(data.restaurants);
    setIsStaff(Boolean(data.is_staff));
  };

  useEffect(() => {
    fetch(`${API}/api/auth/me`, { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && enter(d))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (access && access.length === 1 && access[0].role === "kitchen" && access[0].is_active) {
      router.replace(`/kds/${access[0].slug}`);
    }
  }, [access, router]);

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
    await authFetch("/api/auth/logout", { method: "POST" });
    setCsrf("");
    setAccess(null);
    setForm({ username: "", password: "" });
  };

  return (
    <AuthShell headline="Bem-vindo" accent="de volta." points={["Entra com a tua conta", "Escolhe a área", "Trabalha em tempo real"]}>
      <h1 className="font-display text-4xl font-semibold tracking-[-0.03em]">
        {access ? "Escolhe a área" : "Entrar"}
      </h1>

      {access ? (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mt-8 space-y-6">
          {isStaff && (
            <Link
              href="/ops"
              className="flex h-12 items-center justify-between rounded-2xl border border-[#b89a62]/30 bg-[#b89a62]/10 px-4 text-sm font-semibold text-[#f3f1eb] hover:bg-[#b89a62]/20"
            >
              <span className="flex items-center gap-2">
                <Shield size={16} className="text-[#b89a62]" /> Gerir restaurantes (Growy Ops)
              </span>
              <ArrowUpRight size={14} />
            </Link>
          )}

          {access.length === 0 && !isStaff && (
            <p className="text-sm text-[#858b94]">Esta conta ainda não tem restaurante.</p>
          )}

          {access.map((r) => (
            <div key={r.slug}>
              <p className="mb-3 text-sm text-[#858b94]">
                {r.name} <span className="opacity-50">· {r.role}</span>
              </p>

              {!r.is_active && !r.is_demo ? (
                <div className="rounded-2xl border border-[#b89a62]/30 bg-[#b89a62]/10 p-4 text-sm">
                  <p className="font-semibold text-[#f3f1eb]">Conta em ativação Growy</p>
                  <p className="mt-1 text-xs text-[#858b94]">
                    Assim que o pagamento for confirmado pela equipa Growy, o teu acesso é libertado.
                  </p>
                  <Link
                    href="/registar"
                    className="mt-3 inline-flex text-xs font-semibold text-[#b89a62] underline"
                  >
                    Falar com a Growy no WhatsApp
                  </Link>
                </div>
              ) : r.role === "kitchen" ? (
                <button
                  onClick={() => router.push(`/kds/${r.slug}`)}
                  className="flex h-14 w-full items-center justify-between rounded-2xl border border-[#b89a62]/30 bg-[#b89a62]/10 px-5 text-sm font-semibold text-[#f3f1eb]"
                >
                  <span className="flex items-center gap-3">
                    <ChefHat size={18} className="text-[#b89a62]" /> Abrir Cozinha (KDS)
                  </span>
                  <ArrowRight size={15} />
                </button>
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    <button
                      onClick={() => router.push(`/karta/${r.slug}`)}
                      className="group flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4 text-left hover:border-[#b89a62]/40"
                    >
                      <QrCode size={20} className="text-[#b89a62]" />
                      <span className="mt-5 block text-sm font-semibold">Karta</span>
                      <span className="text-[11px] text-[#858b94]">Menu digital</span>
                    </button>

                    <button
                      onClick={() => router.push(`/volta/${r.slug}`)}
                      className="group flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4 text-left hover:border-[#b89a62]/40"
                    >
                      <Users size={20} className="text-[#b89a62]" />
                      <span className="mt-5 block text-sm font-semibold">Volta</span>
                      <span className="text-[11px] text-[#858b94]">Clientes e recorrência</span>
                    </button>

                    {r.role === "owner" && (
                      <button
                        onClick={() => router.push(`/konta/${r.slug}`)}
                        className="group flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4 text-left hover:border-[#b89a62]/40"
                      >
                        <TrendingUp size={20} className="text-[#b89a62]" />
                        <span className="mt-5 block text-sm font-semibold">Konta</span>
                        <span className="text-[11px] text-[#858b94]">Lucro e margem</span>
                      </button>
                    )}
                  </div>

                  <Link
                    href={`/admin/${r.slug}`}
                    className="mt-3 flex h-12 items-center justify-between rounded-2xl border border-white/[0.08] bg-[#0a1120] px-5 text-sm font-medium text-[#f3f1eb]/85 hover:border-white/[0.16]"
                  >
                    <span className="flex items-center gap-3">
                      <LayoutDashboard size={16} className="text-[#b89a62]" /> Gerência · Admin
                    </span>
                    <span className="text-xs text-[#858b94]">Pedidos, menu, QR e Cozinha</span>
                  </Link>
                </>
              )}
            </div>
          ))}

          <button onClick={logout} className="text-sm text-[#858b94] hover:text-[#f3f1eb]">
            Terminar sessão
          </button>
        </motion.div>
      ) : (
        <>
          <form onSubmit={(e) => { e.preventDefault(); request("login", form); }} className="mt-8">
            <BorderBeam innerClassName="divide-y divide-white/[0.07] bg-[#0a1120]">
              {([
                { key: "username", label: "Utilizador", type: "text", auto: "username" },
                { key: "password", label: "Palavra-passe", type: "password", auto: "current-password" },
              ] as const).map((f) => (
                <label key={f.key} className="block px-5 py-3 focus-within:bg-white/[0.04]">
                  <span className="block text-xs text-[#858b94]">{f.label}</span>
                  <input
                    required
                    type={f.type}
                    autoComplete={f.auto}
                    autoCapitalize="none"
                    value={form[f.key]}
                    onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                    className="mt-0.5 h-7 w-full bg-transparent text-base text-[#f3f1eb] outline-none"
                  />
                </label>
              ))}
            </BorderBeam>

            <button
              disabled={busy}
              className="mt-4 flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#b89a62] text-sm font-semibold text-[#101b30] hover:bg-[#c8aa72] disabled:opacity-60"
            >
              Entrar <ArrowRight size={15} />
            </button>
          </form>

          <button
            onClick={() => request("demo")}
            disabled={busy}
            className="mt-3 h-12 w-full rounded-full border border-white/[0.1] bg-white/[0.04] text-sm font-semibold text-[#f3f1eb]/85 hover:bg-white/[0.07]"
          >
            Experimentar a demo
          </button>
        </>
      )}

      <p role="alert" className="mt-4 min-h-6 text-sm text-[#d9bd85]">{error}</p>

      {!access && (
        <p className="mt-2 text-center text-sm text-[#858b94]">
          Sem conta? <Link href="/registar" className="font-medium text-[#b89a62] hover:underline">Criar agora</Link>
          {" · "}
          <Link href="/ativar" className="font-medium text-[#b89a62] hover:underline">Tenho código</Link>
        </p>
      )}
    </AuthShell>
  );
}
