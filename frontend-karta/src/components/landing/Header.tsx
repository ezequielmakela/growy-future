"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { CTA } from "./cta";

const LINKS = [
  ["#sistema", "Sistema"],
  ["#metodo", "Método"],
  ["#perguntas", "Perguntas"],
] as const;

export function Header() {
  const [small, setSmall] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const read = () => setSmall(window.scrollY > 32);
    read();
    window.addEventListener("scroll", read, { passive: true });
    return () => window.removeEventListener("scroll", read);
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3">
      <div className={`mx-auto flex items-center justify-between rounded-full border transition-all duration-500 ${small || open ? "h-12 max-w-[820px] border-[#101c30]/10 bg-[#f9f8f4]/95 pl-4 pr-1.5 shadow-[0_12px_26px_-20px_rgb(16_28_48/0.45)] backdrop-blur-xl" : "h-14 max-w-[1120px] border-transparent px-1"}`}>
        <Link href="/" aria-label="Growy, início" className="flex items-center">
          {/* <Image src="" alt="Growy" width={96} height={26} unoptimized className="h-6 w-auto object-contain" /> */}
          <h1><b>Growy</b></h1>
        </Link>

        <nav className="hidden items-center gap-7 text-[13px] font-medium text-[#5e636b] md:flex">
          {LINKS.map(([href, label]) => (
            <a key={href} href={href} className="transition-colors hover:text-[#101c30]">{label}</a>
          ))}
        </nav>

        <div className="flex items-center gap-1">
          <Link href="/entrar" className="rounded-full px-3.5 py-1.5 text-[13px] font-medium">Entrar</Link>
          <a href={CTA.href} className="lp-primary h-9 px-4 text-[12.5px] max-sm:!hidden">{CTA.label}</a>
          <button type="button" onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open} className="flex h-9 w-9 items-center justify-center rounded-full md:hidden">
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {open && (
        <nav className="mx-auto mt-2 flex max-w-[820px] flex-col rounded-3xl border border-[#101c30]/10 bg-[#f9f8f4] p-3 md:hidden">
          {LINKS.map(([href, label]) => (
            <a key={href} href={href} onClick={() => setOpen(false)} className="rounded-2xl px-4 py-3 text-[15px] font-medium">{label}</a>
          ))}
          <a href={CTA.href} className="lp-primary mt-2 h-11 text-[14px]">{CTA.label}</a>
        </nav>
      )}
    </header>
  );
}
