import { MenuClient } from "@/components/MenuClient";
import { Suspense } from "react";
import type { Restaurant } from "@/types";

async function getMenu(slug: string): Promise<Restaurant> {
  const API = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";
  const res = await fetch(`${API}/api/karta/${slug}`, { cache: "no-store" });
  if (!res.ok) throw new Error("API");
  return res.json();
}

async function Loader({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const restaurant = await getMenu(slug);
  return <MenuClient restaurant={restaurant} />;
}

/* esqueleto com a forma do menu, em vez de "A carregar..." */
function MenuSkeleton() {
  return (
    <div role="status" aria-label="A carregar o menu" className="mx-auto max-w-xl animate-pulse px-5 py-8">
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

export default function KartaPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <main className="min-h-screen bg-[#f3f1eb] text-[#101b30]">
      <Suspense fallback={<MenuSkeleton />}>
        <Loader params={params} />
      </Suspense>
    </main>
  );
}
