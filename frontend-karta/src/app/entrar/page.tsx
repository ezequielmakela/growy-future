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
  Users,
  Wallet,
} from "lucide-react";
import { AuthShell } from "@/components/AuthShell";
import { BorderBeam } from "@/components/BorderBeam";
import { API } from "@/lib/api";
import { authFetch, setCsrf } from "@/lib/session";

interface Access {
  slug: string;
  name: string;
  role: "owner" | "manager" | "kitchen" | string;
}

export default function EntrarPage() {
  const router = useRouter();
  const [form, setForm] = useState({ username: "", password: "" });
  const [access, setAccess] = useState<Access[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const enter = (data: { csrf: string; restaurants: Access[] }) => {
    setCsrf(data.csrf);
    setAccess(data.restaurants);
  };

  useEffect(() => {
    fetch(`${API}/api/auth/me`, { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && enter(d))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (access && access.length === 1 && access[0].role === "kitchen") {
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
    await authFetch(`${API}/api/auth/logout`, { method: "POST" });
    setCsrf("");
    setAccess(null);
    setForm({ username: "", password: "" });
  };

  const systemsFor = (role: string) => {
    const base = [
      { key: "karta", label: "Karta", hint: "Menu digital", Icon: QrCode },
      { key: "volta", label: "Volta", hint: "Clientes e recorrência", Icon: Users },
    ];
    if (role === "owner") {
      return [...base, { key: "konta", label: "Konta", hint: "Lucro e margem", Icon: Wallet }];
    }
    return base;
  };

  return (
    <AuthShell headline="Bem-vindo" accent="de volta." points={["Entra com a tua conta", "Escolhe a área", "Trabalha em tempo real"]}>
      <h1 className="font-display text-4xl font-semibold tracking-[-0.03em]">{access ? "Escolhe a área" : "Entrar"}</h1>

      {access ? (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mt-8 space-y-6">
          {access.length === 0 && <p className="text-sm text-[#858b94]">Esta conta ainda não tem restaurante.</p>}

          {access.map((r) => (
            <div key={r.slug}>
              <p className="mb-3 text-sm text-[#858b94]">
                {r.name} <span className="text-[#858b94]/50">· {r.role}</span>
              </p>

              {r.role === "kitchen" ? (
                <button
                  onClick={() => router.push(`/kds/${r.slug}`)}
                  className="flex h-14 w-full items-center justify-between rounded-2xl border border-[#b89a62]/30 bg-[#b89a62]/10 px-5 text-sm font-semibold text-[#f3f1eb] transition hover:bg-[#b89a62]/20"
                >
                  <span className="flex items-center gap-3">
                    <ChefHat size={18} className="text-[#b89a62]" /> Abrir Cozinha (KDS)
                  </span>
                  <ArrowRight size={15} />
                </button>
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    {systemsFor(r.role).map(({ key, label, hint, Icon }) => (
                      <button
                        key={key}
                        onClick={() => router.push(`/${key}/${r.slug}`)}
                        className="group flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4 text-left transition hover:border-[#b89a62]/40 hover:bg-white/[0.06] active:scale-[0.98]"
                      >
                        <span className="flex items-center justify-between">
                          <Icon size={20} strokeWidth={1.6} className="text-[#b89a62]" />
                          <ArrowUpRight size={14} className="text-[#858b94]/40 transition group-hover:text-[#f3f1eb]" />
                        </span>
                        <span className="mt-6">
                          <span className="block text-sm font-semibold text-[#f3f1eb]">{label}</span>
                          <span className="mt-0.5 block text-[11px] text-[#858b94]">{hint}</span>
                        </span>
                      </button>
                    ))}
                  </div>

                  <Link
                    href={`/admin/${r.slug}`}
                    className="mt-3 flex h-12 items-center justify-between rounded-2xl border border-white/[0.08] bg-[#0a1120] px-5 text-sm font-medium text-[#f3f1eb]/85 transition hover:border-white/[0.16] hover:text-[#f3f1eb]"
                  >
                    <span className="flex items-center gap-3">
                      <LayoutDashboard size={16} className="text-[#b89a62]" /> Gerência · Admin
                    </span>
                    <span className="text-xs text-[#858b94]">Pedidos, menu, QR e Cozinha (KDS)</span>
                  </Link>
                </>
              )}
            </div>
          ))}

          <button onClick={logout} className="text-sm text-[#858b94] transition hover:text-[#f3f1eb]">
            Terminar sessão
          </button>
        </motion.div>
      ) : (
        <>
          <form onSubmit={(e) => { e.preventDefault(); request("login", form); }} className="mt-8">
            <BorderBeam innerClassName="divide-y divide-white/[0.07] bg-[#0a1120]">
              {(
                [
                  { key: "username", label: "Utilizador", type: "text", auto: "username" },
                  { key: "password", label: "Palavra-passe", type: "password", auto: "current-password" },
                ] as const
              ).map((f) => (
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
              className="mt-4 flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#b89a62] text-sm font-semibold text-[#101b30] transition hover:bg-[#c8aa72] active:scale-[0.98] disabled:opacity-60"
            >
              Entrar <ArrowRight size={15} />
            </button>
          </form>

          <button
            onClick={() => request("demo")}
            disabled={busy}
            className="mt-3 h-12 w-full rounded-full border border-white/[0.1] bg-white/[0.04] text-sm font-semibold text-[#f3f1eb]/85 transition hover:bg-white/[0.07]"
          >
            Experimentar a demo
          </button>
        </>
      )}

      <p role="alert" className="mt-4 min-h-6 text-sm text-[#d9bd85]">{error}</p>

      {!access && (
        <p className="mt-2 text-center text-sm text-[#858b94]">
          Sem conta? <Link href="/registar" className="font-medium text-[#b89a62] hover:underline">Criar agora</Link>
        </p>
      )}
    </AuthShell>
  );
}
