"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowUpRight,
  ChefHat,
  CheckCircle2,
  Circle,
  LayoutDashboard,
  Palette,
  Pencil,
  Plus,
  QrCode,
  Star,
  Tag,
  Trash2,
  Utensils,
  type LucideIcon,
} from "lucide-react";
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from "recharts";
import { AppShell } from "@/components/AppShell";
import type { AdminStats, CategorySimple, Product, Restaurant } from "@/types";
import { API, mediaUrl } from "@/lib/api";
import { authFetch } from "@/lib/session";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const fmt = (v?: number) =>
  new Intl.NumberFormat("pt-AO", { style: "currency", currency: "AOA", maximumFractionDigits: 0 }).format(v || 0);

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
  const [colors, setColors] = useState({ primary: "#b89a62", background: "#f3f1eb", text: "#101b30" });
  const [uploading, setUploading] = useState(false);

  const loadAll = useCallback(async () => {
    if (!slug) return;
    const [r, s, p, c] = await Promise.all([
      authFetch(`/api/admin/${slug}/restaurant`).then((x) => (x.ok ? x.json() : null)).catch(() => null),
      authFetch(`/api/admin/${slug}/dashboard`).then((x) => (x.ok ? x.json() : null)).catch(() => null),
      authFetch(`/api/admin/${slug}/products`).then((x) => (x.ok ? x.json() : [])).catch(() => []),
      authFetch(`/api/admin/${slug}/categories`).then((x) => (x.ok ? x.json() : [])).catch(() => []),
    ]);
    if (r) {
      setRestaurant(r);
      setColors({
        primary: r.branding?.primary_color || "#b89a62",
        background: r.branding?.background_color || "#f3f1eb",
        text: r.branding?.text_color || "#101b30",
      });
    }
    if (s) setStats(s);
    setProducts(p || []);
    setCategories(c || []);
    setLoading(false);
  }, [slug]);

  useEffect(() => {
    void loadAll();
    const t = setInterval(() => void loadAll(), 15000);
    return () => clearInterval(t);
  }, [loadAll]);

  const openNew = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, category_id: categories[0]?.id?.toString() || "" });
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
      await authFetch(`/api/admin/products/${editing.id}`, { method: "PATCH", body: JSON.stringify(body) });
    } else {
      await authFetch(`/api/admin/${slug}/products`, { method: "POST", body: JSON.stringify(body) });
    }
    setProductModal(false);
    await loadAll();
  };

  const deleteProduct = async (id: number) => {
    if (!confirm("Remover este produto?")) return;
    await authFetch(`/api/admin/products/${id}`, { method: "DELETE" });
    await loadAll();
  };

  const addCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryForm.name.trim()) return;
    await authFetch(`/api/admin/${slug}/categories`, {
      method: "POST",
      body: JSON.stringify({ name: categoryForm.name.trim(), sort_order: categories.length + 1 }),
    });
    setCategoryForm({ name: "" });
    await loadAll();
  };

  const deleteCategory = async (id: number) => {
    if (!confirm("Remover esta categoria?")) return;
    await authFetch(`/api/admin/categories/${id}`, { method: "DELETE" });
    await loadAll();
  };

  const saveBrand = async () => {
    await authFetch(`/api/admin/${slug}/branding`, {
      method: "PATCH",
      body: JSON.stringify({ primary_color: colors.primary, background_color: colors.background, text_color: colors.text }),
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
      const res = await authFetch(`/api/admin/${slug}/upload-image`, { method: "POST", body: fd });
      const data: { url?: string } = await res.json();
      if (data.url) setForm((f) => ({ ...f, image_url: data.url as string }));
    } finally {
      setUploading(false);
    }
  };

  const menuUrl = typeof window !== "undefined" ? `${window.location.origin}/karta/${slug}` : "";
  const qrUrl = (data: string) => `https://api.qrserver.com/v1/create-qr-code/?size=300x300&margin=0&data=${encodeURIComponent(data)}`;

  const marginInfo = (p: Product) => {
    const price = Number(p.price) || 0;
    const cost = Number(p.cost_price) || 0;
    const mc = price - cost;
    const mcPct = price > 0 ? (mc / price) * 100 : 0;
    if (cost <= 0) return { mc, mcPct, label: "CMV em falta", tone: "amber" as const };
    if (mc <= 0) return { mc, mcPct, label: "Margem negativa", tone: "red" as const };
    if (mcPct < 40) return { mc, mcPct, label: "Margem baixa", tone: "amber" as const };
    return { mc, mcPct, label: "Boa margem", tone: "green" as const };
  };

  if (loading) return <div className="flex min-h-screen items-center justify-center bg-[#050912] text-sm text-[#858b94]">A carregar...</div>;

  const nav: { key: Tab; label: string; icon: LucideIcon }[] = [
    { key: "overview", label: "Visão geral", icon: LayoutDashboard },
    { key: "menu", label: "Cardápio", icon: Utensils },
    { key: "categories", label: "Categorias", icon: Tag },
    { key: "qr", label: "QR Codes", icon: QrCode },
    { key: "brand", label: "Identidade", icon: Palette },
  ];

  const productsWithImage = products.filter((p) => p.image_url).length;
  const steps = [
    { done: Boolean(restaurant?.branding?.primary_color), label: "Definir identidade e cores" },
    { done: productsWithImage >= 3, label: `Adicionar pelo menos 3 pratos com foto (${productsWithImage}/3)` },
    { done: false, label: "Imprimir QR e testar um pedido real" },
  ];
  const stepsDone = steps.filter((s) => s.done).length;

  return (
    <AppShell slug={slug} name={restaurant?.name || "Restaurante"} role="owner" active="admin">
      <div className="space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#b89a62]">Operação</p>
            <h1 className="mt-1 font-display text-3xl font-semibold">Gerência</h1>
            <p className="mt-1 text-sm text-[#858b94]">Configura o menu, QR e entra na Cozinha (KDS).</p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href={`/kds/${slug}`}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[#b89a62] px-5 text-sm font-semibold text-[#101b30]"
            >
              <ChefHat size={16} /> Abrir Cozinha (KDS)
            </Link>
            <Link
              href={`/karta/${slug}`}
              target="_blank"
              className="inline-flex h-11 items-center gap-2 rounded-full border border-white/[0.12] px-5 text-sm text-[#f3f1eb]"
            >
              Ver menu público <ArrowUpRight size={14} />
            </Link>
          </div>
        </header>

        {/* Onboarding 3 passos */}
        {stepsDone < 3 && (
          <div className="rounded-2xl border border-[#b89a62]/25 bg-[#0a1120] p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#b89a62]">
                Primeiros passos ({stepsDone}/3)
              </p>
            </div>
            <ul className="mt-3 space-y-2">
              {steps.map((s) => (
                <li key={s.label} className="flex items-center gap-2.5 text-sm text-[#f3f1eb]/85">
                  {s.done ? (
                    <CheckCircle2 size={17} className="text-[#5a9e77]" />
                  ) : (
                    <Circle size={17} className="text-[#858b94]/50" />
                  )}
                  {s.label}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-1 overflow-x-auto rounded-2xl border border-white/[0.08] bg-[#0a1120] p-1.5 no-scrollbar">
          {nav.map((n) => {
            const Icon = n.icon;
            const active = tab === n.key;
            return (
              <button
                key={n.key}
                onClick={() => setTab(n.key)}
                className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium whitespace-nowrap ${
                  active ? "bg-[#b89a62] text-[#101b30]" : "text-[#858b94] hover:text-[#f3f1eb]"
                }`}
              >
                <Icon size={14} /> {n.label}
              </button>
            );
          })}
        </div>

        {tab === "overview" && stats && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-white/[0.08] bg-[#0a1120] p-6">
              <p className="text-sm text-[#858b94]">Faturamento hoje</p>
              <p className="mt-1 font-display text-4xl font-semibold tabular-nums">{fmt(stats.revenue_today)}</p>
              <p className="mt-2 text-sm text-[#b89a62]">{stats.total_orders_today} pedidos hoje</p>
              <div className="mt-6 h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={stats.chart_data || []}>
                    <defs>
                      <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#b89a62" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#b89a62" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="name" tick={{ fill: "#858b94", fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip formatter={(v) => [fmt(Number(v)), "Vendas"]} />
                    <Area type="monotone" dataKey="vendas" stroke="#b89a62" fill="url(#g1)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-[#0a1120] p-5">
              <h2 className="mb-3 font-display text-lg font-semibold">Mais pedidos</h2>
              {(stats.top_products || []).map((p, i) => (
                <div key={i} className="flex justify-between py-2 text-sm">
                  <span>{p.name}</span>
                  <span className="text-[#858b94]">{p.count}×</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "menu" && (
          <div>
            <div className="mb-4 flex justify-end">
              <button onClick={openNew} className="inline-flex h-11 items-center gap-2 rounded-full bg-[#b89a62] px-5 text-sm font-semibold text-[#101b30]">
                <Plus size={15} /> Novo produto
              </button>
            </div>
            <ul className="space-y-2">
              {products.map((p) => {
                const m = marginInfo(p);
                return (
                  <li key={p.id} className="flex items-center gap-4 rounded-2xl border border-white/[0.08] bg-[#0a1120] p-3">
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-white/[0.05]">
                      {p.image_url && <Image src={mediaUrl(p.image_url)} alt={p.name} fill unoptimized className="object-cover" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1.5 text-sm font-semibold">
                        {p.name} {p.is_star && <Star size={12} className="fill-[#b89a62] text-[#b89a62]" />}
                      </p>
                      <p className="text-xs text-[#858b94]">{fmt(p.price)} · {p.category}</p>
                      <p className="mt-1 text-[11px] text-[#858b94]">
                        <span className={`rounded-full px-2 py-0.5 font-semibold ${
                          m.tone === "green" ? "bg-[#5a9e77]/15 text-[#6fc495]" :
                          m.tone === "red" ? "bg-[#c76b5e]/15 text-[#e08274]" :
                          "bg-[#b89a62]/15 text-[#b89a62]"
                        }`}>{m.label}</span>{" "}
                        CMV {fmt(p.cost_price)} · MC {fmt(m.mc)}
                      </p>
                    </div>
                    <button onClick={() => openEdit(p)} className="p-2 text-[#858b94]"><Pencil size={15} /></button>
                    <button onClick={() => deleteProduct(p.id)} className="p-2 text-[#c76b5e]"><Trash2 size={15} /></button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {tab === "categories" && (
          <div>
            <form onSubmit={addCategory} className="mb-4 flex gap-2">
              <input value={categoryForm.name} onChange={(e) => setCategoryForm({ name: e.target.value })} placeholder="Nova categoria" className="h-11 flex-1 rounded-xl border border-white/[0.12] bg-[#0a1120] px-4 text-sm outline-none" />
              <button className="h-11 rounded-xl bg-[#b89a62] px-5 text-sm font-semibold text-[#101b30]">Adicionar</button>
            </form>
            <ul className="space-y-2">
              {categories.map((c) => (
                <li key={c.id} className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#0a1120] px-4 py-3 text-sm">
                  {c.name}
                  <button onClick={() => deleteCategory(c.id)} className="text-[#c76b5e]"><Trash2 size={15} /></button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {tab === "qr" && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/[0.08] bg-white p-6 text-[#101b30] flex flex-col items-center">
              <Image src={qrUrl(menuUrl)} alt="QR" width={192} height={192} unoptimized className="h-48 w-48" />
              <p className="mt-3 text-sm font-semibold">Menu geral</p>
              <p className="mt-1 break-all text-xs text-[#101b30]/60">{menuUrl}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[1, 2, 3, 4].map((n) => {
                const code = String(n).padStart(2, "0");
                const url = `${menuUrl}?table=${code}`;
                return (
                  <div key={n} className="rounded-2xl bg-white p-3 text-center text-[#101b30]">
                    <Image src={qrUrl(url)} alt={`Mesa ${code}`} width={160} height={160} unoptimized className="aspect-square w-full" />
                    <p className="mt-2 text-xs font-semibold">Mesa {code}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === "brand" && (
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-5 rounded-2xl border border-white/[0.08] bg-[#0a1120] p-6">
              {([
                { key: "primary" as const, label: "Destaque" },
                { key: "background" as const, label: "Fundo" },
                { key: "text" as const, label: "Texto" },
              ]).map(({ key, label }) => (
                <label key={key} className="flex items-center gap-4">
                  <input type="color" value={colors[key]} onChange={(e) => setColors({ ...colors, [key]: e.target.value })} className="h-12 w-12 rounded-full border-0 bg-transparent" />
                  <span className="text-sm font-medium">{label} <span className="ml-2 font-mono-tech text-xs text-[#858b94]">{colors[key].toUpperCase()}</span></span>
                </label>
              ))}
              <button onClick={saveBrand} className="h-11 w-full rounded-full bg-[#b89a62] text-sm font-semibold text-[#101b30]">Guardar identidade</button>
            </div>

            <div className="rounded-2xl p-8 transition-colors" style={{ background: colors.background, color: colors.text }}>
              <p className="font-display text-2xl font-semibold">{restaurant?.name || "O teu menu"}</p>
              <p className="mt-6 font-medium">Prato do dia</p>
              <p className="font-semibold" style={{ color: colors.primary }}>{fmt(6500)}</p>
              <span className="mt-6 inline-block rounded-full px-5 py-2.5 text-sm font-semibold" style={{ background: colors.primary, color: colors.background }}>Pedir</span>
            </div>
          </div>
        )}
      </div>

      <Dialog open={productModal} onOpenChange={setProductModal}>
        <DialogContent className="max-h-[90svh] max-w-md overflow-y-auto rounded-2xl border-white/[0.12] bg-[#0a1120] text-[#f3f1eb]">
          <DialogHeader>
            <DialogTitle className="font-display text-xl font-semibold">
              {editing ? "Editar produto" : "Novo produto"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={saveProduct} className="mt-2 space-y-3">
            <input required placeholder="Nome" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="h-11 w-full rounded-xl border border-white/[0.12] bg-[#050912] px-4 text-sm" />
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} placeholder="Descrição" className="w-full rounded-xl border border-white/[0.12] bg-[#050912] p-3 text-sm" />
            <div className="grid grid-cols-2 gap-3">
              <input required type="number" placeholder="Preço (Kz)" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="h-11 rounded-xl border border-white/[0.12] bg-[#050912] px-4 text-sm" />
              <input type="number" placeholder="CMV (Kz)" value={form.cost_price} onChange={(e) => setForm({ ...form, cost_price: e.target.value })} className="h-11 rounded-xl border border-white/[0.12] bg-[#050912] px-4 text-sm" />
            </div>
            <Select value={form.category_id} onValueChange={(v) => setForm({ ...form, category_id: v })}>
              <SelectTrigger className="h-11 w-full rounded-xl border-white/[0.12] bg-[#050912]"><SelectValue placeholder="Categoria" /></SelectTrigger>
              <SelectContent>{categories.map((c) => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}</SelectContent>
            </Select>
            <input type="file" accept="image/*" onChange={handleUpload} className="w-full text-xs text-[#858b94] file:mr-3 file:rounded-full file:border-0 file:bg-[#b89a62] file:px-4 file:py-2 file:text-xs file:font-semibold file:text-[#101b30]" />
            {uploading && <p className="text-xs text-[#858b94]">A enviar...</p>}
            {form.image_url && <Image src={mediaUrl(form.image_url)} alt="Preview" width={80} height={80} unoptimized className="h-20 w-20 rounded-xl object-cover" />}
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.is_star} onChange={(e) => setForm({ ...form, is_star: e.target.checked })} /> Produto estrela</label>
            <button type="submit" className="h-11 w-full rounded-full bg-[#b89a62] text-sm font-semibold text-[#101b30]">{editing ? "Guardar" : "Criar produto"}</button>
          </form>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
