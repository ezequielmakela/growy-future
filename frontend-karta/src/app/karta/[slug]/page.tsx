import { Suspense } from "react";
import Link from "next/link";
import { MenuClient } from "@/components/MenuClient";
import type { Restaurant } from "@/types";

async function getMenu(slug: string): Promise<Restaurant | null> {
  /* o endereço vem do utilizador: só letras, números e hífen chegam à API */
  if (!/^[a-z0-9-]{1,60}$/i.test(slug)) return null;
  const API = process.env.NEXT_PUBLIC_API_URL || "https://api.growygrowth.com";
  try {
    const res = await fetch(`${API}/api/karta/${slug}`, { cache: "no-store" });
    return res.ok ? ((await res.json()) as Restaurant) : null;
  } catch {
    return null;
  }
}

async function Loader({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const restaurant = await getMenu(slug);
  return restaurant ? <MenuClient restaurant={restaurant} /> : <MenuUnavailable />;
}

function MenuSkeleton() {
  return (
    <div role="status" aria-label="A carregar o menu" className="mx-auto max-w-2xl animate-pulse px-5 pt-5">
      <div className="h-10 w-44 rounded-full bg-[#1b1b1d]/[0.08]" />
      <div className="mt-5 h-60 rounded-3xl bg-[#1b1b1d]/[0.07]" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="mt-4 h-28 rounded-2xl bg-[#1b1b1d]/[0.05]" />
      ))}
    </div>
  );
}

function MenuUnavailable() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-2xl font-semibold tracking-[-0.03em]">Menu indisponível</h1>
      <p className="max-w-xs text-sm text-[#66696f]">Tenta novamente dentro de momentos ou chama a equipa.</p>
      <Link href="/" className="mt-2 inline-flex h-12 items-center rounded-full bg-[#1b1b1d] px-6 text-sm font-medium text-[#f3f1eb]">Voltar</Link>
    </div>
  );
}

export default function KartaPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <main className="min-h-dvh bg-[#f3f1eb] text-[#1b1b1d]">
      <Suspense fallback={<MenuSkeleton />}>
        <Loader params={params} />
      </Suspense>
    </main>
  );
}
