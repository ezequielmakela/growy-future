"use client";

import { useEffect, useMemo, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Check, Minus, Plus, Search, ShoppingBag, Utensils, X } from "lucide-react";
import type { CartItem, Product, Restaurant } from "@/types";
import { API, mediaUrl } from "@/lib/api";

const EASE = [0.32, 0.72, 0, 1] as const;
const fmt = (v: number) => `${String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, " ")} Kz`;
const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const hex = (value: unknown, fallback: string) => (typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value) ? value : fallback);

/* tudo se deriva das 3 cores do restaurante, por isso também funciona em marcas escuras */
const SURFACE = "bg-[color-mix(in_srgb,var(--ink)_3%,var(--bg))] ring-1 ring-inset ring-[color-mix(in_srgb,var(--ink)_8%,transparent)]";
const LINE = "border-[color-mix(in_srgb,var(--ink)_12%,transparent)]";
const MUTED = "text-[color-mix(in_srgb,var(--ink)_62%,var(--bg))]";
const FIELD = `h-[52px] w-full rounded-2xl border ${LINE} bg-transparent px-4 text-base outline-none focus:border-[var(--ink)]`;
const PRIMARY = "flex h-14 w-full items-center justify-between rounded-full bg-[var(--ink)] px-6 text-sm font-semibold text-[var(--bg)] transition active:scale-[0.98] disabled:opacity-50";
const ROUND = `flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${SURFACE}`;

function Photo({ src, alt, sizes }: { src?: string | null; alt: string; sizes: string }) {
  return src ? (
    <Image src={mediaUrl(src)} alt={alt} fill unoptimized sizes={sizes} className="object-cover" />
  ) : (
    <span className="absolute inset-0 flex items-center justify-center opacity-25">
      <Utensils size={20} strokeWidth={1.4} />
    </span>
  );
}

function Stepper({ value, onMinus, onPlus }: { value: number; onMinus: () => void; onPlus: () => void }) {
  return (
    <div className={`flex shrink-0 items-center rounded-full ${SURFACE}`}>
      <button type="button" onClick={onMinus} aria-label="Menos" className="flex h-10 w-10 items-center justify-center"><Minus size={14} /></button>
      <span className="w-5 text-center text-sm font-semibold tabular-nums">{value}</span>
      <button type="button" onClick={onPlus} aria-label="Mais" className="flex h-10 w-10 items-center justify-center"><Plus size={14} /></button>
    </div>
  );
}

/*
 * Seletor de categorias adaptado de:
 * From Uiverse.io by _7948 - https://uiverse.io/_7948/kind-lizard-11
 * MIT License, Copyright (c) _7948 (BogdanMUIY)
 */
function Tabs({ items, active, onPick }: { items: { id: number; name: string }[]; active: number; onPick: (id: number) => void }) {
  return (
    <nav aria-label="Categorias" className="sticky top-0 z-20 bg-[var(--bg)] py-3">
      <div className="mx-auto max-w-2xl px-5">
        <div data-lenis-prevent className="mx-auto flex w-max max-w-full gap-1 overflow-x-auto rounded-full bg-[var(--ink)] p-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {items.map((c) => (
            <button key={c.id} type="button" aria-pressed={active === c.id} onClick={(e) => { onPick(c.id); e.currentTarget.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" }); }} className={`relative whitespace-nowrap rounded-full px-[18px] py-2.5 text-[14px] transition-[color,transform] duration-300 active:scale-[0.92] ${active === c.id ? "-translate-y-px text-[var(--bg)]" : "text-[color-mix(in_srgb,var(--bg)_62%,var(--ink))]"}`}>
              {active === c.id && <motion.span layoutId="tab" transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }} className="absolute inset-0 rounded-full bg-[color-mix(in_srgb,var(--bg)_13%,var(--ink))]" />}
              <span className="relative">{c.name}</span>
            </button>
          ))}
        </div>
      </div>
    </nav>
  );
}

function Card({ product, quantity, onOpen, onAdd }: { product: Product; quantity?: number; onOpen: () => void; onAdd: () => void }) {
  return (
    <li className="relative">
      <button type="button" onClick={onOpen} className="block w-full text-left transition-transform active:scale-[0.98]">
        <span className={`relative block aspect-[4/5] overflow-hidden rounded-[22px] ${SURFACE}`}>
          <Photo src={product.image_url} alt={product.name} sizes="(max-width: 640px) 50vw, 300px" />
        </span>
        <span className="mt-2.5 line-clamp-2 block px-1 text-[14px] font-medium leading-snug">{product.name}</span>
        <span className="block px-1 pt-0.5 text-[14px] font-semibold tabular-nums text-[var(--accent)]">{fmt(product.price)}</span>
      </button>
      {/* um toque e já está no pedido */}
      <span className="pointer-events-none absolute inset-x-0 top-0 aspect-[4/5]">
        <motion.button key={quantity ?? 0} initial={{ scale: quantity ? 0.8 : 1 }} animate={{ scale: 1 }} type="button" onClick={onAdd} aria-label={`Adicionar ${product.name}`} className="pointer-events-auto absolute bottom-2.5 right-2.5 flex h-11 min-w-11 items-center justify-center rounded-full bg-[var(--ink)] px-2 text-[14px] font-semibold text-[var(--bg)] shadow-lg">
          {quantity ?? <Plus size={19} />}
        </motion.button>
      </span>
    </li>
  );
}

/* quem vê, pede: as sugestões vão sempre com fotografia */
function Pairs({ title, items, onAdd }: { title: string; items: Product[]; onAdd: (p: Product) => void }) {
  if (!items.length) return null;
  return (
    <div className="mt-5">
      <p className="mb-2.5 text-[14px] font-semibold">{title}</p>
      <div data-lenis-prevent className="-mx-5 flex gap-3 overflow-x-auto px-5 [scrollbar-width:none]">
        {items.map((p) => (
          <button key={p.id} type="button" onClick={() => onAdd(p)} className="w-32 shrink-0 text-left transition-transform active:scale-95">
            <span className={`relative block aspect-square overflow-hidden rounded-2xl ${SURFACE}`}>
              <Photo src={p.image_url} alt={p.name} sizes="128px" />
              <span className="absolute bottom-1.5 right-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-[var(--ink)] text-[var(--bg)]"><Plus size={15} /></span>
            </span>
            <span className="mt-1.5 block truncate text-[12.5px] font-medium">{p.name}</span>
            <span className={`block text-[12px] tabular-nums ${MUTED}`}>{fmt(p.price)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function Sheet({ onClose, label, children }: { onClose: () => void; label: string; children: ReactNode }) {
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
      <motion.div variants={{ out: { opacity: 0 }, in: { opacity: 1 } }} onClick={onClose} className="absolute inset-0 bg-black/50" />
      <motion.div role="dialog" aria-modal="true" aria-label={label} data-lenis-prevent variants={{ out: { y: "100%" }, in: { y: 0 } }} transition={{ duration: 0.45, ease: EASE }} className="absolute inset-x-0 bottom-0 mx-auto max-h-[92svh] max-w-lg overflow-y-auto overscroll-contain rounded-t-[28px] bg-[var(--bg)]">
        {children}
      </motion.div>
    </motion.div>
  );
}

export function MenuClient({ restaurant }: { restaurant: Restaurant }) {
  const params = useSearchParams();
  const branding = (restaurant.branding ?? {}) as NonNullable<Restaurant["branding"]> & { logo_url?: string };
  const colors = {
    fontFamily: "var(--font-inter, Inter), ui-sans-serif, system-ui, sans-serif",
    "--bg": hex(branding.background_color?.toLowerCase() === "#f3f1eb" ? undefined : branding.background_color, "#ffffff"),
    "--ink": hex(branding.text_color, "#101c30"),
    "--accent": hex(branding.primary_color, "#101c30"),
  } as CSSProperties;
  const storageKey = `growy:cart:${restaurant.slug}`;

  const [cart, setCart] = useState<CartItem[]>([]);
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [restored, setRestored] = useState(false);
  const [view, setView] = useState<"menu" | "cart" | "done">("menu");
  const [selected, setSelected] = useState<Product | null>(null);
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState("");
  /* a categoria vive no endereço: o botão voltar do telemóvel funciona */
  const category = restaurant.categories.find((c) => c.id === Number(params.get("c")));
  const [slide, setSlide] = useState(0);
  const [query, setQuery] = useState("");
  const [form, setForm] = useState({ table: (params.get("table") || "").replace(/[^0-9A-Za-z\- ]/g, "").slice(0, 10), name: "", whatsapp: "", consent: false });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState("");
  const [offers, setOffers] = useState(false);
  const [editTable, setEditTable] = useState(false);

  const products = useMemo(() => restaurant.categories.flatMap((c) => c.products), [restaurant]);
  const stars = useMemo(() => products.filter((p) => p.is_star), [products]);

  /* o pedido sobrevive a um refresh; preços vêm sempre do menu actual, nunca do que ficou guardado */
  useEffect(() => {
    try {
      const saved: { id: number; quantity: number; note?: string }[] = JSON.parse(sessionStorage.getItem(storageKey) || "[]");
      const items = saved.flatMap((s) => {
        const p = products.find((x) => x.id === s.id);
        return p ? [{ ...p, quantity: Math.min(50, Math.max(1, s.quantity)) }] : [];
      });
      setCart(items);
      setNotes(Object.fromEntries(saved.map((s) => [s.id, s.note || ""])));
    } catch {
      /* guardado inválido: começa vazio */
    }
    setRestored(true);
  }, [storageKey, products]);

  useEffect(() => {
    if (restored) sessionStorage.setItem(storageKey, JSON.stringify(cart.map((i) => ({ id: i.id, quantity: i.quantity, note: notes[i.id] }))));
  }, [cart, notes, restored, storageKey]);

  const count = cart.reduce((a, i) => a + i.quantity, 0);
  const total = cart.reduce((a, i) => a + i.price * i.quantity, 0);

  const pairsFor = (base: Product[]) => {
    const taken = new Set([...cart.map((i) => i.id), ...base.map((i) => i.id)]);
    const own = new Set(restaurant.categories.filter((c) => c.products.some((p) => base.some((b) => b.id === p.id))).map((c) => c.id));
    const paired = base.map((i) => products.find((p) => p.id === i.suggested_pair?.id));
    const others = restaurant.categories.filter((c) => !own.has(c.id)).map((c) => c.products.find((p) => p.is_star) ?? c.products.find((p) => p.image_url)).reverse();
    const list = [...paired, ...others].filter((p): p is Product => !!p && !taken.has(p.id));
    return [...new Map(list.map((p) => [p.id, p])).values()].slice(0, 4);
  };

  const change = (p: Product, delta: number) =>
    setCart((prev) => {
      if (!prev.some((i) => i.id === p.id)) return delta > 0 ? [...prev, { ...p, quantity: Math.min(delta, 50) }] : prev;
      return prev.map((i) => (i.id === p.id ? { ...i, quantity: Math.min(i.quantity + delta, 50) } : i)).filter((i) => i.quantity > 0);
    });

  const open = (p: Product) => {
    setSelected(p);
    setQty(1);
    setNote(notes[p.id] ?? "");
  };

  const addSelected = () => {
    if (!selected) return;
    change(selected, qty);
    setNotes((n) => ({ ...n, [selected.id]: note }));
    setSelected(null);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || !cart.length) return;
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
          consent: !!whatsapp && form.consent,
          items: cart.map((i) => ({ product_id: i.id, quantity: i.quantity, notes: notes[i.id]?.trim() || null })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 429) return setError("Muitos pedidos seguidos. Espera um minuto.");
      if (!res.ok) return setError(typeof data.detail === "string" ? data.detail : "Não foi possível enviar. Chama a equipa.");
      setCode(data.order_code);
      setCart([]);
      setNotes({});
      setView("done");
    } catch {
      /* sem resposta não sabemos se chegou: evitar pedidos em duplicado */
      setError("A ligação falhou. Confirma com a equipa antes de reenviar.");
    } finally {
      setBusy(false);
    }
  };

  const needle = plain(query.trim());
  const filled = restaurant.categories.filter((c) => c.products.length);
  const tabs = [...(stars.length ? [{ id: 0, name: "Destaques" }] : []), ...filled.map((c) => ({ id: c.id, name: c.name }))];
  const active = filled.find((c) => c.id === category?.id)?.id ?? tabs[0]?.id ?? 0;
  const home = !needle && active === 0 && stars.length > 0;
  const shown = needle ? products.filter((p) => plain(`${p.name} ${p.description}`).includes(needle)) : active === 0 ? stars : (filled.find((c) => c.id === active)?.products ?? []);

  /* um favorito de cada vez, a cada 5 segundos */
  useEffect(() => {
    if (!home || selected || view !== "menu" || stars.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => setSlide((i) => i + 1), 5000);
    return () => clearTimeout(t);
  }, [slide, home, selected, view, stars.length]);
  const star = stars.length ? stars[slide % stars.length] : null;

  const go = (id: number) => {
    const next = new URLSearchParams(params.toString());
    if (id) next.set("c", String(id));
    else next.delete("c");
    setQuery("");
    window.history.pushState(null, "", next.size ? `?${next}` : window.location.pathname);
    window.scrollTo(0, 0);
  };

  return (
    <div style={colors} className="min-h-dvh bg-[var(--bg)] pb-28 text-[var(--ink)]">
      <header className="mx-auto flex max-w-2xl items-center gap-3 px-5 pb-3 pt-5">
        {branding.logo_url && (
          <span className={`relative h-11 w-11 shrink-0 overflow-hidden rounded-full ${SURFACE}`}>
            <Image src={mediaUrl(branding.logo_url)} alt="" fill unoptimized sizes="44px" className="object-cover" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[22px] font-semibold tracking-[-0.03em]">{restaurant.name}</h1>
          {form.table && <p className={`text-[12px] ${MUTED}`}>Mesa {form.table}</p>}
        </div>
        <button type="button" onClick={() => setView("cart")} aria-label={`Abrir pedido: ${count}`} className={`relative ${ROUND}`}>
          <ShoppingBag size={18} />
          {count > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[10px] font-bold text-[var(--bg)]">{count}</span>}
        </button>
      </header>

      <div className="mx-auto max-w-2xl px-5">
        <label className={`flex h-12 items-center gap-2 rounded-full px-4 ${SURFACE}`}>
          <Search size={16} className="opacity-50" />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="O que te apetece?" aria-label="Procurar no menu" className="min-w-0 flex-1 bg-transparent text-base outline-none" />
        </label>
      </div>

      {tabs.length > 1 && <Tabs items={tabs} active={needle ? -1 : active} onPick={go} />}

      <motion.div key={needle ? "search" : active} initial={{ opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.35, ease: EASE }} className="mx-auto max-w-2xl px-5 pt-1">
        {home && star && (
          <section aria-label="Os favoritos da casa" className="mb-6">
            <button type="button" onClick={() => open(star)} className="relative block aspect-[4/5] max-h-[52svh] w-full overflow-hidden rounded-[28px] bg-[#101c30] text-left text-white">
              <AnimatePresence initial={false}>
                <motion.span key={star.id} initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.8, ease: EASE }} className="absolute inset-0">
                  <Photo src={star.image_url} alt={star.name} sizes="600px" />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                  <span className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-3">
                    <span className="min-w-0">
                      <span className="block truncate text-2xl font-semibold tracking-[-0.03em]">{star.name}</span>
                      <span className="text-[14px] tabular-nums text-white/80">{fmt(star.price)}</span>
                    </span>
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-black"><Plus size={19} /></span>
                  </span>
                </motion.span>
              </AnimatePresence>
            </button>
          </section>
        )}

        {shown.length === 0 && <p className={`py-16 text-center text-sm ${MUTED}`}>{needle ? "Nada encontrado." : "O menu está a ser preparado."}</p>}
        <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3">
          {shown.map((p) => (
            <Card key={p.id} product={p} quantity={cart.find((i) => i.id === p.id)?.quantity} onOpen={() => open(p)} onAdd={() => change(p, 1)} />
          ))}
        </ul>
        <p className={`py-10 text-center text-[11px] ${MUTED}`}>Menu digital por Growy</p>
      </motion.div>

      <AnimatePresence>
        {count > 0 && view === "menu" && (
          <motion.div initial={{ y: 100 }} animate={{ y: 0 }} exit={{ y: 100 }} transition={{ duration: 0.4, ease: EASE }} className="fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 mx-auto max-w-lg">
            <button type="button" onClick={() => setView("cart")} className={`${PRIMARY} shadow-2xl`}>
              <span className="flex items-center gap-2"><ShoppingBag size={17} /> Ver pedido · {count}</span>
              <span className="tabular-nums">{fmt(total)}</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selected && (
          <Sheet label={selected.name} onClose={() => setSelected(null)}>
            {selected.image_url && <div className="relative h-[44svh]"><Photo src={selected.image_url} alt={selected.name} sizes="600px" /></div>}
            <div className="p-5">
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-2xl font-semibold leading-tight tracking-[-0.03em]">{selected.name}</h2>
                <button type="button" onClick={() => setSelected(null)} aria-label="Fechar" className={ROUND}><X size={17} /></button>
              </div>
              {selected.description && <p className={`mt-2 text-[15px] ${MUTED}`}>{selected.description}</p>}
              <p className="mt-3 text-xl font-semibold tabular-nums text-[var(--accent)]">{fmt(selected.price)}</p>
              <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="Observação (ex.: sem cebola)" aria-label="Observação" className={`${FIELD} mt-5`} />
              <Pairs title="Vai bem com" items={pairsFor([selected])} onAdd={(p) => change(p, 1)} />
              <div className="mt-5 flex items-center gap-3">
                <Stepper value={qty} onMinus={() => setQty((q) => Math.max(1, q - 1))} onPlus={() => setQty((q) => Math.min(50, q + 1))} />
                <button type="button" onClick={addSelected} className={PRIMARY}>
                  <span>Adicionar</span>
                  <span className="tabular-nums">{fmt(selected.price * qty)}</span>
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
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold tracking-[-0.02em]">O teu pedido</h2>
                <button type="button" onClick={() => setView("menu")} aria-label="Fechar" className={ROUND}><X size={17} /></button>
              </div>
              {cart.length === 0 && <p className={`py-10 text-center text-sm ${MUTED}`}>O pedido está vazio.</p>}
              <ul className="mt-2">
                {cart.map((item) => (
                  <li key={item.id} className={`flex items-center gap-3 border-b py-3 ${LINE}`}>
                    <span className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl ${SURFACE}`}><Photo src={item.image_url} alt="" sizes="64px" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{item.name}</span>
                      {notes[item.id] && <span className={`block truncate text-[12px] ${MUTED}`}>{notes[item.id]}</span>}
                      <span className={`block text-[13px] tabular-nums ${MUTED}`}>{fmt(item.price * item.quantity)}</span>
                    </span>
                    <Stepper value={item.quantity} onMinus={() => change(item, -1)} onPlus={() => change(item, 1)} />
                  </li>
                ))}
              </ul>

              {cart.length > 0 && <Pairs title="Para acompanhar" items={pairsFor(cart)} onAdd={(p) => change(p, 1)} />}

              <div className="mt-5 space-y-2.5">
                {params.get("table") && form.table && !editTable ? (
                  <div className={`flex h-[52px] items-center justify-between rounded-2xl px-4 text-[14px] ${SURFACE}`}>
                    <span className="font-semibold">Mesa {form.table}</span>
                    <button type="button" onClick={() => setEditTable(true)} className={`h-10 px-2 text-[13px] ${MUTED}`}>Mudar</button>
                  </div>
                ) : (
                  <input required value={form.table} onChange={(e) => setForm({ ...form, table: e.target.value.replace(/[^0-9A-Za-z\- ]/g, "") })} maxLength={10} placeholder="Número da mesa" aria-label="Número da mesa" className={FIELD} />
                )}
                {!offers ? (
                  <button type="button" onClick={() => setOffers(true)} className={`h-10 w-full text-[13px] underline-offset-4 hover:underline ${MUTED}`}>Receber ofertas no WhatsApp (opcional)</button>
                ) : (
                  <>
                    <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoComplete="name" maxLength={80} placeholder="Nome" aria-label="Nome" className={FIELD} />
                    <input value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} type="tel" autoComplete="tel" maxLength={18} placeholder="WhatsApp" aria-label="WhatsApp" className={FIELD} />
                  </>
                )}
                {form.whatsapp && (
                  <label className={`flex items-start gap-3 px-1 py-2 text-[13px] ${MUTED}`}>
                    <input type="checkbox" checked={form.consent} onChange={(e) => setForm({ ...form, consent: e.target.checked })} className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--ink)]" />
                    Aceito que {restaurant.name} guarde o meu número e me envie ofertas por WhatsApp.
                  </label>
                )}
              </div>

              <p role="alert" className="min-h-6 py-2 text-center text-sm font-medium">{error}</p>
              <button disabled={busy || cart.length === 0} className={PRIMARY}>
                <span>{busy ? "A enviar..." : "Enviar para a cozinha"}</span>
                <span className="tabular-nums">{fmt(total)}</span>
              </button>
            </form>
          </Sheet>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {view === "done" && (
          <motion.div role="status" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-[var(--bg)] px-6 text-center">
            <motion.span initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: "spring", damping: 16 }} className="flex h-20 w-20 items-center justify-center rounded-full bg-[var(--ink)] text-[var(--bg)]">
              <Check size={34} />
            </motion.span>
            <h2 className="mt-6 text-3xl font-semibold tracking-[-0.03em]">Já está na cozinha</h2>
            <p className={`mt-2 ${MUTED}`}>Pedido {code}</p>
            <button type="button" onClick={() => setView("menu")} className="mt-8 h-14 rounded-full bg-[var(--ink)] px-8 text-sm font-semibold text-[var(--bg)]">Voltar ao menu</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
