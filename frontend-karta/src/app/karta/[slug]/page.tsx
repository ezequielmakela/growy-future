import { MenuClient } from "@/components/MenuClient";
import { Suspense } from "react";
import Link from "next/link";
import type { Restaurant } from "@/types";

async function getMenu(slug: string): Promise<Restaurant | null> {
  const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
  try {
    const res = await fetch(`${API}/api/karta/${slug}`, { cache: "no-store" });
    if (!res.ok) return null;
    return (await res.json()) as Restaurant;
  } catch {
    return null;
  }
}

async function Loader({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const restaurant = await getMenu(slug);
  if (!restaurant) return <MenuUnavailable />;
  return <MenuClient restaurant={restaurant} />;
}

function MenuSkeleton() {
  return (
    <div role="status" aria-label="A carregar o menu" className="mx-auto max-w-lg animate-pulse px-4">
      <div className="flex h-20 items-center justify-center">
        <div className="h-5 w-32 rounded-full bg-[#101b30]/10" />
      </div>
      <div className="aspect-[4/5] max-h-[52svh] w-full rounded-[28px] bg-[#101b30]/[0.08]" />
      <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-6">
        {[0, 1, 2, 3].map((i) => (
          <div key={i}>
            <div className="aspect-square rounded-[22px] bg-[#101b30]/[0.07]" />
            <div className="mt-3 h-3.5 w-3/4 rounded-full bg-[#101b30]/10" />
            <div className="mt-2 h-3 w-1/3 rounded-full bg-[#101b30]/5" />
          </div>
        ))}
      </div>
    </div>
  );
}

function MenuUnavailable() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#f3f1eb] px-6 text-center text-[#101b30]">
      <h1 className="font-display text-2xl font-semibold">Menu indisponível</h1>
      <p className="max-w-sm text-sm text-[#101b30]/60">
        Não conseguimos carregar o menu agora. Tenta novamente dentro de momentos ou chama a equipa.
      </p>
      <Link href="/" className="mt-2 inline-flex h-11 items-center rounded-full bg-[#101b30] px-6 text-sm font-semibold text-[#f3f1eb]">
        Voltar
      </Link>
    </div>
  );
}

export default function KartaPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <main className="min-h-screen bg-[#f3f1eb] text-[#101b30]">
      <Suspense fallback={<MenuSkeleton />}>
        <Loader params={params} />
      </Suspense>
    </main>
  );
}
