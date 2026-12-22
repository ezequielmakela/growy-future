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
    <div
      role="status"
      aria-label="A carregar o menu"
      className="mx-auto max-w-xl animate-pulse px-5 py-8"
    >
      <div className="h-9 w-2/3 rounded-full bg-[#101b30]/10" />
      <div className="mt-3 h-4 w-1/3 rounded-full bg-[#101b30]/5" />
      <div className="mt-8 flex gap-2">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-10 w-24 rounded-full bg-[#101b30]/[0.07]" />
        ))}
      </div>
      <div className="mt-6 space-y-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex gap-4 rounded-3xl bg-white p-3">
            <div className="h-24 w-24 shrink-0 rounded-2xl bg-[#101b30]/[0.07]" />
            <div className="flex-1 space-y-3 py-3">
              <div className="h-4 w-3/4 rounded-full bg-[#101b30]/10" />
              <div className="h-3 w-1/2 rounded-full bg-[#101b30]/5" />
              <div className="h-4 w-1/4 rounded-full bg-[#b89a62]/25" />
            </div>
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
      <Link
        href="/"
        className="mt-2 inline-flex h-11 items-center rounded-full bg-[#101b30] px-6 text-sm font-semibold text-[#f3f1eb]"
      >
        Voltar
      </Link>
    </div>
  );
}

export default function KartaPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <main className="min-h-screen bg-[#f3f1eb] text-[#101b30]">
      <Suspense fallback={<MenuSkeleton />}>
        <Loader params={params} />
      </Suspense>
    </main>
  );
}
