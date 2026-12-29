"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { Logo } from "@/app/control/_control/Logo";
import { CTA } from "./cta";

const LINKS = [
  ["#sistema", "Sistema"],
  ["#calculadora", "Calculadora"],
  ["#perguntas", "Perguntas"],
] as const;

export function Header() {
  const [small, setSmall] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const read = () => setSmall(window.scrollY > 24);
    read();
    window.addEventListener("scroll", read, { passive: true });
    return () => window.removeEventListener("scroll", read);
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-2.5">
      <div className={`mx-auto flex h-14 items-center lg:h-[72px] justify-between rounded-full border pr-1.5 transition-all duration-500 ${small || open ? "max-w-[880px] border-[#101c30]/10 bg-[#f9f8f4] pl-5 shadow-[0_14px_30px_-24px_rgb(16_28_48/0.5)]" : "max-w-[1192px] border-transparent pl-2"}`}>
        <Link href="/" aria-label="Growy, início" className="flex items-center">
          <Logo height={24} maxWidth={110} />
        </Link>
        <nav className="hidden items-center gap-8 text-[15px] font-medium text-[#5e636b] md:flex">
          {LINKS.map(([href, label]) => <a key={href} href={href} className="transition-colors hover:text-[#101c30]">{label}</a>)}
        </nav>
        <div className="flex items-center gap-1">
          <Link href="/entrar" className="rounded-full px-3 py-2 text-[13px] font-medium lg:text-[15px]">Entrar</Link>
          <a href={CTA.href} className="lp-primary h-9 px-4 text-[13px] lg:h-12 lg:px-6 lg:text-[15px] max-[380px]:!hidden">{CTA.label}</a>
          <button type="button" onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open} className="flex h-9 w-9 items-center justify-center rounded-full md:hidden">
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>
      {open && (
        <nav className="mx-auto mt-2 flex max-w-[880px] flex-col rounded-2xl border border-[#101c30]/10 bg-[#f9f8f4] p-2 md:hidden">
          {LINKS.map(([href, label]) => <a key={href} href={href} onClick={() => setOpen(false)} className="rounded-xl px-4 py-3 text-[15px] font-medium">{label}</a>)}
        </nav>
      )}
    </header>
  );
}
