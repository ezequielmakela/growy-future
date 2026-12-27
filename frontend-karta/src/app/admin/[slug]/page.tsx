"use client";

import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { ChartColumn, ChefHat, ExternalLink, LogOut, Moon, Palette, Pencil, Plus, Printer, QrCode, RefreshCw, Star, Sun, Tag, Trash2, Users, Utensils } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { AdminStats, CategorySimple, Product, Restaurant } from "@/types";
import { Logo } from "@/app/control/_control/Logo";
import { Card, EASE, Empty, iconButton, primary, secondary } from "@/app/control/_control/ui";
import { CountUp } from "@/components/growy/CountUp";
import { Confirm, GateScreen, Toast, useTheme } from "@/components/growy/shell";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FloatingInput, FloatingSelect } from "@/components/ui/floating-input";
import { NewtonsCradle } from "@/components/ui/newtons-cradle";
import { signOut, useAccess, type Role } from "@/lib/access";
import { API, mediaUrl } from "@/lib/api";
import { authFetch } from "@/lib/session";

const ROLES: readonly Role[] = ["owner", "manager"];
const TABS = [
  { id: "overview", label: "Início", icon: ChartColumn },
  { id: "menu", label: "Cardápio", icon: Utensils },
  { id: "categories", label: "Categorias", icon: Tag },
  { id: "qr", label: "QR das mesas", icon: QrCode },
  { id: "brand", label: "Marca", icon: Palette },
] as const;
type Tab = (typeof TABS)[number]["id"];

const num = (v: number) => new Intl.NumberFormat("pt-AO", { maximumFractionDigits: 0 }).format(v);
const kz = (v?: number) => `${num(Number(v) || 0)} Kz`;
const IMAGES = ["image/png", "image/jpeg", "image/webp"];
const EMPTY = { name: "", description: "", price: "", cost_price: "", image_url: "", category_id: "", is_star: false };

/* qualquer erro do servidor vira uma mensagem: nada falha em silêncio */
async function api<T>(path: string, method = "GET", body?: object | FormData): Promise<T> {
  const form = body instanceof FormData;
  const res = await authFetch(`${API}/api/admin/${path}`, {
    method,
    cache: "no-store",
    headers: body && !form ? { "Content-Type": "application/json" } : undefined,
    body: form ? body : body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(typeof data?.detail === "string" ? data.detail : "Não foi possível concluir.");
  return data as T;
}

async function upload(slug: string, file: File) {
  if (!IMAGES.includes(file.type)) throw new Error("Usa uma imagem PNG, JPG ou WEBP.");
  if (file.size > 5 * 1024 * 1024) throw new Error("A imagem tem mais de 5 MB.");
  const fd = new FormData();
  fd.append("file", file);
  return (await api<{ url: string }>(`${slug}/upload-image`, "POST", fd)).url;
}

function margin(p: Product) {
  const price = Number(p.price) || 0;
  const cost = Number(p.cost_price) || 0;
  if (cost <= 0) return { label: "Falta o custo", warn: true };
  const pct = price > 0 ? ((price - cost) / price) * 100 : 0;
  return { label: `Margem ${pct.toFixed(0)}% · ${kz(price - cost)}`, warn: pct < 40 };
}

export default function AdminPage() {
  const { slug } = useParams<{ slug: string }>();
  const gate = useAccess(slug, ROLES);
  const [theme, toggleTheme] = useTheme("growy:admin-theme", "light");
  /* cada secção tem o seu endereço: voltar e actualizar a página funcionam */
  const view = useSearchParams().get("v");
  const tab: Tab = TABS.find((t) => t.id === view)?.id ?? "overview";
  const setTab = (next: Tab) => window.history.pushState(null, "", next === "overview" ? window.location.pathname : `?v=${next}`);
  const [stamp, setStamp] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategorySimple[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<{ id: number | null; form: typeof EMPTY } | null>(null);
  const [removing, setRemoving] = useState<{ path: string; name: string } | null>(null);
  const [category, setCategory] = useState("");
  const [brand, setBrand] = useState({ primary: "#1b1b1d", background: "#f3f1eb", text: "#1b1b1d", logo: "" });
  const [tables, setTables] = useState(8);
  const ready = gate.status === "ok";

  const load = useCallback(async () => {
    try {
      const [s, p, c] = await Promise.all([api<AdminStats>(`${slug}/dashboard`), api<Product[]>(`${slug}/products`), api<CategorySimple[]>(`${slug}/categories`)]);
      setStats(s);
      setProducts(p);
      setCategories(c);
    } catch (e) {
      setNotice((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [slug]);

  /* a marca só se lê uma vez: não apaga o que se está a editar */
  useEffect(() => {
    if (!ready) return;
    api<Restaurant>(`${slug}/restaurant`)
      .then((r) => {
        setRestaurant(r);
        const b = (r.branding ?? {}) as NonNullable<Restaurant["branding"]> & { logo_url?: string };
        setBrand({ primary: b.primary_color || "#1b1b1d", background: b.background_color || "#f3f1eb", text: b.text_color || "#1b1b1d", logo: b.logo_url || "" });
      })
      .catch((e: Error) => setNotice(e.message));
    void load();
    const t = setInterval(() => document.visibilityState === "visible" && void load(), 15000);
    return () => clearInterval(t);
  }, [ready, slug, load]);

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setStamp((s) => s + 1);
    setRefreshing(false);
  };

  if (gate.status !== "ok") return <GateScreen gate={gate} theme={theme} />;

  const run = async (task: () => Promise<unknown>, done?: string) => {
    setBusy(true);
    try {
      await task();
      if (done) setNotice(done);
      await load();
      return true;
    } catch (e) {
      setNotice((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const saveProduct = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const f = editing.form;
    if (!f.category_id) return setNotice("Escolhe uma categoria.");
    const body = { name: f.name.trim(), description: f.description.trim(), price: Number(f.price), cost_price: Number(f.cost_price) || 0, category_id: Number(f.category_id), image_url: f.image_url || null, is_star: f.is_star };
    const ok = await run(() => (editing.id ? api(`products/${editing.id}`, "PATCH", body) : api(`${slug}/products`, "POST", body)), "Produto guardado.");
    if (ok) setEditing(null);
  };

  const pick = (e: ChangeEvent<HTMLInputElement>, done: (url: string) => void) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) void run(async () => done(await upload(slug, file)));
  };

  const set = (patch: Partial<typeof EMPTY>) => setEditing((c) => c && { ...c, form: { ...c.form, ...patch } });
  const openNew = () => (categories.length ? setEditing({ id: null, form: { ...EMPTY, category_id: String(categories[0].id) } }) : (setTab("categories"), setNotice("Cria primeiro uma categoria.")));
  const openEdit = (p: Product) => setEditing({ id: p.id, form: { name: p.name, description: p.description || "", price: String(p.price), cost_price: String(p.cost_price ?? ""), image_url: p.image_url || "", category_id: String(p.category_id ?? ""), is_star: Boolean(p.is_star) } });

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const menuUrl = `${origin}/karta/${slug}`;
  const orders = stats?.total_orders_today ?? 0;
  const top = stats?.top_products?.slice(0, 5) ?? [];
  const best = Math.max(1, ...top.map((t) => t.count));
  const links = [
    { href: `/kds/${slug}`, label: "Cozinha", icon: ChefHat },
    { href: `/karta/${slug}`, label: "Ver o menu", icon: ExternalLink },
    ...(gate.access.role === "owner" ? [{ href: `/equipa/${slug}`, label: "Equipa", icon: Users }] : []),
  ];
  const item = "flex h-10 items-center gap-3 rounded-xl px-3 text-[13px] font-medium transition-colors";
  const title = TABS.find((t) => t.id === tab)!.label;

  return (
    <div data-gc={theme} className="gc-root flex min-h-dvh gap-3 bg-(--bg) p-2 text-(--ink) antialiased md:h-dvh md:overflow-hidden md:p-3 print:h-auto print:overflow-visible print:bg-white print:p-0">
      <aside className="hidden w-[232px] shrink-0 flex-col p-3 md:flex print:!hidden">
        <div className="flex h-12 items-center px-1"><Logo height={28} maxWidth={140} /></div>
        <p className="mt-3 truncate rounded-xl border border-(--line) bg-(--card) px-3 py-2.5 text-[13px] font-semibold">{gate.access.name}</p>
        <nav aria-label="Principal" className="mt-4 space-y-1">
          {TABS.map((t) => (
            <button key={t.id} type="button" onClick={() => setTab(t.id)} aria-current={tab === t.id ? "page" : undefined} className={`${item} w-full ${tab === t.id ? "bg-(--soft) text-(--ink)" : "text-(--muted) hover:bg-(--soft) hover:text-(--ink)"}`}>
              <t.icon size={17} strokeWidth={1.6} /> {t.label}
            </button>
          ))}
        </nav>
        <div className="mt-auto space-y-1 border-t border-(--line) pt-3">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={`${item} text-(--muted) hover:bg-(--soft) hover:text-(--ink)`}><l.icon size={17} strokeWidth={1.6} /> {l.label}</Link>
          ))}
          <button type="button" onClick={() => signOut().catch((e: Error) => setNotice(e.message))} className={`${item} w-full text-(--muted) hover:bg-(--soft) hover:text-(--ink)`}><LogOut size={17} strokeWidth={1.6} /> Terminar sessão</button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <header className="flex h-12 shrink-0 items-center gap-1 px-2 print:hidden">
          <h1 className="mr-auto truncate text-[15px] font-semibold">{title}</h1>
          <button type="button" onClick={refresh} disabled={refreshing} aria-label="Actualizar" className={iconButton}><RefreshCw size={17} strokeWidth={1.6} className={refreshing ? "animate-spin" : ""} /></button>
          <button type="button" onClick={toggleTheme} aria-label="Mudar o tema" className={iconButton}>{theme === "light" ? <Moon size={18} /> : <Sun size={18} />}</button>
          {links.map((l) => (
            <Link key={l.href} href={l.href} aria-label={l.label} className={`${iconButton} md:!hidden`}><l.icon size={18} /></Link>
          ))}
          <button type="button" onClick={() => signOut().catch((e: Error) => setNotice(e.message))} aria-label="Terminar sessão" className={`${iconButton} md:!hidden`}><LogOut size={18} /></button>
        </header>

        <main data-lenis-prevent className="gc-scroll min-h-0 flex-1 rounded-[24px] border border-(--line) bg-(--shell) p-4 pb-24 md:overflow-y-auto md:p-7 print:overflow-visible print:border-0 print:bg-white print:p-0">
          {loading ? (
            <div className="flex h-60 items-center justify-center"><NewtonsCradle color="var(--ink)" /></div>
          ) : (
            <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: EASE }} className="mx-auto max-w-5xl space-y-4">
              {tab === "overview" && (
                <>
                  <div className="px-1 pb-2">
                    <p className="text-[13px] text-(--muted)">Vendas de hoje</p>
                    <p className="mt-2 flex items-baseline gap-2 text-[40px] font-semibold leading-none tracking-[-0.045em] sm:text-[48px]">
                      {stats ? <CountUp key={stamp} value={Number(stats.revenue_today) || 0} /> : "—"}
                      <span className="text-[16px] font-medium tracking-normal text-(--muted)">Kz</span>
                    </p>
                  </div>
                  <Card className="grid grid-cols-2 divide-x divide-(--line)">
                    {[{ label: "Pedidos hoje", value: orders }, { label: "Valor médio (Kz)", value: orders ? Math.round((Number(stats?.revenue_today) || 0) / orders) : 0 }].map((s) => (
                      <div key={s.label} className="px-5 py-4">
                        <p className="text-[12px] text-(--muted)">{s.label}</p>
                        <p className="mt-1.5 text-[20px] font-semibold tracking-[-0.02em]"><CountUp key={stamp} value={s.value} /></p>
                      </div>
                    ))}
                  </Card>
                  <Card className="p-5">
                    <h3 className="text-[13px] font-medium">Vendas</h3>
                    <div className="mt-4 h-60">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart key={stamp} data={stats?.chart_data ?? []} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
                          <CartesianGrid vertical={false} stroke="var(--line)" />
                          <XAxis dataKey="name" tick={{ fill: "var(--muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                          <YAxis width={52} tickFormatter={(v: number) => new Intl.NumberFormat("pt-AO", { notation: "compact" }).format(v)} tick={{ fill: "var(--muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                          <Tooltip cursor={{ fill: "var(--soft)" }} formatter={(v) => [kz(Number(v)), "Vendas"]} contentStyle={{ background: "var(--card)", border: "1px solid var(--line)", borderRadius: 12, fontSize: 12 }} itemStyle={{ color: "var(--ink)" }} />
                          <Bar dataKey="vendas" fill="var(--strong)" radius={[4, 4, 0, 0]} maxBarSize={32} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </Card>
                  <Card className="p-5">
                    <h3 className="text-[13px] font-medium">Mais pedidos</h3>
                    {top.length === 0 ? <Empty title="Ainda sem pedidos" /> : (
                      <ul className="mt-4 space-y-3">
                        {top.map((t) => (
                          <li key={t.name} className="grid grid-cols-[minmax(0,140px)_1fr_auto] items-center gap-3 text-[13px]">
                            <span className="truncate">{t.name}</span>
                            <span className="h-2 overflow-hidden rounded-full bg-(--soft)"><motion.span initial={{ width: 0 }} animate={{ width: `${(t.count / best) * 100}%` }} transition={{ duration: 1.1, ease: EASE }} className="block h-full rounded-full bg-(--strong)" /></span>
                            <b className="tabular-nums">{t.count}×</b>
                          </li>
                        ))}
                      </ul>
                    )}
                  </Card>
                </>
              )}

              {tab === "menu" && (
                <>
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-[13px] text-(--muted)">{products.length} {products.length === 1 ? "produto" : "produtos"}</p>
                    <button type="button" onClick={openNew} className={primary}><Plus size={16} /> Novo produto</button>
                  </div>
                  <Card>
                    {products.length === 0 ? <Empty title="O cardápio está vazio">Cria o primeiro produto.</Empty> : (
                      <ul className="divide-y divide-(--line)">
                        {products.map((p) => {
                          const m = margin(p);
                          return (
                            <li key={p.id} className="flex items-center gap-3 p-3">
                              <span className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-(--soft) text-(--muted)">
                                {p.image_url ? <Image src={mediaUrl(p.image_url)} alt="" fill unoptimized sizes="56px" className="object-cover" /> : <Utensils size={17} />}
                              </span>
                              <div className="min-w-0 flex-1">
                                <p className="flex items-center gap-1.5 text-[14px] font-semibold"><span className="truncate">{p.name}</span>{p.is_star && <Star size={12} className="shrink-0 fill-current" />}</p>
                                <p className="truncate text-[12.5px] text-(--muted)">{kz(p.price)} · custo {kz(p.cost_price)}</p>
                                <span className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-[11px] font-medium ${m.warn ? "border-(--ink)" : "border-(--line) text-(--muted)"}`}>{m.label}</span>
                              </div>
                              <button type="button" onClick={() => openEdit(p)} aria-label={`Editar ${p.name}`} className={iconButton}><Pencil size={16} /></button>
                              <button type="button" onClick={() => setRemoving({ path: `products/${p.id}`, name: p.name })} aria-label={`Remover ${p.name}`} className={iconButton}><Trash2 size={16} /></button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </Card>
                </>
              )}

              {tab === "categories" && (
                <>
                  <form onSubmit={(e) => { e.preventDefault(); if (category.trim()) void run(() => api(`${slug}/categories`, "POST", { name: category.trim(), sort_order: categories.length + 1 })).then((ok) => ok && setCategory("")); }} className="flex gap-2 [--fi-surface:var(--shell)]">
                    <FloatingInput label="Nova categoria" required maxLength={80} value={category} onChange={(e) => setCategory(e.target.value)} className="flex-1" />
                    <button disabled={busy} className={`${primary} !h-12`}>Adicionar</button>
                  </form>
                  <Card>
                    {categories.length === 0 ? <Empty title="Sem categorias" /> : (
                      <ul className="divide-y divide-(--line)">
                        {categories.map((c) => (
                          <li key={c.id} className="flex items-center justify-between py-2 pl-5 pr-2 text-[14px] font-medium">
                            {c.name}
                            <button type="button" onClick={() => setRemoving({ path: `categories/${c.id}`, name: c.name })} aria-label={`Remover ${c.name}`} className={iconButton}><Trash2 size={16} /></button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </Card>
                </>
              )}

              {tab === "qr" && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3 print:hidden [--fi-surface:var(--shell)]">
                    <FloatingInput label="Número de mesas" type="number" min={1} max={60} value={tables} onChange={(e) => setTables(Math.min(60, Math.max(1, Number(e.target.value) || 1)))} className="w-44" />
                    <button type="button" onClick={() => window.print()} className={primary}><Printer size={16} /> Imprimir</button>
                  </div>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 print:grid-cols-3">
                    {Array.from({ length: tables }, (_, i) => String(i + 1).padStart(2, "0")).map((code) => (
                      <div key={code} className="break-inside-avoid rounded-2xl border border-[#dfddd4] bg-[#f9f8f4] p-4 text-center text-[#1b1b1d]">
                        <QRCodeSVG value={`${menuUrl}?table=${code}`} size={200} marginSize={0} bgColor="transparent" fgColor="#1b1b1d" className="h-auto w-full" />
                        <p className="mt-3 text-[13px] font-semibold">Mesa {code}</p>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {tab === "brand" && (
                <div className="grid gap-4 md:grid-cols-2">
                  <Card className="space-y-5 p-6">
                    {([["primary", "Destaque"], ["background", "Fundo"], ["text", "Texto"]] as const).map(([key, label]) => (
                      <label key={key} className="flex cursor-pointer items-center gap-4">
                        <input type="color" value={brand[key]} onChange={(e) => setBrand({ ...brand, [key]: e.target.value })} className="h-12 w-12 cursor-pointer appearance-none bg-transparent p-0 [&::-webkit-color-swatch]:rounded-full [&::-webkit-color-swatch]:border-(--line) [&::-webkit-color-swatch-wrapper]:p-0" />
                        <span className="text-[14px] font-medium">{label}<span className="block text-[12px] text-(--muted)">{brand[key].toUpperCase()}</span></span>
                      </label>
                    ))}
                    <label className={`${secondary} w-full cursor-pointer`}>
                      {brand.logo ? "Trocar logótipo" : "Escolher logótipo"}
                      <input type="file" accept={IMAGES.join(",")} className="sr-only" onChange={(e) => pick(e, (logo) => setBrand((b) => ({ ...b, logo })))} />
                    </label>
                    <button type="button" disabled={busy} onClick={() => void run(() => api(`${slug}/branding`, "PATCH", { primary_color: brand.primary, background_color: brand.background, text_color: brand.text, logo_url: brand.logo || undefined }), "Marca guardada.")} className={`${primary} w-full`}>Guardar</button>
                  </Card>
                  <div className="rounded-2xl border border-(--line) p-8" style={{ background: brand.background, color: brand.text }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {brand.logo && <img src={mediaUrl(brand.logo)} alt="" className="mb-4 h-12 w-12 rounded-full object-cover" />}
                    <p className="text-2xl font-semibold">{restaurant?.name || gate.access.name}</p>
                    <p className="mt-6 font-medium">Prato do dia</p>
                    <p style={{ color: brand.primary }} className="font-semibold">{kz(6500)}</p>
                    <span className="mt-6 inline-block rounded-full px-5 py-2.5 text-[13px] font-semibold" style={{ background: brand.primary, color: brand.background }}>Pedir</span>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </main>
      </div>

      <nav aria-label="Principal" className="fixed inset-x-2 bottom-2 z-40 grid grid-cols-5 rounded-full border border-(--line) bg-(--card) p-1 shadow-(--shadow-up) md:hidden print:hidden">
        {TABS.map((t) => (
          <button key={t.id} type="button" onClick={() => setTab(t.id)} aria-label={t.label} aria-current={tab === t.id ? "page" : undefined} className={`flex h-11 items-center justify-center rounded-full ${tab === t.id ? "bg-(--strong) text-(--on-strong)" : "text-(--muted)"}`}>
            <t.icon size={18} strokeWidth={1.6} />
          </button>
        ))}
      </nav>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent data-gc={theme} data-lenis-prevent className="max-h-[92dvh] max-w-md overflow-y-auto rounded-3xl border-(--line) bg-(--card) text-(--ink) [--fi-surface:var(--card)]">
          <DialogHeader><DialogTitle>{editing?.id ? "Editar produto" : "Novo produto"}</DialogTitle></DialogHeader>
          {editing && (
            <form onSubmit={saveProduct} className="space-y-4">
              <FloatingInput label="Nome" required maxLength={255} value={editing.form.name} onChange={(e) => set({ name: e.target.value })} />
              <textarea aria-label="Descrição" placeholder="Descrição" rows={3} maxLength={500} value={editing.form.description} onChange={(e) => set({ description: e.target.value })} className="w-full resize-none rounded-xl border border-(--fi-border) bg-transparent p-3 text-base outline-none focus:border-(--fi-focus)" />
              <div className="grid grid-cols-2 gap-3">
                <FloatingInput label="Preço (Kz)" required type="number" min={1} inputMode="numeric" value={editing.form.price} onChange={(e) => set({ price: e.target.value })} />
                <FloatingInput label="Custo (Kz)" type="number" min={0} inputMode="numeric" value={editing.form.cost_price} onChange={(e) => set({ cost_price: e.target.value })} />
              </div>
              <FloatingSelect label="Categoria" required value={editing.form.category_id} onChange={(e) => set({ category_id: e.target.value })}>
                <option value="">Escolher</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </FloatingSelect>
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-(--line) p-3 text-[13px]">
                <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-(--soft)">
                  {editing.form.image_url && <Image src={mediaUrl(editing.form.image_url)} alt="" fill unoptimized sizes="48px" className="object-cover" />}
                </span>
                {editing.form.image_url ? "Trocar fotografia" : "Juntar fotografia"}
                <input type="file" accept={IMAGES.join(",")} className="sr-only" onChange={(e) => pick(e, (image_url) => set({ image_url }))} />
              </label>
              <label className="flex items-center gap-3 text-[13px]">
                <input type="checkbox" checked={editing.form.is_star} onChange={(e) => set({ is_star: e.target.checked })} className="h-5 w-5 accent-(--strong)" />
                Destacar no topo do menu
              </label>
              <button disabled={busy} className={`${primary} w-full !h-12`}>{busy ? "A guardar..." : "Guardar"}</button>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {removing && (
        <Confirm title={`Remover ${removing.name}?`} action="Remover" onCancel={() => setRemoving(null)} onConfirm={() => { const r = removing; setRemoving(null); void run(() => api(r.path, "DELETE"), "Removido."); }}>
          Deixa de aparecer no menu.
        </Confirm>
      )}
      <Toast message={notice} onClose={() => setNotice("")} />
    </div>
  );
}
