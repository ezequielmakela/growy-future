"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { AuthShell } from "@/components/AuthShell";
import { API } from "@/lib/api";
import { setCsrf } from "@/lib/session";

type Invite = { restaurant: string; username: string | null };

async function post(path: string, body: object) {
  const res = await fetch(`${API}/api/auth/activation/${path}`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 429) throw new Error("Muitas tentativas. Espera um minuto.");
  if (!res.ok) throw new Error(data.detail && typeof data.detail === "string" ? data.detail : "Confirma os dados.");
  return data;
}

export default function AtivarPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [invite, setInvite] = useState<Invite | null>(null);
  const [form, setForm] = useState({ username: "", password: "" });
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // o código vem depois do #, por isso não fica nos registos do servidor
  useEffect(() => {
    const t = setTimeout(() => {
      const value = window.location.hash.slice(1);
      setCode(value);
      if (!value) return setError("Abre o link que a Growy te enviou.");
      post("check", { code: value })
        .then(setInvite)
        .catch((e: Error) => setError(e.message));
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const data = await post("redeem", { code, ...form });
      setCsrf(data.csrf);
      // conta nova segue para os primeiros passos
      const mine = data.restaurants?.find((r: { role: string }) => r.role === "owner");
      router.push(!invite?.username && mine ? `/comecar/${mine.slug}` : "/entrar");
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  const field = "h-14 w-full rounded-2xl border border-white/10 bg-[#0a1120] px-5 text-base outline-none focus:border-[#b89a62]";

  return (
    <AuthShell headline="O teu restaurante," accent="a tua chave." points={["Escolhe a palavra-passe", "Só tu a sabes", "Entra e começa"]}>
      <h1 className="text-3xl font-semibold tracking-[-0.03em]">{invite ? invite.restaurant : "Primeiro acesso"}</h1>

      {invite && (
        <form onSubmit={submit} className="mt-8 space-y-3">
          {invite.username ? (
            <p className="text-sm text-white/55">
              Nova palavra-passe para <strong className="text-white">{invite.username}</strong>.
            </p>
          ) : (
            <input required autoCapitalize="none" autoComplete="username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value.replace(/\s/g, "") })} placeholder="Escolhe um utilizador" aria-label="Utilizador" className={field} />
          )}
          <input required minLength={10} type={show ? "text" : "password"} autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Palavra-passe (10 ou mais)" aria-label="Palavra-passe" className={field} />
          <label className="flex items-center gap-2 px-1 py-1 text-sm text-white/50">
            <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} className="h-4 w-4 accent-[#b89a62]" />
            Mostrar palavra-passe
          </label>
          <button disabled={busy} className="flex h-14 w-full items-center justify-center gap-2 rounded-full bg-[#f3f1eb] text-sm font-semibold !text-[#080d16] active:scale-[0.98] disabled:opacity-60">
            Entrar no meu restaurante <ArrowRight size={15} />
          </button>
        </form>
      )}

      <p role="alert" className="mt-4 min-h-6 text-sm text-[#b89a62]">{error}</p>
      {!invite && error && (
        <Link href="/entrar" className="text-sm text-white/50 underline">Já tenho conta</Link>
      )}
    </AuthShell>
  );
}
