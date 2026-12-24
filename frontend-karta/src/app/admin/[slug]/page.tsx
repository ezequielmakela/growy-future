"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Image from "next/image";
import {
  LayoutDashboard,
  Utensils,
  Tag,
  QrCode,
  Palette,
  Plus,
  DollarSign,
  ShoppingBag,
  TrendingUp,
  Trash2,
  Pencil,
  Star,
  type LucideIcon,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { motion } from "framer-motion";

import type {
  AdminStats,
  CategorySimple,
  Product,
  Restaurant,
} from "@/types";
import { authFetch } from "@/lib/session";
import { API, mediaUrl } from "@/lib/api";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const fmt = (v?: number) =>
  new Intl.NumberFormat("pt-AO", {
    style: "currency",
    currency: "AOA",
    maximumFractionDigits: 0,
  }).format(v || 0);

type Tab = "overview" | "menu" | "categories" | "qr" | "brand";

interface ProductForm {
  name: string;
  description: string;
  price: string;
  cost_price: string;
  image_url: string;
  category_id: string;
  is_star: boolean;
}

const EMPTY_FORM: ProductForm = {
  name: "",
  description: "",
  price: "",
  cost_price: "",
  image_url: "",
  category_id: "",
  is_star: false,
};

export default function AdminPage() {
  const { slug } = useParams<{ slug: string }>();
  const [tab, setTab] = useState<Tab>("overview");
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategorySimple[]>([]);
  const [loading, setLoading] = useState(true);

  const [productModal, setProductModal] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductForm>(EMPTY_FORM);
  const [categoryForm, setCategoryForm] = useState({ name: "" });
  const [colors, setColors] = useState({
    primary: "#b89a62",
    background: "#f3f1eb",
    text: "#101b30",
  });
  const [uploading, setUploading] = useState(false);
  const [logo, setLogo] = useState("");

  const loadAll = useCallback(async () => {
    if (!slug) return;
    try {
      const [r, s, p, c] = await Promise.all([
        authFetch(`${API}/api/admin/${slug}/restaurant`)
          .then((x) => (x.ok ? x.json() : null))
          .catch(() => null),
        authFetch(`${API}/api/admin/${slug}/dashboard`)
          .then((x) => (x.ok ? x.json() : null))
          .catch(() => null),
        authFetch(`${API}/api/admin/${slug}/products`)
          .then((x) => (x.ok ? x.json() : []))
          .catch(() => []),
        authFetch(`${API}/api/admin/${slug}/categories`)
          .then((x) => (x.ok ? x.json() : []))
          .catch(() => []),
      ]);

      if (r) {
        const rest = r as Restaurant;
        setRestaurant(rest);
        setColors({
          primary: rest.branding?.primary_color || "#b89a62",
          background: rest.branding?.background_color || "#f3f1eb",
          text: rest.branding?.text_color || "#101b30",
        });
        setLogo((rest.branding as { logo_url?: string } | undefined)?.logo_url || "");
      }
      if (s) setStats(s as AdminStats);
      setProducts((p as Product[]) || []);
      setCategories((c as CategorySimple[]) || []);
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    const run = async () => {
      await Promise.resolve();
      if (active) await loadAll();
    };
    void run();
    const t = setInterval(() => {
      void run();
    }, 15000);
    return () => {
      active = false;
      clearInterval(t);
    };
  }, [slug, loadAll]);

  const openNew = () => {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      category_id: categories[0]?.id?.toString() || "",
    });
    setProductModal(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({
      name: p.name,
      description: p.description || "",
      price: String(p.price),
      cost_price: String(p.cost_price ?? ""),
      image_url: p.image_url || "",
      category_id: String(p.category_id ?? ""),
      is_star: Boolean(p.is_star),
    });
    setProductModal(true);
  };

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = {
      name: form.name.trim(),
      description: form.description.trim(),
      price: parseFloat(form.price) || 0,
      cost_price: parseFloat(form.cost_price) || 0,
      category_id: parseInt(form.category_id, 10),
      image_url: form.image_url || null,
      is_star: form.is_star,
    };

    if (editing) {
      await authFetch(`${API}/api/admin/products/${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    } else {
      await authFetch(`${API}/api/admin/${slug}/products`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    }

    setProductModal(false);
    await loadAll();
  };

  const deleteProduct = async (id: number) => {
    if (!confirm("Remover este produto?")) return;
    await authFetch(`${API}/api/admin/products/${id}`, { method: "DELETE" });
    await loadAll();
  };

  const addCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryForm.name.trim()) return;
    await authFetch(`${API}/api/admin/${slug}/categories`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: categoryForm.name.trim(),
        sort_order: categories.length + 1,
      }),
    });
    setCategoryForm({ name: "" });
    await loadAll();
  };

  const deleteCategory = async (id: number) => {
    if (!confirm("Remover esta categoria?")) return;
    await authFetch(`${API}/api/admin/categories/${id}`, { method: "DELETE" });
    await loadAll();
  };

  const saveBrand = async () => {
    await authFetch(`${API}/api/admin/${slug}/branding`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        primary_color: colors.primary,
        background_color: colors.background,
        text_color: colors.text,
        logo_url: logo || undefined,
      }),
    });
    await loadAll();
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await authFetch(`${API}/api/admin/${slug}/upload-image`, {
        method: "POST",
        body: fd,
      });
      const data: { url?: string } = await res.json();
      if (data.url) setForm((f) => ({ ...f, image_url: data.url as string }));
    } finally {
      setUploading(false);
    }
  };

  const uploadLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    const res = await authFetch(`${API}/api/admin/${slug}/upload-image`, { method: "POST", body: fd });
    const data: { url?: string; detail?: string } = await res.json();
    if (data.url) setLogo(data.url);
    else alert(data.detail || "Não foi possível carregar o logótipo.");
  };

  const menuUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/karta/${slug}`
      : "";

  const qrUrl = (data: string) =>
    `https://api.qrserver.com/v1/create-qr-code/?size=300x300&margin=0&data=${encodeURIComponent(
      data
    )}`;

  const marginInfo = (p: Product) => {
    const price = Number(p.price) || 0;
    const cost = Number(p.cost_price) || 0;
    const mc = price - cost;
    const mcPct = price > 0 ? (mc / price) * 100 : 0;

    if (cost <= 0) {
      return { mc, mcPct, label: "CMV em falta", tone: "amber" as const };
    }
    if (mc <= 0) {
      return { mc, mcPct, label: "Margem negativa", tone: "red" as const };
    }
    if (mcPct < 40) {
      return { mc, mcPct, label: "Margem baixa", tone: "amber" as const };
    }
    return { mc, mcPct, label: "Boa margem", tone: "green" as const };
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f3f1eb] text-sm text-[#101b30]/50">
        A carregar...
      </div>
    );
  }

  const nav: { key: Tab; label: string; short: string; icon: LucideIcon }[] = [
    { key: "overview", label: "Visão geral", short: "Início", icon: LayoutDashboard },
    { key: "menu", label: "Cardápio", short: "Menu", icon: Utensils },
    { key: "categories", label: "Categorias", short: "Secções", icon: Tag },
    { key: "qr", label: "QR Codes", short: "QR", icon: QrCode },
    { key: "brand", label: "Identidade", short: "Marca", icon: Palette },
  ];

  const topProducts = stats?.top_products?.slice(0, 3) ?? [];
  const title = nav.find((n) => n.key === tab)?.label;

  const PANEL = "rounded-3xl bg-white p-5 shadow-[0_20px_50px_-35px_rgba(16,27,48,0.35)] sm:p-7";
  const FIELD =
    "h-12 w-full rounded-2xl bg-[#101b30]/[0.04] px-4 text-base text-[#101b30] outline-none transition focus:bg-white focus:ring-2 focus:ring-[#b89a62]";
  const PRIMARY =
    "inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#101b30] px-6 text-sm font-semibold text-[#f3f1eb] transition active:scale-[0.97]";
  const ICON_BTN = "flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-[#101b30]/5";
  const LABEL = "mb-1.5 block text-sm text-[#101b30]/55";
  const TONES = {
    green: "bg-[#5a9e77]/15 text-[#2f7350]",
    red: "bg-[#c76b5e]/15 text-[#a8473a]",
    amber: "bg-[#b89a62]/18 text-[#80652f]",
  };

  return (
    <div className="min-h-screen bg-[#f3f1eb] text-[#101b30] md:flex">
      {/* navegação: barra lateral no desktop, barra inferior no telemóvel */}
      <aside className="md:sticky md:top-0 md:flex md:h-screen md:w-64 md:shrink-0 md:flex-col md:p-4">
        <div className="px-5 pt-6 md:px-3 md:pt-3">
          <p className="font-display text-lg font-semibold leading-tight">{restaurant?.name || "Restaurante"}</p>
          <p className="text-xs text-[#101b30]/45">Growy OS</p>
        </div>

        <nav className="fixed inset-x-3 bottom-3 z-40 flex justify-between rounded-full bg-[#101b30] p-1.5 shadow-2xl md:static md:mt-8 md:flex-col md:gap-1 md:rounded-none md:bg-transparent md:p-0 md:shadow-none">
          {nav.map((n) => {
            const Icon = n.icon;
            const active = tab === n.key;
            return (
              <button
                key={n.key}
                onClick={() => setTab(n.key)}
                aria-current={active ? "page" : undefined}
                className={`relative flex flex-1 flex-col items-center gap-0.5 rounded-full py-2 text-[10px] font-medium transition-colors md:flex-none md:flex-row md:gap-3 md:px-4 md:py-3 md:text-sm ${
                  active ? "text-[#101b30] md:text-[#f3f1eb]" : "text-white/55 md:text-[#101b30]/60"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="admin-tab"
                    className="absolute inset-0 rounded-full bg-[#f3f1eb] md:bg-[#101b30]"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  />
                )}
                <Icon size={17} strokeWidth={1.75} className="relative" />
                <span className="relative md:hidden">{n.short}</span>
                <span className="relative hidden md:inline">{n.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-8 pb-28 md:p-10">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <h1 className="font-display text-4xl font-semibold tracking-[-0.03em]">{title}</h1>
          {tab === "menu" && (
            <button onClick={openNew} className={PRIMARY}>
              <Plus size={16} /> Novo produto
            </button>
          )}
        </header>

        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          {tab === "overview" && !stats && (
            <p className={`${PANEL} text-sm text-[#101b30]/55`}>Não foi possível carregar os dados. Tentamos de novo em breve.</p>
          )}

          {tab === "overview" && stats && (
            <div className="space-y-4">
              <div className="rounded-3xl bg-[#101b30] p-6 text-[#f3f1eb] sm:p-8">
                <p className="text-sm text-white/50">Faturamento hoje</p>
                <p className="mt-2 font-display text-[clamp(2.25rem,10vw,3.75rem)] font-semibold leading-none tracking-tight tabular-nums">
                  {fmt(stats.revenue_today)}
                </p>
                <p className="mt-3 text-sm text-[#b89a62]">{stats.total_orders_today ?? 0} {stats.total_orders_today === 1 ? "pedido" : "pedidos"} hoje</p>

                <div className="mt-6 h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={stats.chart_data || []} margin={{ top: 10, right: 8, left: 8, bottom: 0 }}>
                      <defs>
                        <linearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#b89a62" stopOpacity={0.4} />
                          <stop offset="95%" stopColor="#b89a62" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="name" interval={0} padding={{ left: 10, right: 10 }} tick={{ fill: "#858b94", fontSize: 11 }} axisLine={false} tickLine={false} />
                      <Tooltip
                        contentStyle={{ backgroundColor: "#f3f1eb", border: "none", borderRadius: 14, color: "#101b30", fontSize: 12 }}
                        formatter={(value) => [fmt(Number(value)), "Vendas"]}
                      />
                      <Area type="monotone" dataKey="vendas" stroke="#d9bd85" strokeWidth={2} fill="url(#grad)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className={PANEL}>
                <h2 className="mb-4 font-display text-lg font-semibold">Mais pedidos</h2>
                {topProducts.length === 0 && <p className="text-sm text-[#101b30]/45">Sem dados ainda.</p>}
                {topProducts.map((p, i) => (
                  <div key={i} className="flex items-center gap-4 py-3">
                    <span className="w-6 font-display text-xl font-semibold text-[#b89a62]">{i + 1}</span>
                    <span className="flex-1 truncate font-medium">{p.name}</span>
                    <span className="tabular-nums text-[#101b30]/45">{p.count}×</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "menu" && (
            <ul className="space-y-2">
              {products.length === 0 && <li className={`${PANEL} text-sm text-[#101b30]/55`}>Ainda não há produtos.</li>}
              {products.map((p) => {
                const m = marginInfo(p);
                return (
                  <li key={p.id} className="flex items-center gap-4 rounded-3xl bg-white p-3 pr-2">
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-[#101b30]/5">
                      {p.image_url && (
                        <Image src={mediaUrl(p.image_url)} alt={p.name} fill unoptimized sizes="64px" className="object-cover" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1.5 font-semibold">
                        <span className="truncate">{p.name}</span>
                        {p.is_star && <Star size={13} className="shrink-0 fill-[#b89a62] text-[#b89a62]" />}
                      </p>
                      <p className="text-sm text-[#101b30]/50">
                        {fmt(p.price)} · {p.category || "Sem categoria"}
                      </p>
                      <p className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[#101b30]/50">
                        <span className={`rounded-full px-2.5 py-1 font-semibold ${TONES[m.tone]}`}>
                          {m.label}
                          {Number(p.cost_price) > 0 && ` ${m.mcPct.toFixed(0)}%`}
                        </span>
                        CMV {fmt(p.cost_price)} · MC {fmt(m.mc)}
                      </p>
                    </div>
                    <div className="flex flex-col sm:flex-row">
                      <button onClick={() => openEdit(p)} aria-label="Editar" className={ICON_BTN}>
                        <Pencil size={16} />
                      </button>
                      <button onClick={() => deleteProduct(p.id)} aria-label="Remover" className={`${ICON_BTN} text-[#c76b5e]`}>
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {tab === "categories" && (
            <div>
              <form onSubmit={addCategory} className="mb-4 flex gap-2">
                <input
                  aria-label="Nome da nova categoria"
                  value={categoryForm.name}
                  onChange={(e) => setCategoryForm({ name: e.target.value })}
                  placeholder="Nova categoria"
                  className={`${FIELD} min-w-0 flex-1 !bg-white`}
                />
                <button type="submit" className={PRIMARY}>
                  Adicionar
                </button>
              </form>
              <ul className="space-y-2">
                {categories.map((c) => (
                  <li key={c.id} className="flex items-center justify-between rounded-full bg-white py-2 pr-2 pl-6">
                    <span className="font-medium">{c.name}</span>
                    <button onClick={() => deleteCategory(c.id)} aria-label="Remover" className={`${ICON_BTN} text-[#c76b5e]`}>
                      <Trash2 size={16} />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {tab === "qr" && (
            <div className="space-y-4">
              <div className={`${PANEL} flex flex-col items-center gap-6 sm:flex-row`}>
                <Image src={qrUrl(menuUrl)} alt="QR do menu" width={192} height={192} unoptimized className="h-48 w-48" />
                <div className="min-w-0 text-center sm:text-left">
                  <h2 className="font-display text-2xl font-semibold">Menu geral</h2>
                  <p className="mt-1 text-sm text-[#101b30]/50">Imprime e coloca na entrada.</p>
                  <p className="mt-3 break-all text-sm font-medium text-[#80652f]">{menuUrl}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => {
                  const tableCode = String(n).padStart(2, "0");
                  const url = `${menuUrl}?table=${tableCode}`;
                  return (
                    <div key={n} className="rounded-3xl bg-white p-4 text-center">
                      <Image src={qrUrl(url)} alt={`Mesa ${n}`} width={200} height={200} unoptimized className="aspect-square w-full" />
                      <p className="mt-3 text-sm font-semibold">Mesa {tableCode}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === "brand" && (
            <div className="grid gap-4 md:grid-cols-2">
              <div className={`${PANEL} space-y-6`}>
                {[
                  { key: "primary" as const, label: "Destaque", help: "Botões, preços, selos." },
                  { key: "background" as const, label: "Fundo", help: "Cor de fundo do menu." },
                  { key: "text" as const, label: "Texto", help: "Texto principal e títulos." },
                ].map(({ key, label, help }) => (
                  <label key={key} className="flex cursor-pointer items-center gap-4">
                    <input
                      type="color"
                      value={colors[key]}
                      onChange={(e) => setColors({ ...colors, [key]: e.target.value })}
                      className="h-14 w-14 cursor-pointer appearance-none border-0 bg-transparent p-0 [&::-webkit-color-swatch]:rounded-full [&::-webkit-color-swatch]:border-[#101b30]/10 [&::-webkit-color-swatch-wrapper]:p-0"
                    />
                    <span>
                      <span className="block font-semibold">{label}</span>
                      <span className="block text-sm text-[#101b30]/45">
                        {help} {colors[key].toUpperCase()}
                      </span>
                    </span>
                  </label>
                ))}
                <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl bg-[#101b30]/[0.04] px-4 py-3">
                  <span>
                    <span className="block font-semibold">Logótipo</span>
                    <span className="block text-sm text-[#101b30]/45">{logo ? "Escolhido. Carrega em Guardar." : "Aparece no topo do menu."}</span>
                  </span>
                  <span className="text-sm font-semibold">Escolher</span>
                  <input type="file" accept="image/png,image/jpeg,image/webp" onChange={uploadLogo} className="sr-only" />
                </label>
                <button onClick={saveBrand} className={PRIMARY}>
                  Guardar
                </button>
              </div>

              {/* pré-visualização das cores */}
              <div className="rounded-3xl p-8 transition-colors" style={{ background: colors.background, color: colors.text }}>
                <p className="font-display text-2xl font-semibold">{restaurant?.name || "O teu menu"}</p>
                <p className="mt-6 font-medium">Prato do dia</p>
                <p className="font-semibold" style={{ color: colors.primary }}>
                  {fmt(6500)}
                </p>
                <span className="mt-6 inline-block rounded-full px-5 py-2.5 text-sm font-semibold" style={{ background: colors.primary, color: colors.background }}>
                  Pedir
                </span>
              </div>
            </div>
          )}
        </motion.div>
      </main>

      <Dialog open={productModal} onOpenChange={setProductModal}>
        <DialogContent data-lenis-prevent className="max-h-[90svh] max-w-md overflow-y-auto rounded-[28px] border-0 bg-[#f3f1eb] text-[#101b30]">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-semibold">
              {editing ? "Editar produto" : "Novo produto"}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={saveProduct} className="mt-2 space-y-4">
            <label className="block">
              <span className={LABEL}>Nome</span>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={FIELD} />
            </label>

            <label className="block">
              <span className={LABEL}>Descrição</span>
              <textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                rows={2}
                className={`${FIELD} !h-auto resize-none py-3`}
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className={LABEL}>Preço (Kz)</span>
                <input required type="number" inputMode="numeric" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className={FIELD} />
              </label>
              <label className="block">
                <span className={LABEL}>Custo / CMV (Kz)</span>
                <input type="number" inputMode="numeric" value={form.cost_price} onChange={(e) => setForm({ ...form, cost_price: e.target.value })} className={FIELD} />
              </label>
            </div>

            <div>
              <span className={LABEL}>Categoria</span>
              <Select value={form.category_id} onValueChange={(v) => setForm({ ...form, category_id: v })}>
                <SelectTrigger className="!h-12 w-full rounded-2xl border-0 bg-[#101b30]/[0.04]">
                  <SelectValue placeholder="Escolher" />
                </SelectTrigger>
                <SelectContent data-lenis-prevent>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={String(c.id)}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <label className="block">
              <span className={LABEL}>Imagem</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleUpload}
                className="w-full text-sm text-[#101b30]/60 file:mr-4 file:rounded-full file:border-0 file:bg-white file:px-4 file:py-2.5 file:text-sm file:font-semibold file:text-[#101b30]"
              />
            </label>
            {uploading && <p className="text-xs text-[#101b30]/50">A enviar...</p>}
            {form.image_url && (
              <Image src={mediaUrl(form.image_url)} alt="Pré-visualização" width={80} height={80} unoptimized className="h-20 w-20 rounded-2xl object-cover" />
            )}

            <label className="flex cursor-pointer items-center gap-3 py-1">
              <input type="checkbox" checked={form.is_star} onChange={(e) => setForm({ ...form, is_star: e.target.checked })} className="h-5 w-5 accent-[#101b30]" />
              <span className="text-sm">Marcar como produto estrela</span>
            </label>

            <button type="submit" className={`${PRIMARY} w-full`}>
              {editing ? "Guardar alterações" : "Criar produto"}
            </button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
