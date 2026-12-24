"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Copy, MessageCircle } from "lucide-react";
import { API } from "@/lib/api";
import { authFetch } from "@/lib/session";

type Row = { id: number; name: string; slug: string; contact: string; state: "activo" | "pendente" | "suspenso" | "por activar" };
type Invite = { name: string; code: string };

const STATE = {
  "por activar": "bg-[#101b30] text-white",
  activo: "bg-[#17794a]/10 text-[#17794a]",
  pendente: "bg-[#b89a62]/15 text-[#7d6436]",
  suspenso: "bg-[#c2412d]/10 text-[#c2412d]",
};

export default function OpsPage() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [name, setName] = useState("");
  const [invite, setInvite] = useState<Invite | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await authFetch(`${API}/api/ops/restaurants`);
    if (!res.ok) return setError("Só a equipa Growy entra aqui.");
    setRows(await res.json());
  }, []);

  useEffect(() => {
    const t = setTimeout(() => load().catch(() => setError("Sem ligação ao servidor.")), 0);
    return () => clearTimeout(t);
  }, [load]);

  const send = async (path: string, method: string, body?: object) => {
    setBusy(true);
    setError("");
    try {
      const res = await authFetch(`${API}/api/ops/${path}`, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      if (data.code) {
        setInvite(data);
        setCopied(false);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
      await load();
      return true;
    } catch {
      setError("Não foi possível. Tenta de novo.");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const link = invite && typeof window !== "undefined" ? `${window.location.origin}/ativar#${invite.code}` : "";
  const message = invite
    ? `Olá! O ${invite.name} já está no Growy OS. Abre este link e escolhe a tua palavra-passe (só tu a sabes):\n${link}\nO link é válido por 7 dias.`
    : "";

  // quem não é da Growy não vê nada do painel
  if (!rows) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#f7f6f2] px-6 text-center text-[#101b30]">
        <p className="text-sm">{error || "A carregar..."}</p>
        {error && <Link href="/entrar" className="text-sm font-semibold">Voltar</Link>}
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f7f6f2] px-4 pt-5 pb-16 text-[#101b30]">
      <div className="mx-auto max-w-lg">
        <header className="flex items-center gap-3">
          <Link href="/entrar" aria-label="Voltar" className="flex h-11 w-11 items-center justify-center rounded-full border border-[#101b30]/10 bg-white">
            <ArrowLeft size={18} />
          </Link>
          <h1 className="font-display text-2xl font-semibold tracking-tight">Restaurantes</h1>
        </header>

        <p role="alert" className="min-h-6 py-2 text-sm text-[#c2412d]">{error}</p>

        {invite && (
          <section className="mb-4 rounded-3xl bg-[#101b30] p-5 text-[#f3f1eb]">
            <h2 className="font-semibold">Link de {invite.name}</h2>
            <p className="mt-2 break-all text-xs text-white/50">{link}</p>
            <div className="mt-4 flex gap-2">
              <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer" className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#f3f1eb] text-sm font-semibold !text-[#101b30]">
                <MessageCircle size={16} /> Enviar no WhatsApp
              </a>
              <button onClick={() => navigator.clipboard.writeText(message).then(() => setCopied(true)).catch(() => setError("Copia o link à mão."))} aria-label="Copiar mensagem" className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10">
                {copied ? <Check size={18} /> : <Copy size={18} />}
              </button>
            </div>
          </section>
        )}

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (await send("restaurants", "POST", { name: name.trim() })) setName("");
          }}
          className="flex gap-2"
        >
          <input required minLength={2} maxLength={80} value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome do restaurante" aria-label="Nome do restaurante" className="h-12 min-w-0 flex-1 rounded-full border border-[#101b30]/10 bg-white px-5 text-base" />
          <button disabled={busy} className="h-12 rounded-full bg-[#101b30] px-6 text-sm font-semibold text-white disabled:opacity-50">Criar</button>
        </form>

        <ul className="mt-6 space-y-2">
          {rows?.map((r) => (
            <li key={r.id} className="rounded-3xl border border-[#101b30]/[0.08] bg-white p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="min-w-0 truncate font-semibold">{r.name}</p>
                <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${STATE[r.state]}`}>{r.state}</span>
              </div>
              {r.state === "por activar" ? (
                <div className="mt-3 flex items-center gap-4 text-sm font-semibold">
                  <button disabled={busy} onClick={() => confirm(`O pagamento do ${r.name} já entrou na conta?`) && send(`restaurants/${r.id}/approve`, "POST")} className="h-11 rounded-full bg-[#101b30] px-5 text-white">Activar</button>
                  {r.contact && <a href={`https://wa.me/${r.contact.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className="py-2">WhatsApp</a>}
                  <button disabled={busy} onClick={() => confirm(`Apagar o registo de ${r.name}?`) && send(`restaurants/${r.id}`, "DELETE")} className="ml-auto py-2 text-[#c2412d]">Recusar</button>
                </div>
              ) : (
              <div className="mt-3 flex gap-4 text-sm font-semibold">
                {r.state !== "suspenso" && (
                  <button disabled={busy} onClick={() => (r.state === "pendente" || confirm("Enviar link para mudar a palavra-passe do dono?")) && send(`restaurants/${r.id}/link`, "POST")} className="py-2">
                    {r.state === "pendente" ? "Novo link" : "Nova palavra-passe"}
                  </button>
                )}
                <button
                  disabled={busy}
                  onClick={() => confirm(r.state === "suspenso" ? `Reactivar ${r.name}?` : `Suspender ${r.name}? O menu deixa de funcionar.`) && send(`restaurants/${r.id}`, "PATCH", { active: r.state === "suspenso" })}
                  className="py-2 text-[#101b30]/45"
                >
                  {r.state === "suspenso" ? "Reactivar" : "Suspender"}
                </button>
              </div>
              )}
            </li>
          ))}
        </ul>
        {rows?.length === 0 && <p className="py-10 text-center text-sm text-[#101b30]/45">Cria o primeiro restaurante.</p>}
      </div>
    </main>
  );
}
