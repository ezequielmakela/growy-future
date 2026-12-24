"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Minus, Plus, Search, ShoppingBag, X } from "lucide-react";
import type { CartItem, Product, Restaurant } from "@/types";
import { API, mediaUrl } from "@/lib/api";

const EASE = [0.22, 1, 0.36, 1] as const;
const SLIDE_MS = 5000;
const fmt = (v: number) => `${String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0")}\u00a0Kz`;

function Photo({ src, alt, sizes }: { src?: string | null; alt: string; sizes: string }) {
  return src ? (
    <Image src={mediaUrl(src)} alt={alt} fill unoptimized sizes={sizes} className="object-cover" />
  ) : null;
}

function Stepper({ value, onMinus, onPlus }: { value: number; onMinus: () => void; onPlus: () => void }) {
  return (
    <div className="flex shrink-0 items-center rounded-full bg-black/[0.05]">
      <button type="button" onClick={onMinus} aria-label="Menos" className="flex h-11 w-10 items-center justify-center">
        <Minus size={15} />
      </button>
      <span className="w-5 text-center text-sm font-semibold tabular-nums">{value}</span>
      <button type="button" onClick={onPlus} aria-label="Mais" className="flex h-11 w-10 items-center justify-center">
        <Plus size={15} />
      </button>
    </div>
  );
}

function Sheet({ onClose, label, children }: { onClose: () => void; label: string; children: React.ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return (
    <motion.div className="fixed inset-0 z-50" initial="out" animate="in" exit="out">
      <motion.div variants={{ out: { opacity: 0 }, in: { opacity: 1 } }} onClick={onClose} className="absolute inset-0 bg-black/40" />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        data-lenis-prevent
        variants={{ out: { y: "100%" }, in: { y: 0 } }}
        transition={{ duration: 0.5, ease: EASE }}
        className="absolute inset-x-0 bottom-0 mx-auto max-h-[92svh] max-w-lg overflow-y-auto overscroll-contain rounded-t-[28px] bg-[var(--bg)]"
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

/** Estrelas: passam sozinhas de 5 em 5 segundos e também com o dedo. */
function Stars({ items, paused, onOpen }: { items: Product[]; paused: boolean; onOpen: (p: Product) => void }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [touching, setTouching] = useState(false);

  useEffect(() => {
    if (items.length < 2 || paused || touching) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => {
      const el = track.current;
      if (el) el.scrollTo({ left: el.clientWidth * ((index + 1) % items.length), behavior: "smooth" });
    }, SLIDE_MS);
    return () => clearTimeout(t);
  }, [index, items.length, paused, touching]);

  return (
    <section aria-label="Destaques" className="px-4">
      <div
        ref={track}
        onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        onPointerDown={() => setTouching(true)}
        onPointerUp={() => setTouching(false)}
        onPointerCancel={() => setTouching(false)}
        className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto rounded-[28px]"
      >
        {items.map((p) => (
          <button key={p.id} onClick={() => onOpen(p)} className="relative aspect-[4/5] max-h-[52svh] w-full shrink-0 snap-center overflow-hidden bg-[var(--ink)] text-left">
            <Photo src={p.image_url} alt={p.name} sizes="500px" />
            <span className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
            <span className="absolute inset-x-5 bottom-5 text-white">
              <span className="block font-display text-[26px] font-semibold leading-tight tracking-tight">{p.name}</span>
              <span className="mt-1 block text-sm text-white/75">{fmt(p.price)}</span>
            </span>
          </button>
        ))}
      </div>
      {items.length > 1 && (
        <div aria-hidden className="mt-3 flex justify-center gap-1.5">
          {items.map((p, i) => (
            <span key={p.id} className={`h-1.5 rounded-full bg-[var(--ink)] transition-all duration-500 ${i === index ? "w-5" : "w-1.5 opacity-20"}`} />
          ))}
        </div>
      )}
    </section>
  );
}

function Card({ product, onOpen, onAdd, quantity }: { product: Product; quantity: number; onOpen: () => void; onAdd: () => void }) {
  return (
    <li className="relative min-w-0">
      <button onClick={onOpen} className="block w-full text-left">
        <span className="relative block aspect-square overflow-hidden rounded-[22px] bg-black/[0.06]">
          <Photo src={product.image_url} alt={product.name} sizes="(max-width: 512px) 50vw, 240px" />
        </span>
        <span className="mt-2.5 line-clamp-2 block text-[15px] font-semibold leading-snug">{product.name}</span>
        <span className="mt-0.5 block text-sm tabular-nums opacity-55">{fmt(product.price)}</span>
      </button>
      {/* o botão fica sobre o canto da fotografia */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex aspect-square items-end justify-end p-2">
        <button onClick={onAdd} aria-label={`Adicionar ${product.name}`} className="pointer-events-auto flex h-11 min-w-11 items-center justify-center rounded-full bg-white px-3 text-sm font-semibold text-black shadow-md transition-transform active:scale-90">
          {quantity > 0 ? quantity : <Plus size={19} />}
        </button>
      </div>
    </li>
  );
}

export function MenuClient({ restaurant }: { restaurant: Restaurant }) {
  const sp = useSearchParams();
  const branding = (restaurant.branding || {}) as { background_color?: string; text_color?: string; primary_color?: string; logo_url?: string };
  const colors = {
    "--bg": branding.background_color || "#f3f1eb",
    "--ink": branding.text_color || "#101b30",
    "--accent": branding.primary_color || "#b89a62",
  } as React.CSSProperties;

  const tableFromQr = sp.get("table") || "";
  const [cart, setCart] = useState<CartItem[]>([]);
  const [view, setView] = useState<"menu" | "cart" | "done">("menu");
  const [selected, setSelected] = useState<Product | null>(null);
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState("");
  const [withPair, setWithPair] = useState(false);
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [active, setActive] = useState(0);
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState("");
  const [form, setForm] = useState({ table: tableFromQr, name: "", whatsapp: "", consent: false });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState("");
  const [card, setCard] = useState("");

  const sections = useMemo(() => restaurant.categories.filter((c) => c.products.length), [restaurant]);
  const products = useMemo(() => sections.flatMap((c) => c.products), [sections]);
  const stars = useMemo(() => products.filter((p) => p.is_star), [products]);

  const count = cart.reduce((a, i) => a + i.quantity, 0);
  const total = cart.reduce((a, i) => a + i.price * i.quantity, 0);
  const inCart = (id: number) => cart.find((i) => i.id === id)?.quantity ?? 0;
  const byId = (id?: number) => products.find((p) => p.id === id);
  const clean = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const results = query ? products.filter((p) => clean(`${p.name} ${p.description}`).includes(clean(query))) : [];

  // separador activo acompanha o scroll
  useEffect(() => {
    const onScroll = () => {
      let current = sections[0]?.id ?? 0;
      for (const c of sections) {
        const el = document.getElementById(`sec-${c.id}`);
        if (el && el.getBoundingClientRect().top < 140) current = c.id;
      }
      setActive(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [sections]);

  useEffect(() => {
    document.getElementById(`tab-${active}`)?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [active]);

  // venda cruzada: o par sugerido de cada prato; se não houver, uma bebida ou sobremesa
  const suggestions = useMemo(() => {
    if (!cart.length) return [];
    const have = new Set(cart.map((i) => i.id));
    const pairs = cart.map((i) => products.find((p) => p.id === i.id)?.suggested_pair?.id);
    const extras = sections.filter((c) => /bebida|sobremesa|doce/i.test(c.name)).flatMap((c) => c.products.map((p) => p.id));
    return [...new Set([...pairs, ...extras])]
      .filter((id): id is number => !!id && !have.has(id))
      .map((id) => products.find((p) => p.id === id))
      .filter((p): p is Product => !!p)
      .slice(0, 4);
  }, [cart, products, sections]);

  const pair = selected ? byId(selected.suggested_pair?.id) : undefined;
  // upsell: combos cujo nome ou descrição incluem este prato
  const combos = selected
    ? sections.filter((c) => /combo/i.test(c.name)).flatMap((c) => c.products)
        .filter((p) => p.id !== selected.id && clean(`${p.name} ${p.description}`).includes(clean(selected.name)))
        .slice(0, 2)
    : [];

  const change = (p: Product, delta: number) =>
    setCart((prev) => {
      const found = prev.find((i) => i.id === p.id);
      if (!found) return delta > 0 ? [...prev, { ...p, quantity: Math.min(delta, 50) }] : prev;
      return prev
        .map((i) => (i.id === p.id ? { ...i, quantity: Math.min(i.quantity + delta, 50) } : i))
        .filter((i) => i.quantity > 0);
    });

  const open = (p: Product) => {
    setSelected(p);
    setQty(1);
    setWithPair(false);
    setNote(notes[p.id] ?? "");
  };

  const addSelected = () => {
    if (!selected) return;
    change(selected, qty);
    if (withPair && pair) change(pair, 1);
    setNotes((n) => ({ ...n, [selected.id]: note }));
    setSelected(null);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const whatsapp = form.whatsapp.replace(/[^\d+]/g, "");
    if (whatsapp && !/^\+?\d{9,15}$/.test(whatsapp)) return setError("Confirma o número de WhatsApp.");
    if (whatsapp && !form.consent) return setError("Marca a autorização, ou apaga o número.");

    setBusy(true);
    setError("");
    try {
      const res = await fetch(`${API}/api/karta/${restaurant.slug}/order`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          table_number: form.table.trim(),
          customer_name: form.name.trim() || null,
          whatsapp: whatsapp || null,
          consent: form.consent,
          items: cart.map((i) => ({ product_id: i.id, quantity: i.quantity, notes: notes[i.id]?.trim() || null })),
        }),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setCode(data.order_code);
      setCard(data.card || "");
      setCart([]);
      setNotes({});
      setView("done");
    } catch {
      setError("Não foi possível enviar. Tenta de novo ou chama a equipa.");
    } finally {
      setBusy(false);
    }
  };

  const grid = (list: Product[]) => (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-6">
      {list.map((p) => (
        <Card key={p.id} product={p} quantity={inCart(p.id)} onOpen={() => open(p)} onAdd={() => change(p, 1)} />
      ))}
    </ul>
  );

  const field = "h-[52px] w-full rounded-2xl bg-white px-4 text-base outline-none focus:ring-2 focus:ring-[var(--accent)]";
  const primary = "flex h-14 w-full items-center justify-between gap-3 rounded-full bg-[var(--ink)] px-6 text-sm font-semibold text-[var(--bg)] active:scale-[0.98] disabled:opacity-50";
  const icon = "relative flex h-11 w-11 items-center justify-center rounded-full";

  return (
    <div style={colors} className="min-h-screen bg-[var(--bg)] pb-32 text-[var(--ink)]">
      <div className="mx-auto max-w-lg">
        {/* mesa à esquerda, logótipo ao centro, pesquisa e pedido à direita */}
        <header className="grid h-20 grid-cols-[1fr_auto_1fr] items-center gap-2 px-4">
          <span className="text-xs font-medium opacity-50">{tableFromQr && `Mesa ${tableFromQr}`}</span>
          {branding.logo_url ? (
            <span className="relative block h-12 w-28">
              <Image src={mediaUrl(branding.logo_url)} alt={restaurant.name} fill unoptimized sizes="112px" className="object-contain" />
            </span>
          ) : (
            <h1 className="max-w-[46vw] truncate text-center font-display text-lg font-semibold tracking-tight">{restaurant.name}</h1>
          )}
          <span className="flex justify-end">
            <button onClick={() => { setSearching((s) => !s); setQuery(""); }} aria-label={searching ? "Fechar pesquisa" : "Pesquisar"} className={icon}>
              {searching ? <X size={20} /> : <Search size={20} />}
            </button>
            <button onClick={() => setView("cart")} aria-label={`Ver pedido, ${count} itens`} className={icon}>
              <ShoppingBag size={20} />
              {count > 0 && <span className="absolute top-1 right-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[10px] font-bold text-white">{count}</span>}
            </button>
          </span>
        </header>

        {searching ? (
          <div className="px-4">
            <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="O que te apetece?" aria-label="Pesquisar no menu" className={field} />
            <div className="pt-6">{grid(results)}</div>
            {query && !results.length && <p className="py-10 text-center text-sm opacity-50">Não encontrámos “{query}”.</p>}
          </div>
        ) : (
          <>
            {stars.length > 0 && <Stars items={stars} paused={!!selected || view !== "menu"} onOpen={open} />}

            <nav aria-label="Secções" className="no-scrollbar sticky top-0 z-20 mt-2 flex gap-2 overflow-x-auto bg-[var(--bg)] px-4 py-3">
              {sections.map((c) => (
                <button
                  key={c.id}
                  id={`tab-${c.id}`}
                  onClick={() => document.getElementById(`sec-${c.id}`)?.scrollIntoView({ behavior: "smooth" })}
                  aria-current={active === c.id}
                  className={`h-10 shrink-0 rounded-full px-4 text-sm font-semibold transition-colors duration-300 ${active === c.id ? "bg-[var(--ink)] text-[var(--bg)]" : "bg-black/[0.05]"}`}
                >
                  {c.name}
                </button>
              ))}
            </nav>

            <div className="space-y-12 px-4 pt-5">
              {sections.map((c) => (
                <section key={c.id} id={`sec-${c.id}`} className="scroll-mt-20">
                  <h2 className="mb-4 font-display text-2xl font-semibold tracking-tight">{c.name}</h2>
                  {grid(c.products)}
                </section>
              ))}
            </div>
          </>
        )}
      </div>

      <AnimatePresence>
        {count > 0 && view === "menu" && !selected && (
          <motion.div initial={{ y: 100 }} animate={{ y: 0 }} exit={{ y: 100 }} transition={{ duration: 0.45, ease: EASE }} className="fixed inset-x-4 bottom-4 z-30 mx-auto max-w-lg">
            <button onClick={() => setView("cart")} className={`${primary} shadow-2xl`}>
              <span>Ver pedido · {count}</span>
              <span className="tabular-nums">{fmt(total)}</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selected && (
          <Sheet label={selected.name} onClose={() => setSelected(null)}>
            <div className="relative h-[34svh] bg-black/[0.06]">
              <Photo src={selected.image_url} alt={selected.name} sizes="500px" />
              <button onClick={() => setSelected(null)} aria-label="Fechar" className="absolute top-4 right-4 flex h-11 w-11 items-center justify-center rounded-full bg-white text-black">
                <X size={17} />
              </button>
            </div>
            <div className="p-5">
              <h2 className="font-display text-2xl font-semibold leading-tight tracking-tight">{selected.name}</h2>
              {selected.description && <p className="mt-2 text-[15px] opacity-60">{selected.description}</p>}

              {combos.map((c) => (
                <button key={c.id} onClick={() => open(c)} className="mt-4 flex w-full items-center justify-between gap-3 rounded-2xl border border-[var(--accent)] px-4 py-3 text-left text-sm font-semibold">
                  <span>Em combo: {c.name}</span>
                  <span className="shrink-0 tabular-nums">{fmt(c.price)}</span>
                </button>
              ))}

              {pair && (
                <label className="mt-4 flex cursor-pointer items-center gap-3 rounded-2xl bg-white p-2.5">
                  <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-black/[0.06]">
                    <Photo src={pair.image_url} alt="" sizes="56px" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">Junta {pair.name}</span>
                    <span className="block text-sm opacity-55">+ {fmt(pair.price)}</span>
                  </span>
                  <input type="checkbox" checked={withPair} onChange={(e) => setWithPair(e.target.checked)} className="mr-2 h-6 w-6 accent-[var(--ink)]" />
                </label>
              )}

              <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="Observação (ex.: sem cebola)" aria-label="Observação" className={`${field} mt-4`} />
              <div className="mt-4 flex items-center gap-3">
                <Stepper value={qty} onMinus={() => setQty((q) => Math.max(1, q - 1))} onPlus={() => setQty((q) => Math.min(50, q + 1))} />
                <button onClick={addSelected} className={primary}>
                  <span>Adicionar</span>
                  <span className="tabular-nums">{fmt(selected.price * qty + (withPair && pair ? pair.price : 0))}</span>
                </button>
              </div>
            </div>
          </Sheet>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {view === "cart" && (
          <Sheet label="O teu pedido" onClose={() => setView("menu")}>
            <form onSubmit={submit} className="p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-2xl font-semibold tracking-tight">O teu pedido</h2>
                <button type="button" onClick={() => setView("menu")} aria-label="Fechar" className="flex h-11 w-11 items-center justify-center rounded-full bg-black/[0.05]">
                  <X size={17} />
                </button>
              </div>

              {cart.length === 0 && <p className="py-8 text-center opacity-50">O pedido está vazio.</p>}

              <ul className="space-y-2">
                {cart.map((item) => (
                  <li key={item.id} className="flex items-center gap-3 rounded-2xl bg-white p-2.5">
                    <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-black/[0.06]">
                      <Photo src={item.image_url} alt="" sizes="56px" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{item.name}</span>
                      <span className="block text-sm tabular-nums opacity-55">{fmt(item.price * item.quantity)}</span>
                    </span>
                    <Stepper value={item.quantity} onMinus={() => change(item, -1)} onPlus={() => change(item, 1)} />
                  </li>
                ))}
              </ul>

              {suggestions.length > 0 && (
                <div className="mt-6">
                  <p className="mb-2 text-sm font-semibold">Para acompanhar</p>
                  <div className="no-scrollbar flex gap-3 overflow-x-auto">
                    {suggestions.map((p) => (
                      <button key={p.id} type="button" onClick={() => change(p, 1)} className="w-32 shrink-0 rounded-2xl bg-white p-2 text-left active:scale-95">
                        <span className="relative block h-24 overflow-hidden rounded-xl bg-black/[0.06]">
                          <Photo src={p.image_url} alt="" sizes="128px" />
                          <span className="absolute right-1.5 bottom-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-[var(--ink)] text-[var(--bg)]">
                            <Plus size={15} />
                          </span>
                        </span>
                        <span className="mt-2 block truncate px-1 text-[13px] font-semibold">{p.name}</span>
                        <span className="block px-1 pb-1 text-xs opacity-55">{fmt(p.price)}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-6 space-y-2">
                <label className="flex h-[52px] items-center gap-3 rounded-2xl bg-white px-4 focus-within:ring-2 focus-within:ring-[var(--accent)]">
                  <span className="text-sm opacity-50">Mesa</span>
                  <input required value={form.table} onChange={(e) => setForm({ ...form, table: e.target.value })} inputMode="numeric" maxLength={10} placeholder="Número" className="min-w-0 flex-1 bg-transparent text-right text-base font-semibold outline-none" />
                </label>

                <p className="pt-4 font-display text-lg font-semibold">
                  Queres um café na próxima visita? <span className="whitespace-nowrap text-[var(--accent)]">É nosso.</span>
                </p>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoComplete="name" maxLength={80} placeholder="Nome" aria-label="Nome" className={field} />
                <input value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} type="tel" autoComplete="tel" placeholder="WhatsApp (opcional)" aria-label="WhatsApp" className={field} />
                {form.whatsapp && (
                  <label className="flex items-start gap-3 px-1 py-2 text-[13px] opacity-70">
                    <input type="checkbox" checked={form.consent} onChange={(e) => setForm({ ...form, consent: e.target.checked })} className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--ink)]" />
                    Aceito que {restaurant.name} guarde o meu número e me envie ofertas por WhatsApp.
                  </label>
                )}
              </div>

              <p role="alert" className="min-h-6 py-2 text-sm text-[#b4473a]">{error}</p>

              <button disabled={busy || cart.length === 0} className={primary}>
                <span>{busy ? "A enviar..." : "Confirmar pedido"}</span>
                <span className="tabular-nums">{fmt(total)}</span>
              </button>
            </form>
          </Sheet>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {view === "done" && (
          <motion.div role="status" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-[var(--bg)] px-6 text-center">
            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", damping: 14 }} className="flex h-20 w-20 items-center justify-center rounded-full bg-[var(--accent)] text-white">
              <Check size={38} strokeWidth={3} />
            </motion.span>
            <h2 className="mt-6 font-display text-4xl font-semibold tracking-tight">Já está na cozinha.</h2>
            <p className="mt-2 opacity-50">Pedido {code}</p>
            {card && (
              <a href={`/volta/card/${card}`} className="mt-6 text-sm font-semibold underline underline-offset-4">
                Guardar o meu cartão de cliente
              </a>
            )}
            <button onClick={() => setView("menu")} className="mt-8 h-14 rounded-full bg-[var(--ink)] px-8 text-sm font-semibold text-[var(--bg)]">
              Voltar ao menu
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
