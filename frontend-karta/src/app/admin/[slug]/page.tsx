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

import type {
  AdminStats,
  CategorySimple,
  Product,
  Restaurant,
} from "@/types";
import { API, mediaUrl } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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

  const loadAll = useCallback(async () => {
    if (!slug) return;
    try {
      const [r, s, p, c] = await Promise.all([
        fetch(`${API}/api/admin/${slug}/restaurant`)
          .then((x) => (x.ok ? x.json() : null))
          .catch(() => null),
        fetch(`${API}/api/admin/${slug}/dashboard`)
          .then((x) => (x.ok ? x.json() : null))
          .catch(() => null),
        fetch(`${API}/api/admin/${slug}/products`)
          .then((x) => (x.ok ? x.json() : []))
          .catch(() => []),
        fetch(`${API}/api/admin/${slug}/categories`)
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
      await fetch(`${API}/api/admin/products/${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    } else {
      await fetch(`${API}/api/admin/${slug}/products`, {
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
    await fetch(`${API}/api/admin/products/${id}`, { method: "DELETE" });
    await loadAll();
  };

  const addCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryForm.name.trim()) return;
    await fetch(`${API}/api/admin/${slug}/categories`, {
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
    await fetch(`${API}/api/admin/categories/${id}`, { method: "DELETE" });
    await loadAll();
  };

  const saveBrand = async () => {
    await fetch(`${API}/api/admin/${slug}/branding`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        primary_color: colors.primary,
        background_color: colors.background,
        text_color: colors.text,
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
      const res = await fetch(`${API}/api/admin/${slug}/upload-image`, {
        method: "POST",
        body: fd,
      });
      const data: { url?: string } = await res.json();
      if (data.url) setForm((f) => ({ ...f, image_url: data.url as string }));
    } finally {
      setUploading(false);
    }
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
      <div className="min-h-screen bg-[#f3f1eb] flex items-center justify-center text-[#858b94] text-sm">
        A carregar...
      </div>
    );
  }

  const nav: { key: Tab; label: string; icon: LucideIcon }[] = [
    { key: "overview", label: "Visão geral", icon: LayoutDashboard },
    { key: "menu", label: "Cardápio", icon: Utensils },
    { key: "categories", label: "Categorias", icon: Tag },
    { key: "qr", label: "QR Codes", icon: QrCode },
    { key: "brand", label: "Identidade", icon: Palette },
  ];

  const topProducts = stats?.top_products?.slice(0, 3) ?? [];

  return (
    <div className="min-h-screen bg-[#f3f1eb] text-[#101b30] flex flex-col md:flex-row">
      <aside className="md:w-64 border-b md:border-b-0 md:border-r border-[#101b30]/10 bg-[#f3f1eb] md:min-h-screen md:sticky md:top-0">
        <div className="p-6 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#101b30] flex items-center justify-center text-[#f3f1eb] font-display font-semibold">
            G
          </div>
          <div>
            <p className="font-display text-sm font-semibold leading-tight">
              {restaurant?.name || "Restaurante"}
            </p>
            <p className="text-[10px] uppercase tracking-[0.16em] text-[#858b94]">
              Growy OS
            </p>
          </div>
        </div>

        <nav className="px-4 pb-4 flex md:flex-col gap-1 overflow-x-auto no-scrollbar">
          {nav.map((n) => {
            const Icon = n.icon;
            const active = tab === n.key;
            return (
              <button
                key={n.key}
                onClick={() => setTab(n.key)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm whitespace-nowrap transition-colors ${
                  active
                    ? "bg-[#101b30] text-[#f3f1eb]"
                    : "text-[#101b30]/70 hover:bg-[#101b30]/5"
                }`}
              >
                <Icon size={16} strokeWidth={1.75} />
                <span>{n.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      <main className="flex-1 p-6 md:p-10 max-w-6xl mx-auto w-full">
        {tab === "overview" && stats && (
          <div>
            <header className="mb-8">
              <h1 className="font-display text-3xl font-semibold tracking-tight mb-1">
                Visão geral
              </h1>
              <p className="text-sm text-[#858b94]">
                Operação em tempo real.
              </p>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
              <Card className="border-[#101b30]/10">
                <CardHeader className="pb-2">
                  <p className="text-[10px] uppercase tracking-[0.16em] text-[#858b94] font-semibold flex items-center gap-2">
                    <ShoppingBag size={14} strokeWidth={1.75} /> Pedidos hoje
                  </p>
                </CardHeader>
                <CardContent>
                  <p className="font-display text-4xl font-semibold tracking-tight">
                    {stats.total_orders_today ?? 0}
                  </p>
                </CardContent>
              </Card>

              <Card className="border-[#101b30]/10">
                <CardHeader className="pb-2">
                  <p className="text-[10px] uppercase tracking-[0.16em] text-[#858b94] font-semibold flex items-center gap-2">
                    <DollarSign size={14} strokeWidth={1.75} /> Faturamento hoje
                  </p>
                </CardHeader>
                <CardContent>
                  <p className="font-display text-4xl font-semibold tracking-tight">
                    {fmt(stats.revenue_today)}
                  </p>
                </CardContent>
              </Card>

              <Card className="border-[#101b30]/10">
                <CardHeader className="pb-2">
                  <p className="text-[10px] uppercase tracking-[0.16em] text-[#858b94] font-semibold flex items-center gap-2">
                    <TrendingUp size={14} strokeWidth={1.75} /> Mais pedidos
                  </p>
                </CardHeader>
                <CardContent>
                  <div className="space-y-1.5">
                    {topProducts.length === 0 && (
                      <p className="text-xs text-[#858b94]">
                        Sem dados ainda.
                      </p>
                    )}
                    {topProducts.map((p, i) => (
                      <div key={i} className="flex justify-between text-sm">
                        <span className="truncate pr-2 text-[#101b30]/80">
                          {p.name}
                        </span>
                        <span className="text-[#858b94] font-medium">
                          {p.count}×
                        </span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card className="border-[#101b30]/10">
              <CardHeader>
                <CardTitle className="font-display text-lg">
                  Faturamento · últimos 7 dias
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={stats.chart_data || []}
                      margin={{ top: 10, right: 0, left: -20, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
                          <stop
                            offset="5%"
                            stopColor={colors.primary}
                            stopOpacity={0.35}
                          />
                          <stop
                            offset="95%"
                            stopColor={colors.primary}
                            stopOpacity={0}
                          />
                        </linearGradient>
                      </defs>
                      <XAxis
                        dataKey="name"
                        stroke="#101b30"
                        tick={{ fill: "#858b94", fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#101b30",
                          border: "none",
                          borderRadius: 12,
                          color: "#f3f1eb",
                          fontSize: 12,
                        }}
                        formatter={(value) => [fmt(Number(value)), "Vendas"]}
                      />
                      <Area
                        type="monotone"
                        dataKey="vendas"
                        stroke={colors.primary}
                        strokeWidth={2}
                        fillOpacity={1}
                        fill="url(#grad)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {tab === "menu" && (
          <div>
            <header className="mb-8 flex items-center justify-between">
              <div>
                <h1 className="font-display text-3xl font-semibold tracking-tight mb-1">
                  Cardápio
                </h1>
                <p className="text-sm text-[#858b94]">
                  Edita produtos, define o CMV e destaca o que dá margem.
                </p>
              </div>
              <Button
                onClick={openNew}
                className="rounded-full bg-[#101b30] text-[#f3f1eb]"
              >
                <Plus size={14} className="mr-1.5" /> Novo produto
              </Button>
            </header>

            <Card className="border-[#101b30]/10 overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="text-[10px] uppercase tracking-[0.12em] text-[#858b94]">
                      Produto
                    </TableHead>
                    <TableHead className="text-[10px] uppercase tracking-[0.12em] text-[#858b94]">
                      Categoria
                    </TableHead>
                    <TableHead className="text-[10px] uppercase tracking-[0.12em] text-[#858b94]">
                      Preço
                    </TableHead>
                    <TableHead className="text-[10px] uppercase tracking-[0.12em] text-[#858b94]">
                      CMV / MC
                    </TableHead>
                    <TableHead className="text-right text-[10px] uppercase tracking-[0.12em] text-[#858b94]">
                      Ações
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {products.map((p) => {
                    const m = marginInfo(p);
                    return (
                      <TableRow key={p.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="relative w-10 h-10 rounded-lg overflow-hidden bg-[#f3f1eb] shrink-0">
                              {p.image_url && (
                                <Image
                                  src={mediaUrl(p.image_url)}
                                  alt={p.name}
                                  fill
                                  unoptimized
                                  className="object-cover"
                                  sizes="40px"
                                />
                              )}
                            </div>
                            <span className="font-medium text-[#101b30]">
                              {p.name}
                            </span>
                            {p.is_star && (
                              <Star
                                size={12}
                                className="text-[#b89a62] fill-[#b89a62]"
                              />
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-[#101b30]/70 text-sm">
                          {p.category || "—"}
                        </TableCell>
                        <TableCell className="text-[#101b30]/70 text-sm">
                          {fmt(p.price)}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="text-[#101b30]/80 text-sm">
                              CMV {fmt(p.cost_price)} · MC {fmt(m.mc)} (
                              {m.mcPct.toFixed(0)}%)
                            </span>
                            <Badge
                              className={`mt-1 w-fit text-[9px] uppercase tracking-[0.12em] ${
                                m.tone === "green"
                                  ? "bg-[#5a9e77]/15 text-[#5a9e77] hover:bg-[#5a9e77]/15"
                                  : m.tone === "red"
                                  ? "bg-[#c76b5e]/15 text-[#c76b5e] hover:bg-[#c76b5e]/15"
                                  : "bg-[#b89a62]/15 text-[#b89a62] hover:bg-[#b89a62]/15"
                              }`}
                            >
                              {m.label}
                            </Badge>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openEdit(p)}
                              className="text-[#101b30]/60 hover:text-[#101b30]"
                              aria-label="Editar"
                            >
                              <Pencil size={14} />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => deleteProduct(p.id)}
                              className="text-[#c76b5e]/70 hover:text-[#c76b5e]"
                              aria-label="Remover"
                            >
                              <Trash2 size={14} />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </Card>
          </div>
        )}

        {tab === "categories" && (
          <div>
            <header className="mb-8">
              <h1 className="font-display text-3xl font-semibold tracking-tight mb-1">
                Categorias
              </h1>
              <p className="text-sm text-[#858b94]">
                Organiza o menu por secções.
              </p>
            </header>

            <form onSubmit={addCategory} className="mb-6 flex gap-2">
              <Input
                type="text"
                value={categoryForm.name}
                onChange={(e) => setCategoryForm({ name: e.target.value })}
                placeholder="Nome da nova categoria"
                className="flex-1 bg-white border-[#101b30]/10"
              />
              <Button
                type="submit"
                className="rounded-xl bg-[#101b30] text-[#f3f1eb]"
              >
                Adicionar
              </Button>
            </form>

            <Card className="border-[#101b30]/10 overflow-hidden">
              {categories.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between p-4 border-b border-[#101b30]/5 last:border-b-0"
                >
                  <span className="text-sm font-medium">{c.name}</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => deleteCategory(c.id)}
                    className="text-[#c76b5e]/70 hover:text-[#c76b5e]"
                    aria-label="Remover"
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
              ))}
            </Card>
          </div>
        )}

        {tab === "qr" && (
          <div>
            <header className="mb-8">
              <h1 className="font-display text-3xl font-semibold tracking-tight mb-1">
                QR Codes
              </h1>
              <p className="text-sm text-[#858b94]">
                Cada mesa tem o seu QR. O cliente escolhe a mesa ao pedir.
              </p>
            </header>

            <Card className="border-[#101b30]/10 p-6 mb-4">
              <p className="text-[10px] uppercase tracking-[0.16em] text-[#858b94] font-semibold mb-4">
                Menu geral
              </p>
              <div className="flex flex-col md:flex-row gap-6 items-start">
                <Image
                  src={qrUrl(menuUrl)}
                  alt="QR menu"
                  width={192}
                  height={192}
                  unoptimized
                  className="w-48 h-48 rounded-xl border border-[#101b30]/10"
                />
                <div className="text-sm text-[#101b30]/70 space-y-2">
                  <p>
                    <strong className="text-[#101b30]">URL:</strong> {menuUrl}
                  </p>
                  <p className="text-xs text-[#858b94] leading-relaxed">
                    Imprime este QR para a entrada do restaurante. O cliente
                    acede ao menu sem app.
                  </p>
                </div>
              </div>
            </Card>

            <Card className="border-[#101b30]/10 p-6">
              <p className="text-[10px] uppercase tracking-[0.16em] text-[#858b94] font-semibold mb-4">
                QR por mesa
              </p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => {
                  const tableCode = String(n).padStart(2, "0");
                  const url = `${menuUrl}?table=${tableCode}`;
                  return (
                    <div key={n} className="text-center">
                      <Image
                        src={qrUrl(url)}
                        alt={`Mesa ${n}`}
                        width={200}
                        height={200}
                        unoptimized
                        className="w-full aspect-square rounded-xl border border-[#101b30]/10 mb-2"
                      />
                      <p className="text-xs font-medium text-[#101b30]">
                        Mesa {tableCode}
                      </p>
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>
        )}

        {tab === "brand" && (
          <div>
            <header className="mb-8">
              <h1 className="font-display text-3xl font-semibold tracking-tight mb-1">
                Identidade
              </h1>
              <p className="text-sm text-[#858b94]">
                Cores usadas no menu digital do cliente.
              </p>
            </header>

            <Card className="border-[#101b30]/10 p-6 max-w-lg space-y-6">
              {[
                {
                  key: "primary" as const,
                  label: "Destaque",
                  help: "Botões, preços, selos.",
                },
                {
                  key: "background" as const,
                  label: "Fundo",
                  help: "Cor de fundo do menu.",
                },
                {
                  key: "text" as const,
                  label: "Texto",
                  help: "Texto principal e títulos.",
                },
              ].map(({ key, label, help }) => (
                <div key={key}>
                  <Label className="block text-[10px] uppercase tracking-[0.16em] text-[#858b94] font-semibold mb-2">
                    {label}
                  </Label>
                  <div className="flex items-center gap-4">
                    <input
                      type="color"
                      value={colors[key]}
                      onChange={(e) =>
                        setColors({ ...colors, [key]: e.target.value })
                      }
                      className="w-12 h-12 rounded-xl cursor-pointer border-0 p-0 bg-transparent"
                    />
                    <div>
                      <p className="font-display text-base font-semibold">
                        {colors[key].toUpperCase()}
                      </p>
                      <p className="text-[10px] text-[#858b94]">{help}</p>
                    </div>
                  </div>
                </div>
              ))}
              <Button
                onClick={saveBrand}
                className="rounded-full bg-[#101b30] text-[#f3f1eb]"
              >
                Guardar
              </Button>
            </Card>
          </div>
        )}
      </main>

      <Dialog open={productModal} onOpenChange={setProductModal}>
        <DialogContent className="max-w-md bg-[#f3f1eb] border-[#101b30]/10">
          <DialogHeader>
            <DialogTitle className="font-display text-xl font-semibold">
              {editing ? "Editar produto" : "Novo produto"}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={saveProduct} className="space-y-3 mt-2">
            <div>
              <Label className="text-[10px] uppercase tracking-[0.16em] text-[#858b94] font-semibold mb-1.5">
                Nome
              </Label>
              <Input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="bg-white border-[#101b30]/10"
              />
            </div>

            <div>
              <Label className="text-[10px] uppercase tracking-[0.16em] text-[#858b94] font-semibold mb-1.5">
                Descrição
              </Label>
              <Textarea
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                rows={2}
                className="bg-white border-[#101b30]/10 resize-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-[10px] uppercase tracking-[0.16em] text-[#858b94] font-semibold mb-1.5">
                  Preço (Kz)
                </Label>
                <Input
                  required
                  type="number"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  className="bg-white border-[#101b30]/10"
                />
              </div>
              <div>
                <Label className="text-[10px] uppercase tracking-[0.16em] text-[#858b94] font-semibold mb-1.5">
                  CMV / Custo (Kz)
                </Label>
                <Input
                  type="number"
                  value={form.cost_price}
                  onChange={(e) =>
                    setForm({ ...form, cost_price: e.target.value })
                  }
                  className="bg-white border-[#101b30]/10"
                />
              </div>
            </div>

            <div>
              <Label className="text-[10px] uppercase tracking-[0.16em] text-[#858b94] font-semibold mb-1.5">
                Categoria
              </Label>
              <Select
                value={form.category_id}
                onValueChange={(v) => setForm({ ...form, category_id: v })}
              >
                <SelectTrigger className="bg-white border-[#101b30]/10">
                  <SelectValue placeholder="Escolher" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={String(c.id)}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-[10px] uppercase tracking-[0.16em] text-[#858b94] font-semibold mb-1.5">
                Imagem
              </Label>
              <input
                type="file"
                accept="image/*"
                onChange={handleUpload}
                className="w-full text-sm text-[#101b30]/70 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-[#101b30] file:text-[#f3f1eb]"
              />
              {uploading && (
                <p className="text-xs text-[#858b94] mt-1">A enviar...</p>
              )}
              {form.image_url && (
                <Image
                  src={mediaUrl(form.image_url)}
                  alt="Preview"
                  width={80}
                  height={80}
                  unoptimized
                  className="mt-2 w-20 h-20 rounded-xl object-cover"
                />
              )}
            </div>

            <label className="flex items-center gap-2 cursor-pointer py-2">
              <input
                type="checkbox"
                checked={form.is_star}
                onChange={(e) =>
                  setForm({ ...form, is_star: e.target.checked })
                }
                className="w-4 h-4 accent-[#101b30]"
              />
              <span className="text-sm text-[#101b30]/80">
                Marcar como produto estrela
              </span>
            </label>

            <Button
              type="submit"
              className="w-full py-6 rounded-xl bg-[#101b30] text-[#f3f1eb] text-sm font-semibold mt-2"
            >
              {editing ? "Guardar alterações" : "Criar produto"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
