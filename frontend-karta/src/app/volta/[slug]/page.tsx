"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  Check,
  Gift,
  MessageCircle,
  Search,
  Users,
  Wallet,
} from "lucide-react";
import { API } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface Customer {
  id: number;
  name?: string | null;
  whatsapp: string;
  total_visits: number;
  total_spent: number | string;
  last_visit_at?: string | null;
}

type Filter = "all" | "recurrent" | "occasional";

const fmt = (v: number) =>
  new Intl.NumberFormat("pt-AO", {
    style: "currency",
    currency: "AOA",
    maximumFractionDigits: 0,
  }).format(v || 0);

function titleFromSlug(slug: string) {
  return slug
    .split("-")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function StampDots({ visits, size = "sm" }: { visits: number; size?: "sm" | "md" }) {
  const filled = Math.min(4, Math.max(0, visits));
  const dim = size === "md" ? "w-3.5 h-3.5" : "w-2 h-2";

  return (
    <div className="flex items-center gap-1">
      {[0, 1, 2, 3].map((i) => (
        <span
          key={i}
          className={`${dim} rounded-full ${
            i < filled
              ? "bg-[#b89a62]"
              : "border border-white/20 bg-transparent"
          }`}
        />
      ))}
    </div>
  );
}

export default function VoltaPage() {
  const { slug } = useParams<{ slug: string }>();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [selected, setSelected] = useState<Customer | null>(null);

  const load = useCallback(async () => {
    if (!slug) return;
    setError("");
    try {
      const res = await fetch(`${API}/api/volta/${slug}/customers`, {
        cache: "no-store",
      });
      if (!res.ok) throw new Error("Falha ao carregar o CRM.");
      const data: Customer[] = await res.json();
      setCustomers(data);
    } catch {
      setError("Não foi possível carregar os clientes.");
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    let active = true;
    const run = async () => {
      await Promise.resolve();
      if (active) await load();
    };
    void run();
    return () => {
      active = false;
    };
  }, [load]);

  const stats = useMemo(() => {
    const totalSpent = customers.reduce(
      (acc, c) => acc + Number(c.total_spent || 0),
      0
    );
    const rewardReady = customers.filter((c) => c.total_visits >= 4).length;
    return { totalSpent, rewardReady };
  }, [customers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      const matchesSearch =
        !q ||
        (c.name || "").toLowerCase().includes(q) ||
        c.whatsapp.toLowerCase().includes(q);

      if (!matchesSearch) return false;
      if (filter === "recurrent") return c.total_visits >= 2;
      if (filter === "occasional") return c.total_visits <= 1;
      return true;
    });
  }, [customers, search, filter]);

  const sendWhatsApp = (
    c: Customer,
    kind: "reward" | "reactivate" | "stamps"
  ) => {
    const restaurant = titleFromSlug(slug);
    const phone = c.whatsapp.replace(/\s+/g, "").replace(/^\+/, "");
    const name = c.name || "";

    let msg = "";
    if (kind === "reward") {
      msg = `Olá ${name}! Parabéns — atingiste 4 visitas no ${restaurant}. A tua recompensa está pronta: passa hoje para levantar o teu café/brinde. ☕`;
    } else if (kind === "reactivate") {
      msg = `Olá ${name}! Sentimos a tua falta no ${restaurant}. Passa esta semana e o teu café é por nossa conta. ☕`;
    } else {
      const remaining = Math.max(0, 4 - c.total_visits);
      msg = `Olá ${name}! Obrigado pela preferência no ${restaurant}. Tens ${c.total_visits} selo(s) — faltam ${remaining} para a recompensa.`;
    }

    window.open(
      `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`,
      "_blank"
    );
  };

  const restaurantName = slug ? titleFromSlug(slug) : "Restaurante";

  return (
    <main className="min-h-screen bg-[#050912] text-[#f3f1eb] px-4 sm:px-6 py-10 sm:py-12 selection:bg-[#b89a62] selection:text-[#101b30]">
      <div className="max-w-6xl mx-auto">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-[#858b94] hover:text-[#f3f1eb] transition-colors"
        >
          <ArrowLeft size={14} /> Voltar ao portal
        </Link>

        <header className="mt-6 mb-8">
          <div className="flex items-center gap-3">
            <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight">
              Volta
            </h1>
            <Badge
              variant="outline"
              className="font-mono-tech text-[9px] uppercase tracking-[0.16em] border-white/[0.12] text-[#858b94]"
            >
              CRM
            </Badge>
          </div>
          <p className="text-sm text-[#858b94] mt-1.5">
            Recorrência medida, não esperada.
          </p>
        </header>

        {/* Regra de fidelização */}
        <div className="mb-6 rounded-2xl border border-[#b89a62]/25 bg-[#b89a62]/[0.07] px-4 py-3 flex items-center gap-3 text-xs text-[#f3f1eb]/85">
          <Gift size={15} className="text-[#b89a62] shrink-0" />
          <span>
            Regra ativa: <strong>4 visitas no mês</strong> desbloqueiam
            recompensa. O cliente recebe o lembrete por WhatsApp.
          </span>
        </div>

        {/* KPIs */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-6">
          <Card className="bg-[#0a1120] border-white/[0.08] rounded-2xl">
            <CardContent className="p-5">
              <div className="flex items-center gap-2 text-[#858b94] mb-3">
                <Users size={15} className="text-[#b89a62]" />
                <span className="font-mono-tech text-[10px] uppercase tracking-[0.16em]">
                  Clientes
                </span>
              </div>
              <p className="font-display text-2xl sm:text-3xl font-semibold tabular-nums">
                {customers.length}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-[#0a1120] border-white/[0.08] rounded-2xl">
            <CardContent className="p-5">
              <div className="flex items-center gap-2 text-[#858b94] mb-3">
                <Wallet size={15} className="text-[#b89a62]" />
                <span className="font-mono-tech text-[10px] uppercase tracking-[0.16em]">
                  LTV acumulado
                </span>
              </div>
              <p className="font-display text-2xl sm:text-3xl font-semibold tabular-nums">
                {fmt(stats.totalSpent)}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-[#0a1120] border-white/[0.08] rounded-2xl">
            <CardContent className="p-5">
              <div className="flex items-center gap-2 text-[#858b94] mb-3">
                <Gift size={15} className="text-[#b89a62]" />
                <span className="font-mono-tech text-[10px] uppercase tracking-[0.16em]">
                  Recompensas prontas
                </span>
              </div>
              <p className="font-display text-2xl sm:text-3xl font-semibold tabular-nums text-[#b89a62]">
                {stats.rewardReady}
              </p>
            </CardContent>
          </Card>
        </section>

        {/* Barra de pesquisa + filtros */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="relative w-full sm:w-72">
            <Search
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#858b94]"
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Procurar por nome ou WhatsApp..."
              className="pl-9 h-10 rounded-xl bg-[#0a1120] border-white/[0.1] text-sm text-[#f3f1eb] placeholder:text-[#858b94]/60"
            />
          </div>

          <div className="flex items-center gap-1.5">
            {(
              [
                ["all", "Todos"],
                ["recurrent", "Recorrentes"],
                ["occasional", "Ocasionais"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setFilter(key)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors border ${
                  filter === key
                    ? "bg-[#b89a62] text-[#101b30] border-[#b89a62]"
                    : "bg-transparent text-[#858b94] border-white/[0.1] hover:text-[#f3f1eb]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Estado */}
        {loading ? (
          <div className="rounded-2xl border border-white/[0.08] bg-[#0a1120] p-6 space-y-3 animate-pulse">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-12 rounded-xl bg-white/[0.04]" />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-white/[0.08] bg-[#0a1120] p-10 text-center space-y-4">
            <p className="text-sm text-[#858b94]">{error}</p>
            <Button
              onClick={() => void load()}
              className="rounded-full bg-[#b89a62] text-[#101b30] hover:bg-[#c8aa72]"
            >
              Tentar novamente
            </Button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/[0.12] p-12 text-center text-sm text-[#858b94]">
            Sem clientes para mostrar.
          </div>
        ) : (
          <>
            {/* Tabela desktop */}
            <div className="hidden md:block rounded-2xl border border-white/[0.08] bg-[#0a1120] overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="border-white/[0.06] hover:bg-transparent">
                    {[
                      "Cliente",
                      "WhatsApp",
                      "Selos",
                      "Gasto total",
                      "Ação",
                    ].map((h, i) => (
                      <TableHead
                        key={h}
                        className={`font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[#858b94] ${
                          i === 4 ? "text-right" : ""
                        }`}
                      >
                        {h}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((c) => {
                    const rewardReady = c.total_visits >= 4;
                    return (
                      <TableRow
                        key={c.id}
                        className="border-white/[0.05] hover:bg-white/[0.02]"
                      >
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-[#b89a62]/15 text-[#b89a62] flex items-center justify-center font-display text-xs font-semibold">
                              {c.name ? c.name.charAt(0).toUpperCase() : "C"}
                            </div>
                            <div>
                              <p className="text-sm font-medium text-[#f3f1eb]">
                                {c.name || "Cliente"}
                              </p>
                              {rewardReady && (
                                <p className="font-mono-tech text-[9px] uppercase tracking-[0.14em] text-[#b89a62]">
                                  Recompensa pronta
                                </p>
                              )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-[#858b94]">
                          {c.whatsapp}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2.5">
                            <StampDots visits={c.total_visits} />
                            <span className="font-mono-tech text-xs text-[#f3f1eb]/80">
                              {Math.min(4, c.total_visits)}/4
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm font-medium tabular-nums text-[#f3f1eb]">
                          {fmt(Number(c.total_spent || 0))}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setSelected(c)}
                              className="h-8 px-3 rounded-lg text-xs text-[#f3f1eb]/80 hover:text-[#f3f1eb] hover:bg-white/[0.05]"
                            >
                              Cartão
                            </Button>
                            <Button
                              size="sm"
                              onClick={() =>
                                sendWhatsApp(
                                  c,
                                  rewardReady
                                    ? "reward"
                                    : c.total_visits <= 1
                                    ? "reactivate"
                                    : "stamps"
                                )
                              }
                              className="h-8 px-3 rounded-lg text-xs bg-[#25D366]/15 text-[#25D366] hover:bg-[#25D366] hover:text-[#101b30]"
                            >
                              <MessageCircle size={13} className="mr-1.5" />
                              WhatsApp
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            {/* Cards mobile */}
            <div className="md:hidden space-y-3">
              {filtered.map((c) => {
                const rewardReady = c.total_visits >= 4;
                return (
                  <div
                    key={c.id}
                    className="rounded-2xl border border-white/[0.08] bg-[#0a1120] p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-[#b89a62]/15 text-[#b89a62] flex items-center justify-center font-display text-sm font-semibold">
                          {c.name ? c.name.charAt(0).toUpperCase() : "C"}
                        </div>
                        <div>
                          <p className="text-sm font-medium">
                            {c.name || "Cliente"}
                          </p>
                          <p className="text-xs text-[#858b94]">{c.whatsapp}</p>
                        </div>
                      </div>
                      <Badge
                        variant="outline"
                        className={`font-mono-tech text-[9px] uppercase tracking-[0.12em] shrink-0 ${
                          rewardReady
                            ? "border-[#b89a62]/40 text-[#b89a62]"
                            : "border-white/[0.12] text-[#858b94]"
                        }`}
                      >
                        {rewardReady ? "Recompensa" : `${Math.min(4, c.total_visits)}/4`}
                      </Badge>
                    </div>

                    <div className="flex items-center justify-between">
                      <StampDots visits={c.total_visits} size="md" />
                      <span className="text-sm font-medium tabular-nums">
                        {fmt(Number(c.total_spent || 0))}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <Button
                        variant="outline"
                        onClick={() => setSelected(c)}
                        className="h-9 rounded-xl text-xs border-white/[0.12] bg-transparent text-[#f3f1eb]"
                      >
                        Ver cartão
                      </Button>
                      <Button
                        onClick={() =>
                          sendWhatsApp(
                            c,
                            rewardReady
                              ? "reward"
                              : c.total_visits <= 1
                              ? "reactivate"
                              : "stamps"
                          )
                        }
                        className="h-9 rounded-xl text-xs bg-[#25D366]/15 text-[#25D366] hover:bg-[#25D366] hover:text-[#101b30]"
                      >
                        WhatsApp
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Dialog: Cartão de fidelização */}
      <Dialog open={Boolean(selected)} onOpenChange={(v) => !v && setSelected(null)}>
        <DialogContent className="max-w-sm bg-[#0a1120] border-white/[0.12] text-[#f3f1eb] p-0 overflow-hidden rounded-3xl">
          <DialogHeader className="sr-only">
            <DialogTitle>Cartão de fidelização</DialogTitle>
          </DialogHeader>

          {selected && (
            <div className="p-5 space-y-5">
              {/* Cartão visual Warm White */}
              <div className="rounded-2xl bg-[#f3f1eb] text-[#101b30] p-5 shadow-xl">
                <div className="flex items-center justify-between mb-5">
                  <div className="flex items-center gap-2">
                    <Image
                      src="/logo.jpg"
                      alt="Growy"
                      width={24}
                      height={24}
                      unoptimized
                      className="h-6 w-6 object-contain rounded"
                    />
                    <span className="font-display text-sm font-semibold">
                      {restaurantName}
                    </span>
                  </div>
                  <span className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[#101b30]/60">
                    {Math.min(4, selected.total_visits)}/4 selos
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-2.5 mb-5">
                  {[0, 1, 2, 3].map((i) => {
                    const filled = i < Math.min(4, selected.total_visits);
                    return (
                      <div
                        key={i}
                        className={`aspect-square rounded-full flex items-center justify-center border ${
                          filled
                            ? "bg-[#101b30] border-[#101b30]"
                            : "bg-transparent border-[#101b30]/20"
                        }`}
                      >
                        {filled ? (
                          <span className="text-[#f3f1eb] font-display text-sm font-bold">
                            G
                          </span>
                        ) : (
                          <span className="text-[#101b30]/30 text-xs">•</span>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="border-t border-[#101b30]/10 pt-3 space-y-1">
                  <p className="font-mono-tech text-[9px] uppercase tracking-[0.16em] text-[#101b30]/50">
                    Recompensa
                  </p>
                  <p className="text-sm font-medium text-[#101b30]">
                    {selected.total_visits >= 4
                      ? "Recompensa desbloqueada: café ou brinde na próxima visita."
                      : `Faltam ${Math.max(
                          0,
                          4 - selected.total_visits
                        )} selos para a recompensa.`}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-[#858b94] px-1">
                <span>{selected.name || "Cliente"}</span>
                <span>{selected.whatsapp}</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="outline"
                  onClick={() => setSelected(null)}
                  className="h-10 rounded-xl border-white/[0.12] bg-transparent text-[#f3f1eb] text-xs"
                >
                  Fechar
                </Button>
                <Button
                  onClick={() =>
                    sendWhatsApp(
                      selected,
                      selected.total_visits >= 4
                        ? "reward"
                        : selected.total_visits <= 1
                        ? "reactivate"
                        : "stamps"
                    )
                  }
                  className="h-10 rounded-xl bg-[#b89a62] text-[#101b30] hover:bg-[#c8aa72] text-xs font-semibold"
                >
                  Enviar WhatsApp
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </main>
  );
}
