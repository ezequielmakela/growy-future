"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const links = [
    { href: "#karta", label: "Karta" },
    { href: "#volta", label: "Volta" },
    { href: "#konta", label: "Konta" },
    { href: "#faq", label: "FAQ" },
  ];

  return (
    <header
      className={`fixed inset-x-0 z-50 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        scrolled ? "top-3 px-4" : "top-0 px-0"
      }`}
    >
      <div
        style={{ maxWidth: scrolled ? "860px" : "1320px" }}
        className={`mx-auto transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] flex items-center justify-between ${
          scrolled
            ? "rounded-full px-4 py-2 bg-[#070d19]/90 ring-1 ring-[#b89a62]/25 shadow-[0_12px_44px_rgba(0,0,0,0.6)] backdrop-blur-2xl"
            : "rounded-none px-5 sm:px-8 py-4 bg-[#050912]/80 border-b border-white/[0.06] backdrop-blur-xl"
        }`}
      >
        {/* Logotipo limpo, sem círculo */}
        <Link href="/" className="flex items-center shrink-0">
          <Image
            src="/logo.jpg"
            alt="Growy OS"
            width={108}
            height={30}
            unoptimized
            className="h-7 w-auto object-contain"
          />
        </Link>

        {/* Links centrados */}
        <nav className="hidden md:flex items-center gap-7 text-[13px] font-medium text-[#858b94]">
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="hover:text-[#f3f1eb] transition-colors duration-200"
            >
              {l.label}
            </a>
          ))}
        </nav>

        {/* Ações à direita */}
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/entrar"
            className="hidden sm:inline-flex px-3.5 py-2 rounded-full text-xs font-medium text-[#f3f1eb]/85 hover:text-[#f3f1eb] transition-colors"
          >
            Entrar
          </Link>

          <Link
            href="/registar"
            className="hidden sm:inline-flex px-4 py-2 rounded-full text-xs font-semibold bg-[#b89a62] text-[#101b30] hover:bg-[#c8aa72] transition-colors"
          >
            Começar Agora
          </Link>

          <button
            onClick={() => setOpen((v) => !v)}
            className="md:hidden w-9 h-9 rounded-full flex items-center justify-center text-[#f3f1eb]/85 border border-white/[0.1]"
            aria-label="Menu"
          >
            {open ? <X size={16} /> : <Menu size={16} />}
          </button>
        </div>
      </div>

      {/* Menu mobile */}
      {open && (
        <div className="md:hidden mx-4 mt-2 rounded-2xl bg-[#070d19]/95 ring-1 ring-white/[0.08] backdrop-blur-2xl p-4 space-y-3">
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="block text-sm py-1.5 text-[#858b94] hover:text-[#f3f1eb]"
            >
              {l.label}
            </a>
          ))}
          <div className="pt-3 border-t border-white/[0.06] grid grid-cols-2 gap-2">
            <Link
              href="/entrar"
              onClick={() => setOpen(false)}
              className="text-center py-2.5 rounded-xl ring-1 ring-white/[0.1] text-xs font-medium text-[#f3f1eb]"
            >
              Entrar
            </Link>
            <Link
              href="/registar"
              onClick={() => setOpen(false)}
              className="text-center py-2.5 rounded-xl bg-[#b89a62] text-[#101b30] text-xs font-semibold"
            >
              Começar Agora
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
