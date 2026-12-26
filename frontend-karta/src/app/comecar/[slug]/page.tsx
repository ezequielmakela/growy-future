"use client";

import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Camera, Check, Printer } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Art, type ArtName } from "@/components/growy/art";
import { FloatingInput } from "@/components/ui/floating-input";
import { NewtonsCradle } from "@/components/ui/newtons-cradle";
import { API } from "@/lib/api";
import { authFetch } from "@/lib/session";
import "@/app/control/_control/theme.css";

type Setup = { name: string; logo: boolean; dishes: number; demo: boolean };

const GOAL = 3;
const EMPTY = { name: "", price: "", cost: "" };
const IMAGES = "image/png,image/jpeg,image/webp";
const EASE = [0.32, 0.72, 0, 1] as const;
const PILL = "flex h-[52px] w-full items-center justify-center gap-2 rounded-full text-[14px] font-medium transition-[transform,opacity,background-color] duration-300 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40";
const MAIN = `${PILL} bg-(--strong) text-(--on-strong)`;
const GHOST = `${PILL} bg-(--soft) text-(--ink)`;

function Head({ art, title, children }: { art: ArtName; title: string; children: ReactNode }) {
  return (
    <header className="text-center">
      <Art name={art} size={112} className="mx-auto print:hidden" />
      <h1 className="mt-2 text-[24px] font-semibold tracking-[-0.03em]">{title}</h1>
      <p className="mt-1.5 text-[14px] text-(--muted) print:text-black">{children}</p>
    </header>
  );
}

export default function ComecarPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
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

  const json = (method: string, body: object): RequestInit => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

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

  const saveDish = (e: FormEvent) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    run(async () => {
      const categories: { id: number }[] = await call(`${slug}/categories`, { method: "GET" });
      const category_id = categories[0]?.id ?? (await call(`${slug}/categories`, json("POST", { name: "Estrelas", sort_order: 1 }))).id;
      const image_url = photo ? await upload(photo) : null;
      await call(`${slug}/products`, json("POST", { category_id, name: dish.name.trim(), price: Number(dish.price), cost_price: Number(dish.cost) || 0, image_url, is_star: true }));
      setDish(EMPTY);
      setPhoto(null);
      form.reset();
      const d = await refresh();
      if (d.dishes >= GOAL) setStep(2);
    });
  };

  const menuUrl = typeof window !== "undefined" ? `${window.location.origin}/karta/${slug}` : "";

  if (!setup)
    return (
      <main data-gc="dark" className="gc-root flex min-h-dvh flex-col items-center justify-center gap-4 bg-(--shell) px-6 text-center text-(--ink)">
        {error ? (
          <>
            <p role="alert" className="text-[14px]">{error}</p>
            <Link href="/entrar" className="text-[13px] underline underline-offset-4">Voltar ao login</Link>
          </>
        ) : (
          <NewtonsCradle color="var(--ink)" label="A preparar" />
        )}
      </main>
    );

  return (
    <main data-gc="dark" className="gc-root relative isolate flex min-h-dvh flex-col bg-(--shell) px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 text-(--ink) [--fi-surface:var(--shell)] print:bg-white print:text-black">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-64 bg-[radial-gradient(color-mix(in_srgb,var(--ink)_14%,transparent)_1px,transparent_1px)] [background-size:10px_10px] [mask-image:linear-gradient(to_top,black,transparent)] print:hidden" />

      {/* progresso: o passo actual é a barra comprida */}
      <nav aria-label="Passos" className="flex justify-center gap-1.5 print:hidden">
        {["Logótipo", "Pratos", "QR"].map((label, i) => (
          <button key={label} type="button" onClick={() => setStep(i)} aria-label={`Passo ${i + 1}: ${label}`} aria-current={step === i ? "step" : undefined} className="flex h-6 items-center">
            <span className={`h-1.5 rounded-full transition-all duration-500 ${i === step ? "w-7 bg-(--strong)" : "w-1.5 bg-(--line)"}`} />
          </button>
        ))}
      </nav>

      <div className="mx-auto flex w-full max-w-[440px] flex-1 flex-col pt-4">
        <AnimatePresence mode="wait" initial={false}>
          <motion.section key={step} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.3, ease: EASE }} className="flex-1 pb-8">
            {step === 0 && (
              <>
                <Head art="store" title={`Olá, ${setup.name}`}>Envia o teu logótipo. Fica no topo do menu.</Head>
                <label className="mt-8 flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border border-(--line) py-10 transition-colors hover:bg-(--soft) focus-within:border-(--muted)">
                  {busy ? <NewtonsCradle color="var(--ink)" size={32} label="A enviar" /> : setup.logo ? <Check size={26} strokeWidth={1.6} /> : <Camera size={26} strokeWidth={1.6} />}
                  <span className="text-[14px] font-medium">{setup.logo ? "Trocar imagem" : "Escolher imagem"}</span>
                  <span className="text-[12px] text-(--muted)">PNG, JPG ou WEBP</span>
                  <input type="file" accept={IMAGES} disabled={busy} className="sr-only" onChange={(e) => e.target.files?.[0] && saveLogo(e.target.files[0])} />
                </label>
              </>
            )}

            {step === 1 && (
              <>
                <Head art="dish" title="Os pratos estrela">Os que mais queres vender.</Head>
                <div className="mt-6 grid grid-cols-3 gap-2" aria-label={`${setup.dishes} de ${GOAL} pratos`}>
                  {Array.from({ length: GOAL }, (_, i) => (
                    <span key={i} className={`flex h-11 items-center justify-center rounded-xl border text-[13px] font-medium transition-colors duration-500 ${i < setup.dishes ? "border-(--strong) bg-(--soft)" : "border-(--line) text-(--muted)"}`}>
                      {i < setup.dishes ? <Check size={16} /> : `Prato ${i + 1}`}
                    </span>
                  ))}
                </div>
                <form onSubmit={saveDish} className="mt-6 space-y-5">
                  <FloatingInput label="Nome do prato" required maxLength={255} value={dish.name} onChange={(e) => setDish({ ...dish, name: e.target.value })} />
                  <div className="grid grid-cols-2 gap-3">
                    <FloatingInput label="Preço (Kz)" required type="number" min="1" inputMode="numeric" value={dish.price} onChange={(e) => setDish({ ...dish, price: e.target.value })} />
                    <FloatingInput label="Custo (Kz)" type="number" min="0" inputMode="numeric" value={dish.cost} onChange={(e) => setDish({ ...dish, cost: e.target.value })} />
                  </div>
                  <p className="text-[12px] leading-relaxed text-(--muted)">O custo é quanto gastas para fazer o prato. Só tu e o gerente o vêem.</p>
                  <label className="flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-(--line) text-[13px] hover:bg-(--soft) focus-within:border-(--muted)">
                    <Camera size={16} strokeWidth={1.6} />
                    <span className="max-w-64 truncate">{photo ? photo.name : "Juntar fotografia"}</span>
                    <input type="file" accept={IMAGES} className="sr-only" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
                  </label>
                  <button disabled={busy} className={`${PILL} border border-(--strong)`}>{busy ? "A guardar..." : "Guardar prato"}</button>
                </form>
              </>
            )}

            {step === 2 && (
              <div className="text-center">
                <Head art="qr" title={setup.name}>Aponta a câmara e faz o teu pedido.</Head>
                <div className="mx-auto mt-6 w-fit rounded-3xl bg-[#f3f1eb] p-5 print:bg-white">
                  <QRCodeSVG value={menuUrl} size={210} marginSize={0} bgColor="transparent" fgColor="#17181c" />
                </div>
                <div className="mt-5 flex justify-center gap-5 text-[13px] print:hidden">
                  <button type="button" onClick={() => window.print()} className="flex items-center gap-1.5 underline-offset-4 hover:underline"><Printer size={15} /> Imprimir o QR</button>
                  <a href={`/karta/${slug}`} target="_blank" rel="noreferrer" className="underline-offset-4 hover:underline">Ver o meu menu</a>
                </div>
              </div>
            )}
          </motion.section>
        </AnimatePresence>

        <footer className="print:hidden">
          <p role="alert" className="mb-2 text-center text-[13px] empty:hidden">{error}</p>
          <div className="flex gap-3">
            {step > 0 && (
              <button type="button" onClick={() => setStep(step - 1)} className={GHOST}>
                <ArrowLeft size={16} /> Voltar
              </button>
            )}
            {step === 0 && (
              <button type="button" onClick={() => setStep(1)} className={setup.logo ? MAIN : GHOST}>
                {setup.logo ? "Continuar" : "Ainda não tenho"} <ArrowRight size={16} />
              </button>
            )}
            {step === 1 && (
              <button type="button" onClick={() => setStep(2)} className={setup.dishes >= GOAL ? MAIN : GHOST}>
                Continuar <ArrowRight size={16} />
              </button>
            )}
            {step === 2 && (
              <button type="button" onClick={() => router.push("/entrar")} className={MAIN}>
                Concluir <ArrowRight size={16} />
              </button>
            )}
          </div>
          {step < 2 && <Link href="/entrar" className="mt-3 block text-center text-[12px] text-(--muted) underline-offset-4 hover:underline">Fazer depois</Link>}
        </footer>
      </div>
    </main>
  );
}
