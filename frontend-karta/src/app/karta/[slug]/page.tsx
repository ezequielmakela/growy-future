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

export default function KartaPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <main className="min-h-screen bg-[#f3f1eb] text-[#101b30]">
      <Suspense
        fallback={
          <div className="flex h-screen items-center justify-center text-[#858b94] text-sm">
            A carregar...
          </div>
        }
      >
        <Loader params={params} />
      </Suspense>
    </main>
  );
}
