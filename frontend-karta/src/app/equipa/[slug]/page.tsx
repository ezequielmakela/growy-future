"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, KeyRound, Plus, Trash2 } from "lucide-react";
import { API } from "@/lib/api";
import { authFetch } from "@/lib/session";

type Member = { id: number; username: string; role: "manager" | "kitchen" };

const ROLES = {
  manager: { label: "Gerente", sees: "Menu, clientes, gerência e cozinha. Não vê o lucro." },
  kitchen: { label: "Cozinha", sees: "Só a cozinha e o menu." },
};

const FIELD = "h-12 w-full rounded-2xl bg-[#080d16]/[0.05] px-4 text-base outline-none focus:ring-2 focus:ring-[#b89a62]";

export default function EquipaPage() {
  const { slug } = useParams<{ slug: string }>();
  const [members, setMembers] = useState<Member[] | null>(null);
  const [name, setName] = useState("");
  const [form, setForm] = useState({ username: "", password: "", role: "manager" as Member["role"] });
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!slug) return;
    try {
      const res = await authFetch(`${API}/api/team/${slug}`);
      if (!res.ok) return setError("Só o dono gere a equipa.");
      const data = await res.json();
      setName(data.restaurant);
      setMembers(data.members);
    } catch {
      setError("Sem ligação ao servidor.");
    }
  }, [slug]);

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, [load]);

  const send = async (path: string, method: string, body?: object) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await authFetch(`${API}/api/team/${path}`, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(typeof data.detail === "string" ? data.detail : "Confirma os dados.");
        return false;
      }
      return true;
    } catch {
      setError("Sem ligação ao servidor.");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!(await send(slug, "POST", form))) return;
    setNotice(`Acesso criado. Envia o utilizador "${form.username}" e a palavra-passe a essa pessoa.`);
    setForm({ username: "", password: "", role: "manager" });
    setAdding(false);
    await load();
  };

  const reset = async (m: Member) => {
    const password = prompt(`Nova palavra-passe para ${m.username} (10 ou mais)`);
    if (password && (await send(`member/${m.id}/password`, "POST", { password }))) setNotice("Palavra-passe alterada.");
  };

  const remove = async (m: Member) => {
    if (!confirm(`Retirar o acesso de ${m.username}?`)) return;
    if (await send(`member/${m.id}`, "DELETE")) await load();
  };

  return (
    <main className="min-h-screen bg-[#f3f1eb] px-4 py-6 text-[#080d16]">
      <div className="mx-auto max-w-lg">
        <header className="flex items-center gap-3">
          <Link href="/entrar" aria-label="Voltar" className="flex h-11 w-11 items-center justify-center rounded-full border border-[#080d16]/10 bg-white">
            <ArrowLeft size={18} />
          </Link>
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight">Equipa</h1>
            <p className="truncate text-xs text-[#080d16]/45">{name}</p>
          </div>
        </header>

        <p role="alert" className="mt-4 text-sm text-[#a8473a]">{error}</p>
        {notice && <p role="status" className="rounded-2xl bg-[#17794a]/10 p-4 text-sm text-[#17794a]">{notice}</p>}

        {members && (
          <>
            <ul className="mt-3 divide-y divide-[#080d16]/[0.07] rounded-3xl border border-[#080d16]/[0.08] bg-white px-4">
              {members.map((m) => (
                <li key={m.id} className="flex items-center gap-2 py-3">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{m.username}</span>
                    <span className="text-xs text-[#080d16]/45">{ROLES[m.role].label}</span>
                  </span>
                  <button onClick={() => reset(m)} aria-label={`Nova palavra-passe para ${m.username}`} className="flex h-11 w-11 items-center justify-center text-[#080d16]/45">
                    <KeyRound size={17} />
                  </button>
                  <button onClick={() => remove(m)} aria-label={`Retirar ${m.username}`} className="flex h-11 w-11 items-center justify-center text-[#080d16]/45">
                    <Trash2 size={17} />
                  </button>
                </li>
              ))}
              {!members.length && <li className="py-5 text-sm text-[#080d16]/45">Só tu tens acesso. Cria o do gerente e o da cozinha.</li>}
            </ul>

            {adding ? (
              <form onSubmit={add} className="mt-3 space-y-2 rounded-3xl border border-[#080d16]/[0.08] bg-white p-4">
                <div className="grid grid-cols-2 gap-1 rounded-full bg-[#080d16]/[0.05] p-1">
                  {(["manager", "kitchen"] as const).map((r) => (
                    <button type="button" key={r} aria-pressed={form.role === r} onClick={() => setForm({ ...form, role: r })} className={`h-10 rounded-full text-sm font-semibold ${form.role === r ? "bg-[#080d16] text-white" : "text-[#080d16]/55"}`}>
                      {ROLES[r].label}
                    </button>
                  ))}
                </div>
                <p className="px-1 pb-1 text-xs text-[#080d16]/50">{ROLES[form.role].sees}</p>
                <input required minLength={3} autoCapitalize="none" autoComplete="off" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value.replace(/\s/g, "") })} placeholder="Utilizador" aria-label="Utilizador" className={FIELD} />
                <input required minLength={10} autoCapitalize="none" autoComplete="off" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Palavra-passe (10 ou mais)" aria-label="Palavra-passe" className={FIELD} />
                <button disabled={busy} className="h-12 w-full rounded-full bg-[#080d16] text-sm font-semibold text-white disabled:opacity-50">Criar acesso</button>
              </form>
            ) : (
              <button onClick={() => setAdding(true)} className="mt-3 flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#080d16] text-sm font-semibold text-white">
                <Plus size={16} /> Novo acesso
              </button>
            )}
          </>
        )}
      </div>
    </main>
  );
}
