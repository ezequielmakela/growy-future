"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, ChefHat, Copy, LayoutDashboard, QrCode } from "lucide-react";
import { AuthShell } from "@/components/AuthShell";
import { API } from "@/lib/api";
import { authFetch, setCsrf } from "@/lib/session";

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
      const data = await res.json().catch(() => ({}));
      if (res.status === 429) return setError("Muitas tentativas. Espera um minuto.");
      if (!res.ok) {
        setError(typeof data.detail === "string" ? data.detail : "Utilizador ou palavra-passe errados.");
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
  };

  return (
    <AuthShell
      headline="Bem-vindo"
      accent="de volta."
      points={["Entra com a tua conta", "Escolhe a área", "Trabalha em tempo real"]}
    >
      <h1 className="text-4xl font-semibold tracking-[-0.03em]">
        {access ? "Escolhe a área" : "Entrar"}
      </h1>

      {access ? (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mt-8 space-y-8">
          {access.length === 0 && (
            <p className="text-white/50">Esta conta ainda não tem restaurante.</p>
          )}

          {access.map((r) => (
            <div key={r.slug}>
              <p className="mb-3 text-sm text-white/45">{r.name}</p>

              <div className="grid grid-cols-2 gap-3">
                {MODULES.filter((m) => m.roles.includes(r.role)).map(({ key, label, Icon }) => (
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
                onClick={() =>
                  navigator.clipboard
                    .writeText(`${window.location.origin}/karta/${r.slug}`)
                    .then(() => setCopied(r.slug))
                    .catch(() => {})
                }
                className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-white/[0.06] text-sm font-semibold text-[#b89a62]"
              >
                <Copy size={15} /> {copied === r.slug ? "Link copiado" : "Copiar link do menu"}
              </button>
            </div>
          ))}

          {isOps && (
            <Link
              href="/control"
              className="flex h-12 items-center justify-center rounded-full bg-[#b89a62] text-sm font-semibold !text-[#080d16]"
            >
              Growy Control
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
            <div className="space-y-3">
              <label className="block">
                <span className="block text-[11px] uppercase tracking-[0.14em] text-white/40">
                  Utilizador
                </span>
                <input
                  required
                  type="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  className="mt-1 h-11 w-full rounded-xl bg-white/[0.06] px-4 text-base outline-none focus:ring-2 focus:ring-[#b89a62]"
                />
              </label>
              <label className="block">
                <span className="block text-[11px] uppercase tracking-[0.14em] text-white/40">
                  Palavra-passe
                </span>
                <input
                  required
                  type="password"
                  autoComplete="current-password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="mt-1 h-11 w-full rounded-xl bg-white/[0.06] px-4 text-base outline-none focus:ring-2 focus:ring-[#b89a62]"
                />
              </label>
            </div>
            <button
              disabled={busy}
              className="mt-4 flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#f3f1eb] text-sm font-semibold !text-[#080d16] active:scale-[0.98] disabled:opacity-60"
            >
              Entrar <ArrowRight size={15} />
            </button>
          </form>

          <button
            onClick={() => request("demo")}
            disabled={busy}
            className="mt-3 h-12 w-full rounded-full bg-white/[0.06] text-sm font-semibold text-[#b89a62]"
          >
            Experimentar a demo
          </button>
        </>
      )}

      <p role="alert" className="mt-4 min-h-6 text-sm text-[#b89a62]">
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
