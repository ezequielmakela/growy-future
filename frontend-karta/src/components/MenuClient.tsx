"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ShoppingBag, Plus, Minus, X, Check } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import type { Restaurant, Product, CartItem } from "@/types";
import { mediaUrl } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const fmt = (v?: number) =>
  new Intl.NumberFormat("pt-AO", {
    style: "currency",
    currency: "AOA",
    maximumFractionDigits: 0,
  }).format(v || 0);

function hexToRgba(hex: string, alpha: number) {
  const h = (hex || "#101b30").replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

export function MenuClient({ restaurant }: { restaurant: Restaurant }) {
  const sp = useSearchParams();
  const bg = restaurant.branding?.background_color || "#f3f1eb";
  const text = restaurant.branding?.text_color || "#101b30";
  const accent = restaurant.branding?.primary_color || "#b89a62";
  const soft = (a: number) => hexToRgba(text, a);
  const border = (a: number) => hexToRgba(text, a);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [open, setOpen] = useState(false);
  const [success, setSuccess] = useState(false);
  const [table, setTable] = useState(sp.get("table") || "");
  const [whatsapp, setWhatsapp] = useState("");
  const [name, setName] = useState("");
  const [selected, setSelected] = useState<Product | null>(null);
  const [qty, setQty] = useState(1);
  const [activeCat, setActiveCat] = useState<number | "all">("all");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const total = cart.reduce((a, b) => a + b.price * b.quantity, 0);
  const count = cart.reduce((a, b) => a + b.quantity, 0);

  const allProducts = useMemo(
    () => restaurant.categories.flatMap((c) => c.products),
    [restaurant]
  );

  const heroProducts = useMemo(() => {
    const stars = allProducts.filter((p) => p.is_star);
    return stars.length > 0 ? stars : allProducts.slice(0, 3);
  }, [allProducts]);

  const [heroIdx, setHeroIdx] = useState(0);
  const heroProduct =
    heroProducts.length > 0
      ? heroProducts[heroIdx % heroProducts.length]
      : null;

  useEffect(() => {
    if (heroProducts.length < 2) return;
    const t = setInterval(
      () => setHeroIdx((i) => (i + 1) % heroProducts.length),
      5000
    );
    return () => clearInterval(t);
  }, [heroProducts.length]);

  const filtered = useMemo(
    () =>
      activeCat === "all"
        ? restaurant.categories
        : restaurant.categories.filter((c) => c.id === activeCat),
    [restaurant, activeCat]
  );

  const add = (p: Product, q = 1) => {
    setCart((prev) => {
      const ex = prev.find((i) => i.id === p.id);
      if (ex) {
        return prev.map((i) =>
          i.id === p.id ? { ...i, quantity: i.quantity + q } : i
        );
      }
      return [...prev, { ...p, quantity: q }];
    });
  };

  const dec = (id: number) =>
    setCart((prev) =>
      prev
        .map((i) => (i.id === id ? { ...i, quantity: i.quantity - 1 } : i))
        .filter((i) => i.quantity > 0)
    );

  const openProduct = (p: Product) => {
    setSelected(p);
    setQty(1);
  };

  const addFromModal = () => {
    if (!selected) return;
    add(selected, qty);
    setSelected(null);
  };

  const checkout = async () => {
    if (!table.trim()) {
      setError("Insere o número da mesa.");
      return;
    }
    if (cart.length === 0) return;

    setError("");
    setSubmitting(true);
    const API = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

    try {
      const res = await fetch(`${API}/api/karta/${restaurant.slug}/order`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          table_number: table.trim(),
          whatsapp: whatsapp.trim() || null,
          customer_name: name.trim() || null,
          items: cart.map((i) => ({
            product_id: i.id,
            quantity: i.quantity,
          })),
        }),
      });
      if (!res.ok) throw new Error("Falha ao enviar pedido.");
      setSuccess(true);
      setCart([]);
      setOpen(false);
    } catch {
      setError("Não foi possível enviar. Tenta novamente.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="min-h-screen pb-32"
      style={{ backgroundColor: bg, color: text }}
    >
      <header
        className="sticky top-0 z-30 backdrop-blur-xl border-b"
        style={{
          backgroundColor: hexToRgba(bg, 0.92),
          borderColor: border(0.1),
        }}
      >
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center justify-between">
          <div>
            <h1 className="font-display text-lg font-semibold tracking-tight">
              {restaurant.name}
            </h1>
            <p
              className="text-[10px] uppercase tracking-[0.16em]"
              style={{ color: soft(0.55) }}
            >
              Menu digital
            </p>
          </div>
          <button
            onClick={() => setOpen(true)}
            className="relative w-10 h-10 rounded-full flex items-center justify-center"
            style={{ backgroundColor: text, color: bg }}
            aria-label="Abrir carrinho"
          >
            <ShoppingBag size={18} />
            {count > 0 && (
              <span
                className="absolute -top-1 -right-1 w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center"
                style={{ backgroundColor: accent, color: bg }}
              >
                {count}
              </span>
            )}
          </button>
        </div>
      </header>

      {heroProduct && (
        <section className="max-w-lg mx-auto px-4 pt-4">
          <div className="relative w-full h-60 rounded-3xl overflow-hidden">
            <AnimatePresence mode="wait">
              <motion.button
                key={heroProduct.id}
                onClick={() => openProduct(heroProduct)}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-0 text-left"
              >
                {heroProduct.image_url && (
                  <Image
                    src={mediaUrl(heroProduct.image_url)}
                    alt={heroProduct.name}
                    fill
                    unoptimized
                    className="object-cover"
                    priority
                    sizes="500px"
                  />
                )}
                <div
                  className="absolute inset-0"
                  style={{
                    background: `linear-gradient(to top, ${text} 0%, ${hexToRgba(
                      text,
                      0.3
                    )} 45%, transparent 100%)`,
                  }}
                />
                <div className="absolute bottom-4 left-4 right-4">
                  <span
                    className="text-[9px] font-bold uppercase tracking-[0.16em]"
                    style={{ color: accent }}
                  >
                    Produto estrela
                  </span>
                  <h2
                    className="font-display text-2xl font-semibold leading-tight mt-1"
                    style={{ color: bg }}
                  >
                    {heroProduct.name}
                  </h2>
                  <p
                    className="text-xs mt-1 line-clamp-2"
                    style={{ color: hexToRgba(bg, 0.8) }}
                  >
                    {heroProduct.description}
                  </p>
                </div>
              </motion.button>
            </AnimatePresence>

            {heroProducts.length > 1 && (
              <div
                className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 z-10 px-2.5 py-1.5 rounded-full backdrop-blur-md"
                style={{
                  backgroundColor: hexToRgba(text, 0.4),
                  border: `1px solid ${hexToRgba(bg, 0.15)}`,
                }}
              >
                {heroProducts.map((_, i) => (
                  <button
                    key={i}
                    onClick={(e) => {
                      e.stopPropagation();
                      setHeroIdx(i);
                    }}
                    className="h-1 rounded-full transition-all"
                    style={{
                      width: i === heroIdx ? 16 : 4,
                      backgroundColor: i === heroIdx ? bg : hexToRgba(bg, 0.4),
                    }}
                    aria-label={`Ver estrela ${i + 1}`}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      <div
        className="sticky top-[57px] z-20 pt-4 pb-3 backdrop-blur-xl"
        style={{ backgroundColor: hexToRgba(bg, 0.92) }}
      >
        <div className="max-w-lg mx-auto px-4 flex gap-2 overflow-x-auto no-scrollbar">
          {[
            { id: "all" as const, name: "Tudo" },
            ...restaurant.categories.map((c) => ({ id: c.id, name: c.name })),
          ].map((c) => (
            <button
              key={c.id}
              onClick={() => setActiveCat(c.id)}
              className="px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-colors"
              style={
                activeCat === c.id
                  ? { backgroundColor: text, color: bg }
                  : {
                      backgroundColor: "white",
                      border: `1px solid ${border(0.1)}`,
                      color: soft(0.7),
                    }
              }
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 pt-2 space-y-8">
        {filtered.map((cat) => (
          <div key={cat.id}>
            <h3
              className="text-xs font-semibold uppercase tracking-[0.16em] mb-3"
              style={{ color: soft(0.55) }}
            >
              {cat.name}
            </h3>
            <div className="space-y-3">
              {cat.products.map((p) => (
                <button
                  key={p.id}
                  onClick={() => openProduct(p)}
                  className="w-full text-left flex gap-4 p-3 bg-white rounded-2xl active:scale-[0.99] transition-transform"
                  style={{ border: `1px solid ${border(0.05)}` }}
                >
                  <div
                    className="relative w-24 h-24 rounded-xl overflow-hidden shrink-0"
                    style={{ backgroundColor: bg }}
                  >
                    {p.image_url && (
                      <Image
                        src={mediaUrl(p.image_url)}
                        alt={p.name}
                        fill
                        unoptimized
                        className="object-cover"
                        sizes="96px"
                      />
                    )}
                  </div>
                  <div className="flex-1 flex flex-col justify-between py-0.5">
                    <div>
                      <h4
                        className="font-display text-[15px] font-semibold leading-tight"
                        style={{ color: text }}
                      >
                        {p.name}
                      </h4>
                      <p
                        className="text-[12px] line-clamp-2 mt-1"
                        style={{ color: soft(0.55) }}
                      >
                        {p.description}
                      </p>
                    </div>
                    <div className="flex justify-between items-center mt-2">
                      <span
                        className="text-sm font-semibold"
                        style={{ color: text }}
                      >
                        {fmt(p.price)}
                      </span>
                      <span
                        className="w-7 h-7 rounded-full flex items-center justify-center"
                        style={{ backgroundColor: text, color: bg }}
                      >
                        <Plus size={14} strokeWidth={3} />
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <AnimatePresence>
        {count > 0 && !open && (
          <motion.div
            initial={{ y: 100 }}
            animate={{ y: 0 }}
            exit={{ y: 100 }}
            className="fixed bottom-4 inset-x-4 z-40 max-w-lg mx-auto"
          >
            <Button
              onClick={() => setOpen(true)}
              className="w-full py-6 px-5 rounded-2xl font-semibold text-sm flex items-center justify-between"
              style={{ backgroundColor: text, color: bg }}
            >
              <span>Ver pedido · {count}</span>
              <span>{fmt(total)}</span>
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selected && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelected(null)}
              className="fixed inset-0 z-50 backdrop-blur-sm"
              style={{ backgroundColor: hexToRgba(text, 0.4) }}
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 250 }}
              className="fixed bottom-0 inset-x-0 z-50 rounded-t-3xl max-h-[90vh] overflow-y-auto max-w-lg mx-auto"
              style={{ backgroundColor: bg }}
            >
              <div className="relative h-60 w-full">
                {selected.image_url && (
                  <Image
                    src={mediaUrl(selected.image_url)}
                    alt={selected.name}
                    fill
                    unoptimized
                    className="object-cover"
                    sizes="500px"
                  />
                )}
                <button
                  onClick={() => setSelected(null)}
                  className="absolute top-4 right-4 w-9 h-9 rounded-full backdrop-blur flex items-center justify-center"
                  style={{ backgroundColor: hexToRgba(bg, 0.9), color: text }}
                  aria-label="Fechar"
                >
                  <X size={16} />
                </button>
              </div>
              <div className="p-6 pb-32">
                <p
                  className="text-[10px] uppercase tracking-[0.16em] font-semibold mb-2"
                  style={{ color: soft(0.55) }}
                >
                  {selected.is_star ? "Produto estrela" : "Produto"}
                </p>
                <h2 className="font-display text-3xl font-semibold leading-tight mb-2">
                  {selected.name}
                </h2>
                <p
                  className="text-sm leading-relaxed mb-4"
                  style={{ color: soft(0.7) }}
                >
                  {selected.description}
                </p>
                <p
                  className="font-display text-2xl font-semibold mb-6"
                  style={{ color: accent }}
                >
                  {fmt(selected.price)}
                </p>

                {selected.suggested_pair && (
                  <div
                    className="mb-6 p-4 rounded-2xl bg-white"
                    style={{ border: `1px solid ${border(0.05)}` }}
                  >
                    <p
                      className="text-[10px] uppercase tracking-[0.16em] font-semibold mb-3"
                      style={{ color: soft(0.55) }}
                    >
                      Vai bem com
                    </p>
                    <div className="flex items-center gap-3">
                      <div
                        className="relative w-12 h-12 rounded-xl overflow-hidden shrink-0"
                        style={{ backgroundColor: bg }}
                      >
                        {selected.suggested_pair.image_url && (
                          <Image
                            src={mediaUrl(selected.suggested_pair.image_url)}
                            alt={selected.suggested_pair.name}
                            fill
                            unoptimized
                            className="object-cover"
                            sizes="48px"
                          />
                        )}
                      </div>
                      <div className="flex-1">
                        <p
                          className="text-sm font-medium leading-tight"
                          style={{ color: text }}
                        >
                          {selected.suggested_pair.name}
                        </p>
                        <p className="text-xs" style={{ color: soft(0.55) }}>
                          {fmt(selected.suggested_pair.price)}
                        </p>
                      </div>
                      <Button
                        onClick={() =>
                          add({
                            id: selected.suggested_pair!.id,
                            name: selected.suggested_pair!.name,
                            description: "",
                            price: selected.suggested_pair!.price,
                            image_url: selected.suggested_pair!.image_url,
                            is_star: false,
                          })
                        }
                        className="px-4 py-2 rounded-full text-xs font-semibold"
                        style={{ backgroundColor: text, color: bg }}
                      >
                        Adicionar
                      </Button>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <div
                    className="flex items-center gap-4 bg-white rounded-full px-4 py-2"
                    style={{ border: `1px solid ${border(0.1)}` }}
                  >
                    <button
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      style={{ color: soft(0.6) }}
                      aria-label="Menos"
                    >
                      <Minus size={16} />
                    </button>
                    <span className="font-semibold w-4 text-center">{qty}</span>
                    <button
                      onClick={() => setQty((q) => q + 1)}
                      style={{ color: soft(0.6) }}
                      aria-label="Mais"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                  <Button
                    onClick={addFromModal}
                    className="px-6 py-3 rounded-full text-sm font-semibold flex items-center gap-2"
                    style={{ backgroundColor: text, color: bg }}
                  >
                    Adicionar · {fmt(selected.price * qty)}
                  </Button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-50 backdrop-blur-sm"
              style={{ backgroundColor: hexToRgba(text, 0.4) }}
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 250 }}
              className="fixed bottom-0 inset-x-0 z-50 rounded-t-3xl max-h-[90vh] overflow-y-auto max-w-lg mx-auto"
              style={{ backgroundColor: bg }}
            >
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="font-display text-2xl font-semibold">
                    Teu pedido
                  </h2>
                  <button
                    onClick={() => setOpen(false)}
                    className="w-9 h-9 rounded-full flex items-center justify-center"
                    style={{ backgroundColor: border(0.06) }}
                    aria-label="Fechar"
                  >
                    <X size={16} />
                  </button>
                </div>

                <div className="space-y-3 mb-6">
                  {cart.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between py-2"
                      style={{ borderBottom: `1px solid ${border(0.05)}` }}
                    >
                      <div className="flex-1 pr-4">
                        <p className="text-sm font-medium">{item.name}</p>
                        <p className="text-xs" style={{ color: soft(0.55) }}>
                          {fmt(item.price * item.quantity)}
                        </p>
                      </div>
                      <div
                        className="flex items-center gap-3 bg-white rounded-full px-3 py-1"
                        style={{ border: `1px solid ${border(0.1)}` }}
                      >
                        <button
                          onClick={() => dec(item.id)}
                          style={{ color: soft(0.6) }}
                          aria-label="Menos"
                        >
                          <Minus size={14} />
                        </button>
                        <span className="text-sm font-semibold w-4 text-center">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => add(item)}
                          style={{ color: soft(0.6) }}
                          aria-label="Mais"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="space-y-3">
                  <Input
                    type="text"
                    value={table}
                    onChange={(e) => setTable(e.target.value)}
                    placeholder="Número da mesa"
                    className="w-full rounded-2xl px-4 py-6 text-sm"
                    style={{
                      border: `1px solid ${border(0.1)}`,
                      color: text,
                      backgroundColor: "white",
                    }}
                  />

                  <div
                    className="p-4 bg-white rounded-2xl"
                    style={{ border: `1px solid ${border(0.05)}` }}
                  >
                    <p
                      className="text-[10px] uppercase tracking-[0.16em] font-semibold mb-1"
                      style={{ color: soft(0.55) }}
                    >
                      Oferta
                    </p>
                    <p
                      className="text-xs mb-3 leading-relaxed"
                      style={{ color: soft(0.7) }}
                    >
                      Deixa o teu contacto e ganha um café na próxima visita.
                    </p>
                    <div className="space-y-2">
                      <Input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Nome"
                        className="w-full rounded-xl px-3 py-5 text-sm"
                        style={{
                          backgroundColor: bg,
                          border: `1px solid ${border(0.1)}`,
                          color: text,
                        }}
                      />
                      <Input
                        type="tel"
                        value={whatsapp}
                        onChange={(e) => setWhatsapp(e.target.value)}
                        placeholder="WhatsApp"
                        className="w-full rounded-xl px-3 py-5 text-sm"
                        style={{
                          backgroundColor: bg,
                          border: `1px solid ${border(0.1)}`,
                          color: text,
                        }}
                      />
                    </div>
                  </div>

                  {error && (
                    <p className="text-xs font-medium text-[#c76b5e] px-1">
                      {error}
                    </p>
                  )}

                  <Button
                    onClick={checkout}
                    disabled={submitting}
                    className="w-full py-7 rounded-2xl font-semibold text-sm flex items-center justify-between px-6 disabled:opacity-60"
                    style={{ backgroundColor: text, color: bg }}
                  >
                    <span>
                      {submitting ? "A enviar..." : "Confirmar pedido"}
                    </span>
                    <span>{fmt(total)}</span>
                  </Button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {success && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex flex-col items-center justify-center p-6 text-center"
            style={{ backgroundColor: bg }}
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", damping: 12 }}
              className="w-20 h-20 rounded-full flex items-center justify-center mb-6"
              style={{ backgroundColor: accent }}
            >
              <Check size={40} style={{ color: bg }} strokeWidth={3} />
            </motion.div>
            <h2 className="font-display text-3xl font-semibold mb-2">
              Pedido recebido
            </h2>
            <p
              className="text-sm max-w-xs leading-relaxed"
              style={{ color: soft(0.55) }}
            >
              A cozinha já foi notificada. Aproveita a experiência.
            </p>
            <Button
              onClick={() => setSuccess(false)}
              className="mt-8 px-8 py-6 rounded-full text-sm font-semibold"
              style={{ backgroundColor: text, color: bg }}
            >
              Voltar ao menu
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
