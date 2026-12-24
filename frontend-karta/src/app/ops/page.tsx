"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plus, Send } from "lucide-react";
import { API } from "@/lib/api";
import { authFetch } from "@/lib/session";

interface Row {
  slug: string;
  name: string;
  is_active: boolean;
  is_demo: boolean;
  paid_at: string | null;
}

export default function OpsPage() {
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [denied, setDenied] = useState(false);
  const [form, setForm] = useState({ name: "", slug: "", whatsapp: "" });
  const [created, setCreated] = useState<{ slug: string; code: string } | null>(null);

  const load = async () => {
    const res = await authFetch("/api/ops/restaurants");
    if (res.status === 403 || res.status === 401) {
      setDenied(true);
      setLoading(false);
      return;
    }
    if (res.ok) setRows(await res.json());
    setLoading(false);
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch("/api/ops/restaurants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (!res.ok) return;
    const r = await res.json();
    const act = await authFetch(`/api/ops/restaurants/${r.slug}/activation`, { method: "POST" });
    const { code } = await act.json();
    setCreated({ slug: r.slug, code });
    setForm({ name: "", slug: "", whatsapp: "" });
    await load();
  };

  const toggle = async (slug: string, is_active: boolean) => {
    await authFetch(`/api/ops/restaurants/${slug}/active`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active }),
    });
    await load();
  };

  const newLink = async (slug: string) => {
    const act = await authFetch(`/api/ops/restaurants/${slug}/activation`, { method: "POST" });
    if (!act.ok) return;
    const { code } = await act.json();
    setCreated({ slug, code });
  };

  const wa = (slug: string, code: string) => {
    const url = `${window.location.origin}/ativar#${code}`;
    const text = `Olá! O teu restaurante já está no Growy OS. Abre este link e escolhe a tua palavra-passe (só tu a sabes): ${url}`;
    return `https://wa.me/?text=${encodeURIComponent(text)}`;
  };

  if (denied) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#050912] px-4 text-[#f3f1eb]">
        <div className="text-center">
          <h1 className="font-display text-2xl font-semibold">Só a equipa Growy entra aqui.</h1>
          <Link href="/entrar" className="mt-4 inline-flex text-sm text-[#b89a62] underline">
            Voltar ao entrar
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#050912] px-4 py-10 text-[#f3f1eb] sm:px-6">
      <div className="mx-auto max-w-4xl">
        <Link href="/entrar" className="inline-flex items-center gap-1.5 text-xs text-[#858b94] hover:text-[#f3f1eb]">
          <ArrowLeft size={14} /> Voltar
        </Link>

        <h1 className="mt-6 font-display text-3xl font-semibold">Growy Ops</h1>
        <p className="mt-1 text-sm text-[#858b94]">Painel interno · confirmar pagamento e ativar contas.</p>

        <form onSubmit={create} className="mt-8 grid gap-3 rounded-2xl border border-white/[0.08] bg-[#0a1120] p-5 sm:grid-cols-[1fr_1fr_auto]">
          <input required placeholder="Nome do restaurante" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="h-11 rounded-xl border border-white/[0.12] bg-[#050912] px-4 text-sm outline-none focus:border-[#b89a62]" />
          <input required placeholder="slug-do-restaurante" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className="h-11 rounded-xl border border-white/[0.12] bg-[#050912] px-4 text-sm outline-none focus:border-[#b89a62]" />
          <button type="submit" className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#b89a62] px-5 text-sm font-semibold text-[#101b30]">
            <Plus size={15} /> Criar
          </button>
        </form>

        {created && (
          <div className="mt-4 rounded-2xl border border-[#b89a62]/30 bg-[#b89a62]/10 p-4 text-sm">
            <p className="font-semibold">Link de ativação · {created.slug}</p>
            <p className="mt-1 break-all font-mono-tech text-xs text-[#f3f1eb]/80">
              {`${typeof window !== "undefined" ? window.location.origin : ""}/ativar#${created.code}`}
            </p>
            <a href={wa(created.slug, created.code)} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-2 rounded-full bg-[#b89a62] px-4 py-2 text-xs font-semibold text-[#101b30]">
              <Send size={13} /> Enviar no WhatsApp
            </a>
          </div>
        )}

        <div className="mt-8">
          {loading ? (
            <p className="text-sm text-[#858b94]">A carregar...</p>
          ) : (
            <ul className="divide-y divide-white/[0.06] rounded-2xl border border-white/[0.08] bg-[#0a1120]">
              {rows.map((r) => (
                <li key={r.slug} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-medium">{r.name}</p>
                    <p className="font-mono-tech text-[11px] text-[#858b94]">
                      {r.slug} · {r.is_demo ? "demo" : r.is_active ? "ativo" : "pendente"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {!r.is_demo && (
                      <button
                        onClick={() => toggle(r.slug, !r.is_active)}
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                          r.is_active ? "bg-white/[0.06] text-[#f3f1eb]" : "bg-[#5a9e77] text-[#06130c]"
                        }`}
                      >
                        {r.is_active ? "Suspender" : "Ativar"}
                      </button>
                    )}
                    <button
                      onClick={() => newLink(r.slug)}
                      className="rounded-full border border-white/[0.12] px-3 py-1.5 text-xs text-[#f3f1eb]"
                    >
                      Novo link
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </main>
  );
}
