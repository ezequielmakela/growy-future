"use client";

import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Camera, Check, Printer } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { FloatingInput } from "@/components/ui/floating-input";
import { NewtonsCradle } from "@/components/ui/newtons-cradle";
import { API, mediaUrl } from "@/lib/api";
import { authFetch } from "@/lib/session";
import "@/app/control/_control/theme.css";

type Setup = { name: string; logo: boolean; dishes: number; demo: boolean };

const GOAL = 3;
const EMPTY = { name: "", price: "", cost: "" };
const IMAGES = "image/png,image/jpeg,image/webp";
const EASE = [0.32, 0.72, 0, 1] as const;
const STEPS = ["Boas-vindas", "Logótipo", "Pratos", "Mesas", "Equipa", "No ar"];
const BUTTON = "flex h-[52px] w-full items-center justify-center gap-2 rounded-full text-[14px] font-medium transition-[transform,opacity] duration-300 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40";
const MAIN = `${BUTTON} bg-(--strong) text-(--on-strong)`;
const LINE = `${BUTTON} border border-(--line) text-(--ink)`;

/* uma pergunta por ecrã */
function Head({ title, children }: { title: string; children: ReactNode }) {
  return (
    <header className="print:hidden">
      <h1 className="text-[30px] font-semibold leading-[1.1] tracking-[-0.04em]">{title}</h1>
      <p className="mt-3 text-[14px] leading-relaxed text-(--muted)">{children}</p>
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
  const [logo, setLogo] = useState("");
  const [tables, setTables] = useState(8);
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
      /* quem já começou retoma onde ficou */
      refresh()
        .then((d) => setStep(d.dishes >= GOAL ? 3 : d.dishes > 0 ? 2 : d.logo ? 2 : 0))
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
  const go = (n: number) => {
    setError("");
    setStep(n);
  };

  const saveLogo = (file: File) =>
    run(async () => {
      const url = await upload(file);
      await call(`${slug}/branding`, json("PATCH", { logo_url: url }));
      setLogo(url);
      await refresh();
    });

  const saveDish = (e: FormEvent) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    void run(async () => {
      const categories: { id: number }[] = await call(`${slug}/categories`, { method: "GET" });
      const category_id = categories[0]?.id ?? (await call(`${slug}/categories`, json("POST", { name: "Favoritos", sort_order: 1 }))).id;
      const image_url = photo ? await upload(photo) : null;
      await call(`${slug}/products`, json("POST", { category_id, name: dish.name.trim(), price: Number(dish.price), cost_price: Number(dish.cost) || 0, image_url, is_star: true }));
      setDish(EMPTY);
      setPhoto(null);
      form.reset();
      const d = await refresh();
      if (d.dishes >= GOAL) go(3);
    });
  };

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

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const margin = Number(dish.price) > 0 && Number(dish.cost) > 0 ? Number(dish.price) - Number(dish.cost) : null;

  return (
    <main data-gc="dark" className="gc-root flex min-h-dvh flex-col bg-(--shell) px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-5 text-(--ink) [--fi-surface:var(--shell)] print:bg-white print:text-black">
      <div className="mx-auto flex w-full max-w-[440px] flex-1 flex-col">
        <div className="flex h-10 items-center gap-3 print:hidden">
          <button type="button" onClick={() => go(step - 1)} disabled={step === 0} aria-label="Voltar" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-(--line) disabled:invisible">
            <ArrowLeft size={16} />
          </button>
          <div role="progressbar" aria-label={`Passo ${step + 1} de ${STEPS.length}: ${STEPS[step]}`} aria-valuenow={step + 1} aria-valuemin={1} aria-valuemax={STEPS.length} className="flex flex-1 gap-1">
            {STEPS.map((s, i) => (
              <span key={s} className={`h-[3px] flex-1 rounded-full transition-colors duration-500 ${i <= step ? "bg-(--strong)" : "bg-(--line)"}`} />
            ))}
          </div>
          <span className="w-10 text-right text-[12px] tabular-nums text-(--muted)">{step + 1}/{STEPS.length}</span>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.section key={step} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35, ease: EASE }} className="flex flex-1 flex-col pt-10">
            {step === 0 && (
              <>
                <Head title={`Bem-vindo, ${setup.name}`}>O teu acesso está activo. Em poucos minutos o teu menu fica no ar.</Head>
                <ol className="mt-8 divide-y divide-(--line) border-y border-(--line)">
                  {["O teu logótipo", "Três pratos que queres vender", "O QR das mesas", "A tua equipa"].map((t, i) => (
                    <li key={t} className="flex items-center gap-4 py-4 text-[14px]">
                      <span className="text-[12px] tabular-nums text-(--muted)">{i + 1}</span>
                      {t}
                    </li>
                  ))}
                </ol>
                <div className="mt-auto pt-8">
                  <button type="button" onClick={() => go(1)} className={MAIN}>Começar</button>
                </div>
              </>
            )}

            {step === 1 && (
              <>
                <Head title="O teu logótipo">É a primeira coisa que o cliente vê no menu.</Head>
                <label className="mt-8 flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border border-(--line) py-12 transition-colors hover:bg-(--soft) focus-within:border-(--muted)">
                  {busy ? (
                    <NewtonsCradle color="var(--ink)" size={32} label="A enviar" />
                  ) : logo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={mediaUrl(logo)} alt="O teu logótipo" className="h-20 w-20 rounded-full object-cover" />
                  ) : setup.logo ? (
                    <Check size={26} strokeWidth={1.6} />
                  ) : (
                    <Camera size={26} strokeWidth={1.6} />
                  )}
                  <span className="text-[14px] font-medium">{setup.logo ? "Trocar imagem" : "Escolher imagem"}</span>
                  <input type="file" accept={IMAGES} disabled={busy} className="sr-only" onChange={(e) => e.target.files?.[0] && saveLogo(e.target.files[0])} />
                </label>
                <div className="mt-auto pt-8">
                  <button type="button" onClick={() => go(2)} className={setup.logo ? MAIN : LINE}>{setup.logo ? "Continuar" : "Ainda não tenho"}</button>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <Head title={setup.dishes >= GOAL ? "Pratos guardados" : `Prato ${setup.dishes + 1} de ${GOAL}`}>Os que mais queres vender. Vão aparecer em destaque no menu.</Head>
                {setup.dishes < GOAL && (
                  <form onSubmit={saveDish} className="mt-8 space-y-5">
                    <FloatingInput label="Nome do prato" required maxLength={255} value={dish.name} onChange={(e) => setDish({ ...dish, name: e.target.value })} />
                    <div className="grid grid-cols-2 gap-3">
                      <FloatingInput label="Preço (Kz)" required type="number" min="1" inputMode="numeric" value={dish.price} onChange={(e) => setDish({ ...dish, price: e.target.value })} />
                      <FloatingInput label="Custo (Kz)" type="number" min="0" inputMode="numeric" value={dish.cost} onChange={(e) => setDish({ ...dish, cost: e.target.value })} />
                    </div>
                    <p className="text-[12px] text-(--muted)">{margin === null ? "O custo é quanto gastas para fazer o prato. O cliente nunca o vê." : `Sobram ${margin.toLocaleString("pt-AO")} Kz em cada venda deste prato.`}</p>
                    <label className="flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-(--line) text-[13px] hover:bg-(--soft) focus-within:border-(--muted)">
                      <Camera size={16} strokeWidth={1.6} />
                      <span className="max-w-64 truncate">{photo ? photo.name : "Juntar fotografia"}</span>
                      <input type="file" accept={IMAGES} className="sr-only" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
                    </label>
                    <button disabled={busy} className={MAIN}>{busy ? "A guardar..." : "Guardar prato"}</button>
                  </form>
                )}
                <div className="mt-auto pt-4">
                  <button type="button" onClick={() => go(3)} className={setup.dishes >= GOAL ? MAIN : "w-full py-3 text-[13px] text-(--muted)"}>{setup.dishes >= GOAL ? "Continuar" : "Fazer depois"}</button>
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <Head title="O QR das mesas">Um código por mesa. O pedido chega à cozinha já com o número.</Head>
                <div className="mt-8 flex items-center justify-between rounded-2xl border border-(--line) p-2 pl-5 print:hidden">
                  <span className="text-[14px]">Quantas mesas?</span>
                  <div className="flex items-center">
                    <button type="button" aria-label="Menos uma mesa" onClick={() => setTables((n) => Math.max(1, n - 1))} className="h-11 w-11 text-[18px]">−</button>
                    <span className="w-8 text-center text-[16px] font-semibold tabular-nums">{tables}</span>
                    <button type="button" aria-label="Mais uma mesa" onClick={() => setTables((n) => Math.min(60, n + 1))} className="h-11 w-11 text-[18px]">+</button>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2 print:grid-cols-3 print:gap-6">
                  {Array.from({ length: tables }, (_, i) => (
                    <figure key={i} className="break-inside-avoid rounded-xl bg-[#f3f1eb] p-3 text-center text-[#17181c]">
                      <QRCodeSVG value={`${origin}/karta/${slug}?table=${i + 1}`} className="h-auto w-full" bgColor="transparent" fgColor="#17181c" />
                      <figcaption className="mt-1.5 text-[11px] font-semibold">Mesa {i + 1}</figcaption>
                    </figure>
                  ))}
                </div>
                <div className="sticky bottom-0 mt-auto space-y-2 bg-(--shell) pt-4 print:hidden">
                  <button type="button" onClick={() => window.print()} className={LINE}><Printer size={15} /> Imprimir os códigos</button>
                  <button type="button" onClick={() => go(4)} className={MAIN}>Continuar</button>
                </div>
              </>
            )}

            {step === 4 && (
              <>
                <Head title="A tua equipa">Cada pessoa entra com a sua própria conta. Nunca partilhes a tua palavra-passe.</Head>
                <dl className="mt-8 divide-y divide-(--line) border-y border-(--line) text-[14px]">
                  {[["Gerente", "Menu e gerência do dia"], ["Cozinha", "Só os pedidos"]].map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-3 py-4">
                      <dt className="font-medium">{k}</dt>
                      <dd className="text-(--muted)">{v}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-auto space-y-2 pt-8">
                  <a href={`/equipa/${slug}`} target="_blank" rel="noreferrer" className={LINE}>Convidar a equipa</a>
                  <button type="button" onClick={() => go(5)} className={MAIN}>Continuar</button>
                </div>
              </>
            )}

            {step === 5 && (
              <>
                <Head title="O teu menu está no ar">Faz um pedido de teste e vê-o chegar à cozinha.</Head>
                <div className="mt-8 space-y-2">
                  <a href={`/karta/${slug}?table=1`} target="_blank" rel="noreferrer" className={LINE}>Fazer um pedido de teste</a>
                  <a href={`/kds/${slug}`} target="_blank" rel="noreferrer" className={LINE}>Abrir a cozinha</a>
                </div>
                <div className="mt-auto pt-8">
                  <button type="button" onClick={() => router.push(`/admin/${slug}`)} className={MAIN}>Abrir a Gerência</button>
                </div>
              </>
            )}
          </motion.section>
        </AnimatePresence>
        <p role="alert" className="mt-2 text-center text-[13px] empty:hidden print:hidden">{error}</p>
      </div>
    </main>
  );
}
