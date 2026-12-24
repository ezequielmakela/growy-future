"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  ChefHat,
  LayoutDashboard,
  LogOut,
  QrCode,
  Shield,
  TrendingUp,
  Users,
} from "lucide-react";
import { authFetch } from "@/lib/session";

interface Props {
  slug: string;
  name: string;
  role: "owner" | "manager" | "kitchen" | string;
  isStaff?: boolean;
  active: "karta" | "volta" | "konta" | "admin" | "kds";
  children: React.ReactNode;
}

export function AppShell({ slug, name, role, isStaff, active, children }: Props) {
  const router = useRouter();
  const isOwner = role === "owner";

  const links = [
    { key: "karta", href: `/karta/${slug}`, label: "Karta", icon: QrCode },
    { key: "volta", href: `/volta/${slug}`, label: "Volta", icon: Users },
    ...(isOwner ? [{ key: "konta", href: `/konta/${slug}`, label: "Konta", icon: TrendingUp }] : []),
    { key: "admin", href: `/admin/${slug}`, label: "Gerência", icon: LayoutDashboard },
    { key: "kds", href: `/kds/${slug}`, label: "Cozinha", icon: ChefHat },
  ] as const;

  const logout = async () => {
    await authFetch("/api/auth/logout", { method: "POST" });
    router.push("/entrar");
  };

  return (
    <div className="min-h-screen bg-[#050912] text-[#f3f1eb] md:flex">
      <aside className="md:sticky md:top-0 md:flex md:h-screen md:w-60 md:shrink-0 md:flex-col md:border-r md:border-white/[0.06] md:p-5">
        <Link href="/entrar" className="mb-6 block">
          <p className="font-display text-base font-semibold leading-tight">{name}</p>
          <p className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#858b94]">
            Growy OS · {role}
          </p>
        </Link>

        <nav className="hidden md:flex md:flex-col md:gap-1">
          {links.map((l) => {
            const Icon = l.icon;
            const isActive = active === l.key;
            return (
              <Link
                key={l.key}
                href={l.href}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                  isActive
                    ? "bg-[#b89a62]/15 text-[#b89a62]"
                    : "text-[#858b94] hover:bg-white/[0.04] hover:text-[#f3f1eb]"
                }`}
              >
                <Icon size={16} /> {l.label}
              </Link>
            );
          })}

          {isStaff && (
            <Link
              href="/ops"
              className="mt-2 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-[#858b94] hover:bg-white/[0.04] hover:text-[#f3f1eb]"
            >
              <Shield size={16} /> Growy Ops
            </Link>
          )}
        </nav>

        <button
          onClick={logout}
          className="mt-auto hidden items-center gap-2 text-xs text-[#858b94] hover:text-[#f3f1eb] md:flex"
        >
          <LogOut size={14} /> Terminar sessão
        </button>
      </aside>

      <div className="flex-1">
        <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-3 md:hidden">
          <div>
            <p className="text-sm font-semibold">{name}</p>
            <p className="font-mono-tech text-[9px] uppercase text-[#858b94]">{role}</p>
          </div>
          <button onClick={logout} className="text-xs text-[#858b94]">
            Sair
          </button>
        </div>

        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</div>

        <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-white/[0.08] bg-[#080e1b]/95 p-1.5 backdrop-blur md:hidden">
          {links.map((l) => {
            const Icon = l.icon;
            const isActive = active === l.key;
            return (
              <Link
                key={l.key}
                href={l.href}
                className={`flex flex-col items-center gap-1 rounded-xl py-2 text-[10px] ${
                  isActive ? "bg-[#b89a62]/15 text-[#b89a62]" : "text-[#858b94]"
                }`}
              >
                <Icon size={16} />
                {l.label}
              </Link>
            );
          })}
        </nav>
        <div className="h-20 md:hidden" />
      </div>
    </div>
  );
}
