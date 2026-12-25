"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Camera, Check, Printer } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { API } from "@/lib/api";
import { authFetch } from "@/lib/session";

type Setup = { name: string; logo: boolean; dishes: number; demo: boolean };

const GOAL = 3;
const FIELD = "h-12 w-full rounded-2xl bg-white/[0.06] px-4 text-base outline-none focus:ring-2 focus:ring-[#b89a62]";
const EMPTY = { name: "", price: "", cost: "" };

export default function ComecarPage() {
  const { slug } = useParams<{ slug: string }>();
  const [setup, setSetup] = useState<Setup | null>(null);
  const [step, setStep] = useState(0);
  const [dish, setDish] = useState(EMPTY);
  const [photo, setPhoto] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const res = await authFetch(`${API}/api/admin/${slug}/setup`);
    if (!res.ok) throw new Error("Sem acesso a este restaurante.");
    const data: Setup = await res.json();
    setSetup(data);
    return data;
  }, [slug]);

  useEffect(() => {
    if (!slug) return;
    const t = setTimeout(() => {
      // retoma onde o dono ficou
      refresh()
        .then((d) => setStep(!d.logo ? 0 : d.dishes < GOAL ? 1 : 2))
        .catch((e: Error) => setError(e.message));
    }, 0);
    return () => clearTimeout(t);
  }, [slug, refresh]);

  const call = async (path: string, init: RequestInit) => {
    const res = await authFetch(`${API}/api/admin/${path}`, init);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(typeof data.detail === "string" ? data.detail : "Não foi possível guardar.");
    return data;
  };

  const json = (method: string, body: object): RequestInit => ({
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const upload = async (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    return (await call(`${slug}/upload-image`, { method: "POST", body: fd })).url as string;
  };

  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await task();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const saveLogo = (file: File) =>
    run(async () => {
      const url = await upload(file);
      await call(`${slug}/branding`, json("PATCH", { logo_url: url }));
      await refresh();
      setStep(1);
    });

  const saveDish = (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    run(async () => {
      const categories: { id: number }[] = await call(`${slug}/categories`, { method: "GET" });
      const category_id = categories[0]?.id ?? (await call(`${slug}/categories`, json("POST", { name: "Estrelas", sort_order: 1 }))).id;
      const image_url = photo ? await upload(photo) : null;
      await call(
        `${slug}/products`,
        json("POST", {
          category_id,
          name: dish.name.trim(),
          price: Number(dish.price),
          cost_price: Number(dish.cost) || 0,
          image_url,
          is_star: true,
        }),
      );
      setDish(EMPTY);
      setPhoto(null);
      form.reset();
      const d = await refresh();
      if (d.dishes >= GOAL) setStep(2);
    });
  };

  const done = setup ? [setup.logo, setup.dishes >= GOAL] : [false, false];
  const menuUrl = typeof window !== "undefined" ? `${window.location.origin}/karta/${slug}` : "";

  return (
    <main className="min-h-screen bg-[#080d16] px-5 py-6 text-[#f3f1eb] print:bg-white print:text-black">
      <div className="mx-auto max-w-sm">
        {!setup ? (
          <p role="status" className="pt-24 text-center text-sm text-white/50">{error || "A preparar..."}</p>
        ) : (
          <>
            <div className="print:hidden">
              <div className="flex items-center justify-between text-sm text-white/45">
                <span className="truncate">{setup.name}</span>
                <Link href="/entrar" className="shrink-0 underline">Fazer depois</Link>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-1.5">
                {["Logótipo", `${GOAL} pratos`, "QR"].map((label, i) => (
                  <button key={label} onClick={() => setStep(i)} aria-current={step === i} className="text-left">
                    <span className={`block h-1 rounded-full ${i === step || done[i] ? "bg-[#b89a62]" : "bg-white/10"}`} />
                    <span className={`mt-2 flex items-center gap-1 text-xs ${i === step ? "text-white" : "text-white/40"}`}>
                      {done[i] && <Check size={12} />} {label}
                    </span>
                  </button>
                ))}
              </div>
              <p role="alert" className="mt-3 min-h-5 text-sm text-[#b89a62]">{error}</p>
            </div>

            {step === 0 && (
              <section className="mt-4">
                <h1 className="text-3xl font-semibold tracking-tight">O teu logótipo</h1>
                <p className="mt-2 text-white/50">Fica no topo do menu.</p>
                <label className="mt-6 flex aspect-square cursor-pointer flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-white/15 bg-white/[0.03]">
                  <Camera size={28} strokeWidth={1.4} className="text-[#b89a62]" />
                  <span className="text-sm font-semibold">{busy ? "A enviar..." : setup.logo ? "Trocar imagem" : "Escolher imagem"}</span>
                  <input type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} className="sr-only" onChange={(e) => e.target.files?.[0] && saveLogo(e.target.files[0])} />
                </label>
                <button onClick={() => setStep(1)} className="mt-3 h-12 w-full text-sm text-white/50">Ainda não tenho</button>
              </section>
            )}

            {step === 1 && (
              <section className="mt-4">
                <h1 className="text-3xl font-semibold tracking-tight">Os pratos estrela</h1>
                <p className="mt-2 text-white/50">{setup.dishes} de {GOAL}. Os que mais queres vender.</p>
                <form onSubmit={saveDish} className="mt-6 space-y-2">
                  <label className="flex h-24 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-white/15 text-sm">
                    <Camera size={18} className="text-[#b89a62]" />
                    <span className="max-w-56 truncate">{photo ? photo.name : "Foto do prato"}</span>
                    <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
                  </label>
                  <input required maxLength={255} value={dish.name} onChange={(e) => setDish({ ...dish, name: e.target.value })} placeholder="Nome do prato" aria-label="Nome do prato" className={FIELD} />
                  <div className="grid grid-cols-2 gap-2">
                    <input required type="number" min="1" inputMode="numeric" value={dish.price} onChange={(e) => setDish({ ...dish, price: e.target.value })} placeholder="Preço (Kz)" aria-label="Preço em kwanzas" className={FIELD} />
                    <input type="number" min="0" inputMode="numeric" value={dish.cost} onChange={(e) => setDish({ ...dish, cost: e.target.value })} placeholder="Custo (Kz)" aria-label="Quanto te custa fazer, em kwanzas" className={FIELD} />
                  </div>
                  <p className="px-1 text-xs text-white/40">O custo é quanto gastas para fazer o prato. Só tu e o gerente o vêem, e é com ele que se calcula o lucro.</p>
                  <button disabled={busy} className="flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#f3f1eb] text-sm font-semibold !text-[#080d16] disabled:opacity-60">
                    {busy ? "A guardar..." : "Guardar prato"}
                  </button>
                </form>
                <button onClick={() => setStep(2)} className="mt-2 h-12 w-full text-sm text-white/50">Continuar mais tarde</button>
              </section>
            )}

            {step === 2 && (
              <section className="mt-4 text-center">
                <h1 className="text-3xl font-semibold tracking-tight print:text-4xl">{setup.name}</h1>
                <p className="mt-2 text-white/50 print:text-black">Aponta a câmara e faz o teu pedido</p>
                <div className="mx-auto mt-6 w-fit rounded-3xl bg-white p-5">
                  <QRCodeSVG value={menuUrl} size={220} marginSize={0} />
                </div>
                <div className="mt-6 space-y-2 print:hidden">
                  <button onClick={() => window.print()} className="flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#f3f1eb] text-sm font-semibold !text-[#080d16]">
                    <Printer size={16} /> Imprimir o QR
                  </button>
                  <a href={`/karta/${slug}`} target="_blank" rel="noreferrer" className="flex h-12 items-center justify-center rounded-full bg-white/[0.06] text-sm font-semibold">Ver o meu menu</a>
                  <Link href="/entrar" className="flex h-12 items-center justify-center gap-2 text-sm font-semibold text-[#b89a62]">
                    Está pronto <ArrowRight size={15} />
                  </Link>
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </main>
  );
}
