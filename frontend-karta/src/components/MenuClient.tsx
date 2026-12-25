"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Minus, Plus, ShoppingBag, X } from "lucide-react";
import type { CartItem, Product, Restaurant } from "@/types";
import { API, mediaUrl } from "@/lib/api";

const EASE = [0.22, 1, 0.36, 1] as const;
const fmt = (v: number) =>
  `${String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, " ")} Kz`;

function Photo({ src, alt, sizes }: { src?: string | null; alt: string; sizes: string }) {
  return src ? (
    <Image
      src={mediaUrl(src)}
      alt={alt}
      fill
      unoptimized
      sizes={sizes}
      className="object-cover"
    />
  ) : null;
}

function Stepper({
  value,
  onMinus,
  onPlus,
  small,
}: {
  value: number;
  onMinus: () => void;
  onPlus: () => void;
  small?: boolean;
}) {
  return (
    <div className="flex shrink-0 items-center rounded-full bg-black/[0.05]">
      <button
        onClick={onMinus}
        aria-label="Menos"
        className={`flex items-center justify-center ${small ? "h-8 w-8" : "h-10 w-10"}`}
      >
        <Minus size={small ? 13 : 15} />
      </button>
      <span
        className={`text-center font-semibold tabular-nums ${
          small ? "w-4 text-xs" : "w-5 text-sm"
        }`}
      >
        {value}
      </span>
      <button
        onClick={onPlus}
        aria-label="Mais"
        className={`flex items-center justify-center ${small ? "h-8 w-8" : "h-10 w-10"}`}
      >
        <Plus size={small ? 13 : 15} />
      </button>
    </div>
  );
}

function Sheet({
  onClose,
  label,
  children,
}: {
  onClose: () => void;
  label: string;
  children: React.ReactNode;
}) {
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
      <motion.div
        variants={{ out: { opacity: 0 }, in: { opacity: 1 } }}
        onClick={onClose}
        className="absolute inset-0 bg-black/45 backdrop-blur-sm"
      />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        data-lenis-prevent
        variants={{ out: { y: "100%" }, in: { y: 0 } }}
        transition={{ duration: 0.45, ease: EASE }}
        className="absolute inset-x-0 bottom-0 mx-auto max-h-[92svh] max-w-lg overflow-y-auto overscroll-contain rounded-t-[32px] bg-[var(--bg)]"
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

export function MenuClient({ restaurant }: { restaurant: Restaurant }) {
  const sp = useSearchParams();
  const colors = {
    "--bg": restaurant.branding?.background_color || "#F3F1EB",
    "--ink": restaurant.branding?.text_color || "#101B30",
    "--accent": restaurant.branding?.primary_color || "#B89A62",
  } as React.CSSProperties;

  const tableFromQr = sp.get("table") || "";
  const [cart, setCart] = useState<CartItem[]>([]);
  const [view, setView] = useState<"menu" | "cart" | "done">("menu");
  const [selected, setSelected] = useState<Product | null>(null);
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState("");
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [category, setCategory] = useState<number | "all">("all");
  const [form, setForm] = useState({
    table: tableFromQr,
    name: "",
    whatsapp: "",
    consent: false,
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState("");

  const products = useMemo(
    () => restaurant.categories.flatMap((c) => c.products),
    [restaurant]
  );
  const stars = useMemo(() => {
    const s = products.filter((p) => p.is_star);
    return s.length ? s : products.slice(0, 1);
  }, [products]);

  const count = cart.reduce((a, i) => a + i.quantity, 0);
  const total = cart.reduce((a, i) => a + i.price * i.quantity, 0);

  const suggestions = useMemo(() => {
    const inCart = new Set(cart.map((i) => i.id));
    const ids = cart
      .map((i) => products.find((p) => p.id === i.id)?.suggested_pair?.id)
      .filter((id): id is number => !!id && !inCart.has(id));
    return [...new Set(ids)]
      .map((id) => products.find((p) => p.id === id))
      .filter((p): p is Product => !!p)
      .slice(0, 3);
  }, [cart, products]);

  const change = (p: Product, delta: number) =>
    setCart((prev) => {
      const found = prev.find((i) => i.id === p.id);
      if (!found)
        return delta > 0
          ? [...prev, { ...p, quantity: Math.min(delta, 50) }]
          : prev;
      return prev
        .map((i) =>
          i.id === p.id
            ? { ...i, quantity: Math.min(i.quantity + delta, 50) }
            : i
        )
        .filter((i) => i.quantity > 0);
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

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const whatsapp = form.whatsapp.replace(/[^\d+]/g, "");
    if (whatsapp && !/^\+?\d{9,15}$/.test(whatsapp))
      return setError("Confirma o número de WhatsApp.");
    if (whatsapp && !form.consent)
      return setError("Marca a autorização, ou apaga o número.");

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
          items: cart.map((i) => ({
            product_id: i.id,
            quantity: i.quantity,
            notes: notes[i.id]?.trim() || null,
          })),
        }),
      });
      if (!res.ok) throw new Error();
      setCode((await res.json()).order_code);
      setCart([]);
      setNotes({});
      setView("done");
    } catch {
      setError("Não foi possível enviar. Tenta de novo ou chama a equipa.");
    } finally {
      setBusy(false);
    }
  };

  const field =
    "h-[52px] w-full rounded-2xl bg-white px-4 text-base outline-none focus:ring-2 focus:ring-[var(--accent)]";
  const primary =
    "flex h-14 w-full items-center justify-between rounded-full bg-[var(--ink)] px-6 text-sm font-semibold text-[var(--bg)] active:scale-[0.98] disabled:opacity-50";

  return (
    <div style={colors} className="min-h-screen bg-[var(--bg)] pb-32 text-[var(--ink)]">
      {/* HEADER */}
      <header className="sticky top-0 z-30 bg-[var(--bg)]/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-5 py-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] opacity-45">
              Menu digital
            </p>
            <h1 className="font-display text-2xl font-semibold tracking-[-0.02em]">
              {restaurant.name}
            </h1>
          </div>
          <button
            onClick={() => setView("cart")}
            className="relative flex h-11 w-11 items-center justify-center rounded-full bg-[var(--ink)] text-[var(--bg)]"
            aria-label="Abrir pedido"
          >
            <ShoppingBag size={18} />
            {count > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--accent)] text-[10px] font-bold text-[var(--ink)]">
                {count}
              </span>
            )}
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-2xl">
        {/* HERO */}
        {stars.length > 0 && (
          <section className="px-5 pt-2">
            <div className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1">
              {stars.map((p) => (
                <button
                  key={p.id}
                  onClick={() => open(p)}
                  className={`relative h-64 shrink-0 snap-center overflow-hidden rounded-[24px] bg-[var(--ink)] text-left ${
                    stars.length > 1 ? "w-[88%]" : "w-full"
                  }`}
                >
                  <Photo src={p.image_url} alt={p.name} sizes="500px" />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
                  <span className="absolute inset-x-5 bottom-5 text-white">
                    <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--accent)]">
                      Destaque
                    </span>
                    <span className="mt-1 block font-display text-2xl font-semibold leading-tight">
                      {p.name}
                    </span>
                    <span className="mt-1 block text-sm text-white/70">
                      {fmt(p.price)}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* CATEGORIES */}
        <nav className="no-scrollbar sticky top-[73px] z-20 flex gap-2 overflow-x-auto bg-[var(--bg)]/95 px-5 py-4 backdrop-blur-xl">
          <button
            onClick={() => setCategory("all")}
            className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
              category === "all"
                ? "bg-[var(--ink)] text-[var(--bg)]"
                : "border border-[var(--ink)]/12 opacity-60"
            }`}
          >
            Tudo
          </button>
          {restaurant.categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setCategory(c.id)}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                category === c.id
                  ? "bg-[var(--ink)] text-[var(--bg)]"
                  : "border border-[var(--ink)]/12 opacity-60"
              }`}
            >
              {c.name}
            </button>
          ))}
        </nav>

        {/* PRODUCTS */}
        <div className="px-5">
          {restaurant.categories
            .filter((c) => (category === "all" || c.id === category) && c.products.length)
            .map((c) => (
              <section key={c.id} className="pb-8">
                <h2 className="mb-4 font-display text-xl font-semibold tracking-tight">
                  {c.name}
                </h2>
                <div className="grid grid-cols-2 gap-3">
                  {c.products.map((p) => (
                    <motion.button
                      key={p.id}
                      onClick={() => open(p)}
                      initial={{ opacity: 0, y: 12 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.4, ease: EASE }}
                      className="group flex flex-col text-left"
                    >
                      <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-black/[0.04]">
                        <Photo
                          src={p.image_url}
                          alt={p.name}
                          sizes="(max-width: 640px) 50vw, 300px"
                        />
                      </div>
                      <div className="mt-2 flex items-start justify-between gap-2 px-0.5">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold leading-tight">
                            {p.name}
                          </p>
                          <p className="mt-0.5 text-xs font-medium opacity-55">
                            {fmt(p.price)}
                          </p>
                        </div>
                        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--ink)] text-[var(--bg)]">
                          <Plus size={14} strokeWidth={2.5} />
                        </span>
                      </div>
                    </motion.button>
                  ))}
                </div>
              </section>
            ))}
        </div>
      </div>

      {/* STICKY CART */}
      <AnimatePresence>
        {count > 0 && view === "menu" && (
          <motion.div
            initial={{ y: 100 }}
            animate={{ y: 0 }}
            exit={{ y: 100 }}
            transition={{ duration: 0.4, ease: EASE }}
            className="fixed inset-x-4 bottom-4 z-30 mx-auto max-w-lg"
          >
            <button onClick={() => setView("cart")} className={`${primary} shadow-2xl`}>
              <span className="flex items-center gap-2">
                <ShoppingBag size={17} /> Ver pedido · {count}
              </span>
              <span className="tabular-nums">{fmt(total)}</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* PRODUCT SHEET */}
      <AnimatePresence>
        {selected && (
          <Sheet label={selected.name} onClose={() => setSelected(null)}>
            <div className="relative h-[36svh] bg-black/[0.05]">
              <Photo src={selected.image_url} alt={selected.name} sizes="500px" />
              <button
                onClick={() => setSelected(null)}
                aria-label="Fechar"
                className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white text-black"
              >
                <X size={17} />
              </button>
            </div>
            <div className="p-5">
              <h2 className="font-display text-3xl font-semibold leading-tight tracking-tight">
                {selected.name}
              </h2>
              <p className="mt-2 text-base opacity-60">{selected.description}</p>
              <p className="mt-4 font-display text-2xl font-semibold text-[var(--accent)]">
                {fmt(selected.price)}
              </p>

              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={200}
                placeholder="Observação (ex.: sem cebola)"
                className={`${field} mt-5`}
              />

              <div className="mt-4 flex items-center gap-3">
                <Stepper
                  value={qty}
                  onMinus={() => setQty((q) => Math.max(1, q - 1))}
                  onPlus={() => setQty((q) => Math.min(50, q + 1))}
                />
                <button onClick={addSelected} className={`${primary} !flex-1`}>
                  <span>Adicionar</span>
                  <span className="tabular-nums">
                    {fmt(selected.price * qty)}
                  </span>
                </button>
              </div>
            </div>
          </Sheet>
        )}
      </AnimatePresence>

      {/* CART SHEET */}
      <AnimatePresence>
        {view === "cart" && (
          <Sheet label="O teu pedido" onClose={() => setView("menu")}>
            <form onSubmit={submit} className="p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-2xl font-semibold">O teu pedido</h2>
                <button
                  type="button"
                  onClick={() => setView("menu")}
                  aria-label="Fechar"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-black/[0.05]"
                >
                  <X size={17} />
                </button>
              </div>

              {cart.length === 0 && (
                <p className="py-8 text-center opacity-50">O pedido está vazio.</p>
              )}

              <ul className="space-y-3">
                {cart.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center gap-3 rounded-2xl bg-white p-3"
                  >
                    <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-black/[0.05]">
                      <Photo src={item.image_url} alt="" sizes="64px" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">
                        {item.name}
                      </span>
                      <span className="block text-sm opacity-50">
                        {fmt(item.price * item.quantity)}
                      </span>
                    </span>
                    <Stepper
                      value={item.quantity}
                      onMinus={() => change(item, -1)}
                      onPlus={() => change(item, 1)}
                      small
                    />
                  </li>
                ))}
              </ul>

              {suggestions.length > 0 && (
                <div className="mt-6">
                  <p className="mb-2 text-sm font-semibold">Costuma pedir com</p>
                  <div className="no-scrollbar flex gap-3 overflow-x-auto">
                    {suggestions.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => change(p, 1)}
                        className="w-32 shrink-0 rounded-2xl bg-white p-2 text-left active:scale-95"
                      >
                        <span className="relative block h-24 overflow-hidden rounded-xl bg-black/[0.05]">
                          <Photo src={p.image_url} alt={p.name} sizes="128px" />
                          <span className="absolute bottom-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-[var(--ink)] text-[var(--bg)]">
                            <Plus size={14} />
                          </span>
                        </span>
                        <span className="mt-1.5 block truncate px-1 text-xs font-semibold">
                          {p.name}
                        </span>
                        <span className="block px-1 pb-0.5 text-[11px] opacity-50">
                          {fmt(p.price)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-6 space-y-2">
                <label className="flex h-[52px] items-center gap-3 rounded-2xl bg-white px-4 focus-within:ring-2 focus-within:ring-[var(--accent)]">
                  <span className="text-sm opacity-50">Mesa</span>
                  <input
                    required
                    value={form.table}
                    onChange={(e) => setForm({ ...form, table: e.target.value })}
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="Número"
                    className="min-w-0 flex-1 bg-transparent text-right text-base font-semibold outline-none"
                  />
                </label>

                <p className="pt-3 font-display text-lg font-semibold">
                  Queres um café na próxima visita?{" "}
                  <span className="whitespace-nowrap text-[var(--accent)]">
                    É nosso.
                  </span>
                </p>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  autoComplete="name"
                  maxLength={80}
                  placeholder="Nome"
                  aria-label="Nome"
                  className={field}
                />
                <input
                  value={form.whatsapp}
                  onChange={(e) =>
                    setForm({ ...form, whatsapp: e.target.value })
                  }
                  type="tel"
                  autoComplete="tel"
                  placeholder="WhatsApp (opcional)"
                  aria-label="WhatsApp"
                  className={field}
                />
                {form.whatsapp && (
                  <label className="flex items-start gap-3 px-1 py-2 text-[13px] opacity-70">
                    <input
                      type="checkbox"
                      checked={form.consent}
                      onChange={(e) =>
                        setForm({ ...form, consent: e.target.checked })
                      }
                      className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--ink)]"
                    />
                    Aceito que {restaurant.name} guarde o meu número e me envie
                    ofertas por WhatsApp.
                  </label>
                )}
              </div>

              <p role="alert" className="min-h-6 py-2 text-sm text-[#b4473a]">
                {error}
              </p>

              <button disabled={busy || cart.length === 0} className={primary}>
                <span>{busy ? "A enviar..." : "Confirmar pedido"}</span>
                <span className="tabular-nums">{fmt(total)}</span>
              </button>
            </form>
          </Sheet>
        )}
      </AnimatePresence>

      {/* SUCCESS */}
      <AnimatePresence>
        {view === "done" && (
          <motion.div
            role="status"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-[var(--bg)] px-6 text-center"
          >
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", damping: 14 }}
              className="flex h-20 w-20 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--bg)]"
            >
              <Check size={38} strokeWidth={3} />
            </motion.span>
            <h2 className="mt-6 font-display text-4xl font-semibold tracking-tight">
              Já está na cozinha.
            </h2>
            <p className="mt-2 opacity-50">Pedido {code}</p>
            <button
              onClick={() => setView("menu")}
              className="mt-8 h-14 rounded-full bg-[var(--ink)] px-8 text-sm font-semibold text-[var(--bg)]"
            >
              Voltar ao menu
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
