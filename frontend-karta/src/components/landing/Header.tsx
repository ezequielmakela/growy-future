"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { Logo } from "@/app/control/_control/Logo";
import { CTA } from "./cta";

const LINKS = [
  ["/#sistema", "Sistema"],
  ["/#calculadora", "Calculadora"],
  ["/#diagnostico", "Diagnóstico"],
  ["/#perguntas", "Perguntas"],
] as const;

/* no topo tem a largura do conteúdo; ao descer encolhe para uma pílula */
export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  const pill = scrolled && !open;

  useEffect(() => {
    const read = () => setScrolled(window.scrollY > 16);
    read();
    window.addEventListener("scroll", read, { passive: true });
    return () => window.removeEventListener("scroll", read);
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3">
      <div className={`mx-auto flex items-center justify-between rounded-full border pr-1.5 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${pill ? "h-11 max-w-[320px] pl-3.5 md:max-w-[760px] lg:h-12" : "h-12 max-w-[1192px] pl-4 lg:h-[52px]"} ${scrolled || open ? "border-[#e7eaf0] bg-white/90 shadow-[0_14px_32px_-24px_rgb(16_28_48/0.5)] backdrop-blur-md" : "border-transparent"}`}>
        <Link href="/" aria-label="Growy, início" className="flex items-center">
          <Logo height={20} maxWidth={92} />
        </Link>
        <nav className="hidden items-center gap-7 text-[13.5px] font-medium text-[#4a5568] md:flex">
          {LINKS.map(([href, label]) => <Link key={href} href={href} className="transition-colors hover:text-[#101c30]">{label}</Link>)}
        </nav>
        <div className="flex items-center gap-1">
          <Link href="/entrar" className={`rounded-full px-3 py-1.5 text-[13px] font-medium ${pill ? "max-md:hidden" : ""}`}>Entrar</Link>
          <a href={CTA.href} className="lp-primary h-9 px-4 text-[13px] max-[380px]:!hidden">{CTA.label}</a>
          <button type="button" onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open} className="flex h-9 w-9 items-center justify-center rounded-full md:hidden">
            {open ? <X size={17} /> : <Menu size={17} />}
          </button>
        </div>
      </div>
      {open && (
        <nav className="mx-auto mt-2 flex max-w-[1192px] flex-col rounded-2xl border border-[#e7eaf0] bg-white p-2 md:hidden">
          {LINKS.map(([href, label]) => <Link key={href} href={href} onClick={() => setOpen(false)} className="rounded-xl px-4 py-3 text-[15px] font-medium">{label}</Link>)}
          <Link href="/entrar" onClick={() => setOpen(false)} className="rounded-xl px-4 py-3 text-[15px] font-medium">Entrar</Link>
        </nav>
      )}
    </header>
  );
}
