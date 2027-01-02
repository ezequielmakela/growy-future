"use client";

import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { ChefHat, ExternalLink, House, LogOut, Moon, Plus, Printer, QrCode, RefreshCw, Settings, Star, Sun, Trash2, Users, Utensils, Menu as MenuIcon } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import type { CategorySimple, Product, Restaurant } from "@/types";
import { Logo } from "@/app/control/_control/Logo";
import { Card, EASE, Empty, Segmented, iconButton, primary, secondary } from "@/app/control/_control/kit";
import "@/app/control/_control/control.css";
import { Overview } from "./_admin/Overview";
import { Dishes } from "./_admin/Dishes";
import { SendSummary } from "./_admin/SendSummary";
import { Rail, type Group } from "./_admin/Rail";
import { Confirm, GateScreen, Toast, useTheme } from "@/components/growy/shell";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FloatingInput, FloatingTextarea } from "@/components/ui/floating-input";
import { NewtonsCradle } from "@/components/ui/newtons-cradle";
import { signOut, useAccess, type Role } from "@/lib/access";
import { API, mediaUrl } from "@/lib/api";
import { authFetch } from "@/lib/session";

const ROLES: readonly Role[] = ["owner", "manager"];
/* cada entrada de um submenu abre o seu próprio ecrã */
const GROUPS: (Group & { id: string })[] = [
  { id: "home", label: "Início", icon: House, items: [{ id: "overview", label: "Visão geral" }] },
  { id: "menu", label: "Menu", icon: Utensils, items: [{ id: "menu", label: "Pratos" }, { id: "profit", label: "Rentabilidade" }, { id: "categories", label: "Categorias" }] },
  { id: "room", label: "Salão", icon: QrCode, items: [{ id: "qr", label: "QR das mesas" }] },
  { id: "settings", label: "Definições", icon: Settings, items: [{ id: "brand", label: "Marca" }] },
];
const TABS = GROUPS.flatMap((g) => g.items);
type Tab = "overview" | "menu" | "profit" | "categories" | "qr" | "brand";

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
  const tab: Tab = (TABS.find((t) => t.id === view)?.id as Tab) ?? "overview";
  const setTab = (next: Tab) => window.history.pushState(null, "", next === "overview" ? window.location.pathname : `?v=${next}`);
  const [stamp, setStamp] = useState(0);
  const [saved, setSaved] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [menu, setMenu] = useState(false);
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategorySimple[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<{ id: number | null; form: typeof EMPTY } | null>(null);
  const [removing, setRemoving] = useState<{ path: string; name: string } | null>(null);
  const [category, setCategory] = useState("");
  const [only, setOnly] = useState(0);
  const [newCategory, setNewCategory] = useState<string | null>(null);
  const [more, setMore] = useState(false);
  const [brand, setBrand] = useState({ primary: "#101c30", background: "#f5f7fa", text: "#101c30", logo: "" });
  const [tables, setTables] = useState(8);
  const ready = gate.status === "ok";
  /* custo dos pratos: dono e gerente (quem decide é o servidor) */
  const money = (restaurant as { money?: boolean } | null)?.money === true;

  const load = useCallback(async () => {
    try {
      const [p, c] = await Promise.all([api<Product[]>(`${slug}/products`), api<CategorySimple[]>(`${slug}/categories`)]);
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
        setBrand({ primary: b.primary_color || "#101c30", background: b.background_color || "#f5f7fa", text: b.text_color || "#101c30", logo: b.logo_url || "" });
      })
      .catch((e: Error) => setNotice(e.message));
    void load();
    const t = setInterval(() => document.visibilityState === "visible" && void load(), 15000);
    return () => clearInterval(t);
  }, [ready, slug, load]);

  const refresh = async () => {
    setRefreshing(true);
    setStamp((s) => s + 1);
    /* a seta roda o suficiente para se ver */
    await Promise.all([load(), new Promise((r) => setTimeout(r, 600))]);
    setRefreshing(false);
  };

  if (gate.status !== "ok") return <GateScreen gate={gate} theme={theme} />;

  const run = async (task: () => Promise<unknown>, done?: string) => {
    setBusy(true);
    try {
      await task();
      setSaved((n) => n + 1);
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

  /* a categoria cria-se sem sair do prato */
  const addCategory = async () => {
    const name = (newCategory ?? "").trim();
    if (!name) return;
    await run(async () => {
      await api(`${slug}/categories`, "POST", { name, sort_order: categories.length + 1 });
      const list = await api<CategorySimple[]>(`${slug}/categories`);
      setCategories(list);
      const made = list.find((c) => c.name === name);
      if (made) set({ category_id: String(made.id) });
      setNewCategory(null);
    });
  };

  const saveProduct = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const another = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "another";
    const f = editing.form;
    if (!f.category_id) return setNotice("Escolhe uma categoria.");
    const body = { name: f.name.trim(), description: f.description.trim(), price: Number(f.price), ...(money && { cost_price: Number(f.cost_price) || 0 }), category_id: Number(f.category_id), image_url: f.image_url || null, is_star: f.is_star };
    const ok = await run(() => (editing.id ? api(`products/${editing.id}`, "PATCH", body) : api(`${slug}/products`, "POST", body)), "Produto guardado.");
    if (ok) setEditing(another ? { id: null, form: { ...EMPTY, category_id: f.category_id } } : null);
  };

  const pick = (e: ChangeEvent<HTMLInputElement>, done: (url: string) => void) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) void run(async () => done(await upload(slug, file)));
  };

  const set = (patch: Partial<typeof EMPTY>) => setEditing((c) => c && { ...c, form: { ...c.form, ...patch } });
  const openNew = () => {
    setMore(false);
    setNewCategory(categories.length ? null : "");
    setEditing({ id: null, form: { ...EMPTY, category_id: String(only || categories[0]?.id || "") } });
  };
  const openEdit = (p: Product) => (setMore(true), setNewCategory(null), setEditing({ id: p.id, form: { name: p.name, description: p.description || "", price: String(p.price), cost_price: String(p.cost_price ?? ""), image_url: p.image_url || "", category_id: String(p.category_id ?? ""), is_star: Boolean(p.is_star) } }));

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const menuUrl = `${origin}/karta/${slug}`;
  const links = [
    ...(gate.access.role === "owner" ? [{ href: `/kds/${slug}`, label: "Cozinha", icon: ChefHat }] : []),
    { href: `/karta/${slug}`, label: "Ver o menu", icon: ExternalLink },
    ...(gate.access.role === "owner" ? [{ href: `/equipa/${slug}`, label: "Equipa", icon: Users }] : []),
  ];
  const group = GROUPS.find((g) => g.items.some((i) => i.id === tab))!;
  const logout = () => void signOut().catch((e: Error) => setNotice(e.message));

  return (
    <div data-gc={theme} className="gc-root gc-control flex h-dvh overflow-hidden bg-(--bg) text-(--ink) antialiased print:h-auto print:overflow-visible print:bg-white">
      <Rail groups={GROUPS} current={tab} onGo={(id) => setTab(id as Tab)} slug={slug} owner={gate.access.role === "owner"} name={gate.access.name} onLogout={logout} />

      <div className="flex min-w-0 flex-1 flex-col p-2 md:py-3 md:pl-4 md:pr-3 print:p-0">
        <header className="mb-2 flex h-11 shrink-0 items-center gap-1 px-1 md:mb-3 print:hidden">
          <h1 className="mr-auto flex min-w-0 items-center gap-2 text-[13px]">
            <span className="hidden text-(--muted) sm:block">{group.label} /</span>
            <span className="truncate font-medium">{TABS.find((t) => t.id === tab)!.label}</span>
          </h1>
          <button type="button" onClick={refresh} disabled={refreshing} aria-label="Actualizar" className={iconButton}><RefreshCw size={17} strokeWidth={1.6} className={refreshing ? "animate-spin" : ""} /></button>
          <button type="button" onClick={toggleTheme} aria-label="Mudar o tema" className={`${iconButton} max-md:!hidden`}>{theme === "light" ? <Moon size={18} strokeWidth={1.6} /> : <Sun size={18} strokeWidth={1.6} />}</button>
          <button type="button" onClick={() => setMenu(!menu)} aria-expanded={menu} className={`${secondary} !h-9 md:!hidden`}><MenuIcon size={16} /> Mais</button>
        </header>
        {menu && (
          <nav aria-label="Mais" className="mb-2 shrink-0 rounded-2xl border border-(--line) bg-(--card) p-1.5 md:hidden">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="flex h-11 items-center gap-3 rounded-xl px-3 text-[14px] font-medium"><l.icon size={17} strokeWidth={1.6} /> {l.label}</Link>
            ))}
            <button type="button" onClick={() => { toggleTheme(); setMenu(false); }} className="flex h-11 w-full items-center gap-3 rounded-xl px-3 text-[14px] font-medium">{theme === "light" ? <Moon size={17} strokeWidth={1.6} /> : <Sun size={17} strokeWidth={1.6} />} {theme === "light" ? "Tema escuro" : "Tema claro"}</button>
            <button type="button" onClick={logout} className="flex h-11 w-full items-center gap-3 rounded-xl px-3 text-[14px] font-medium"><LogOut size={17} strokeWidth={1.6} /> Terminar sessão</button>
          </nav>
        )}


        <main data-lenis-prevent className="gc-scroll min-h-0 flex-1 overflow-y-auto rounded-[24px] border border-(--line) bg-(--shell) [--fi-surface:var(--shell)] print:overflow-visible print:border-0 print:bg-white">
          {loading ? (
            <div className="flex h-60 items-center justify-center"><NewtonsCradle color="var(--ink)" /></div>
          ) : (
            <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: EASE }} className="mx-auto max-w-[1240px] space-y-4 p-4 pb-24 sm:p-6 lg:p-8 print:p-0">
              {group.items.length > 1 && (
                <div className="flex md:hidden"><Segmented value={tab} options={group.items.map((i) => [i.id as Tab, i.label])} onChange={setTab} /></div>
              )}
              {tab === "overview" && <><SendSummary slug={slug} /><Overview slug={slug} stamp={stamp} /></>}

              {tab === "menu" && (
                <>
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-[13px] text-(--muted)">{products.length} {products.length === 1 ? "produto" : "produtos"}</p>
                    <button type="button" onClick={openNew} className={primary}><Plus size={16} /> Novo produto</button>
                  </div>
                  {categories.length > 1 && products.length > 0 && (
                    <div className="-mx-1 flex gap-2 overflow-x-auto px-1">
                      {[{ id: 0, name: "Todos" }, ...categories].map((c) => (
                        <button key={c.id} type="button" onClick={() => setOnly(Number(c.id))} aria-pressed={only === Number(c.id)} className={`shrink-0 rounded-full border px-4 py-2 text-[13px] font-medium ${only === Number(c.id) ? "border-(--strong) bg-(--strong) text-(--on-strong)" : "border-(--line)"}`}>{c.name}</button>
                      ))}
                    </div>
                  )}
                  <Card>
                    {products.length === 0 ? <Empty title="O cardápio está vazio">Cria o primeiro produto.</Empty> : (
                      <ul className="divide-y divide-(--line)">
                        {products.filter((p) => !only || Number(p.category_id) === only).map((p) => {
                          const m = margin(p);
                          return (
                            <li key={p.id}>
                              <button type="button" onClick={() => openEdit(p)} aria-label={`Editar ${p.name}`} className="flex w-full items-center gap-3 p-3 text-left transition-colors hover:bg-(--soft)">
                                <span className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-(--soft) text-(--muted)">
                                  {p.image_url ? <Image src={mediaUrl(p.image_url)} alt="" fill unoptimized sizes="56px" className="object-cover" /> : <Utensils size={17} />}
                                </span>
                                <span className="min-w-0 flex-1">
                                  <span className="flex items-center gap-1.5 text-[14.5px] font-semibold"><span className="truncate">{p.name}</span>{p.is_star && <Star size={12} className="shrink-0 fill-current" />}</span>
                                  {money && m.warn && <span className="block truncate text-[12px] text-[#a33a2b]">{m.label}</span>}
                                </span>
                                <span className="shrink-0 text-[14px] font-semibold tabular-nums">{kz(p.price)}</span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </Card>
                </>
              )}

              {tab === "profit" && <Dishes slug={slug} stamp={stamp + saved} onEdit={(id) => { const p = products.find((x) => x.id === id); if (p) openEdit(p); }} />}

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
                      <div key={code} className="break-inside-avoid rounded-2xl border border-[#e7eaf0] bg-[#ffffff] p-4 text-center text-[#101c30]">
                        <QRCodeSVG value={`${menuUrl}?table=${code}`} size={200} marginSize={0} bgColor="transparent" fgColor="#101c30" className="h-auto w-full" />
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

      <nav aria-label="Principal" className="fixed inset-x-2 bottom-2 z-40 grid grid-cols-4 rounded-full border border-(--line) bg-(--card) p-1 shadow-(--shadow-up) md:hidden print:hidden">
        {GROUPS.map((g) => (
          <button key={g.id} type="button" onClick={() => setTab(g.items[0].id as Tab)} aria-label={g.label} aria-current={g === group ? "page" : undefined} className={`flex h-11 items-center justify-center rounded-full ${g === group ? "bg-(--strong) text-(--on-strong)" : "text-(--muted)"}`}>
            <g.icon size={18} strokeWidth={1.6} />
          </button>
        ))}
      </nav>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent data-gc={theme} data-lenis-prevent className="gc-control max-h-[92dvh] max-w-md overflow-y-auto rounded-3xl border-(--line) bg-(--card) text-(--ink) [--fi-surface:var(--card)]">
          <DialogHeader><DialogTitle>{editing?.id ? "Editar produto" : "Novo produto"}</DialogTitle></DialogHeader>
          {editing && (
            <form onSubmit={saveProduct} className="space-y-4">
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-(--line) p-3 text-[13px]">
                <span className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-(--soft) text-(--muted)">
                  {editing.form.image_url ? <Image src={mediaUrl(editing.form.image_url)} alt="" fill unoptimized sizes="56px" className="object-cover" /> : <Plus size={18} />}
                </span>
                {editing.form.image_url ? "Trocar fotografia" : "Fotografia do prato"}
                <input type="file" accept={IMAGES.join(",")} className="sr-only" onChange={(e) => pick(e, (image_url) => set({ image_url }))} />
              </label>
              <FloatingInput label="Nome" required maxLength={255} value={editing.form.name} onChange={(e) => set({ name: e.target.value })} />
              <div className={`grid gap-3 ${money ? "grid-cols-2" : ""}`}>
                <FloatingInput label="Preço (Kz)" required type="number" min={1} inputMode="numeric" value={editing.form.price} onChange={(e) => set({ price: e.target.value })} />
                {money && <FloatingInput label="Custo (Kz)" type="number" min={0} inputMode="numeric" value={editing.form.cost_price} onChange={(e) => set({ cost_price: e.target.value })} />}
              </div>
              <div>
                <p className="mb-2 text-[13px] text-(--muted)">Categoria</p>
                <div className="flex flex-wrap gap-2">
                  {categories.map((c) => {
                    const on = editing.form.category_id === String(c.id);
                    return <button key={c.id} type="button" aria-pressed={on} onClick={() => set({ category_id: String(c.id) })} className={`rounded-full border px-4 py-2 text-[13px] font-medium ${on ? "border-(--strong) bg-(--strong) text-(--on-strong)" : "border-(--line)"}`}>{c.name}</button>;
                  })}
                  {newCategory === null && <button type="button" onClick={() => setNewCategory("")} className="flex items-center gap-1 rounded-full border border-dashed border-(--line) px-4 py-2 text-[13px]"><Plus size={14} /> Nova</button>}
                </div>
                {newCategory !== null && (
                  <div className="mt-2 flex gap-2">
                    <FloatingInput label="Nome da categoria" autoFocus maxLength={80} value={newCategory} onChange={(e) => setNewCategory(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void addCategory(); } }} />
                    <button type="button" disabled={busy || !newCategory.trim()} onClick={() => void addCategory()} className={secondary}>Criar</button>
                  </div>
                )}
              </div>
              {more ? (
                <>
                  <FloatingTextarea label="Descrição (opcional)" rows={3} maxLength={500} value={editing.form.description} onChange={(e) => set({ description: e.target.value })} />
                  <label className="flex items-center gap-3 text-[13px]">
                    <input type="checkbox" checked={editing.form.is_star} onChange={(e) => set({ is_star: e.target.checked })} className="h-5 w-5 accent-(--strong)" />
                    Destacar no topo do menu
                  </label>
                </>
              ) : (
                <button type="button" onClick={() => setMore(true)} className="text-[13px] font-medium underline underline-offset-4">Descrição e destaque</button>
              )}
              <button disabled={busy} className={`${primary} w-full !h-12`}>{busy ? "A guardar..." : "Guardar"}</button>
              {editing.id && <button type="button" onClick={() => { setRemoving({ path: `products/${editing.id}`, name: editing.form.name }); setEditing(null); }} className="flex h-10 w-full items-center justify-center gap-2 text-[13px] text-(--muted) hover:text-(--ink)"><Trash2 size={14} /> Remover produto</button>}
              {!editing.id && <button disabled={busy} value="another" className={`${secondary} w-full !h-12`}>Guardar e adicionar outro</button>}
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
