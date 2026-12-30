"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { BrandMark } from "@/components/Motion";

const LINKS = [
  { href: "#sistemas", label: "Sistemas" },
  { href: "#margem", label: "Margem" },
  { href: "#faq", label: "FAQ" },
];

const EASE = [0.22, 1, 0.36, 1] as const;

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("");
  const [hover, setHover] = useState<string | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 32);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          const id = `#${e.target.id}`;
          if (e.isIntersecting) setActive(id);
          else setActive((c) => (c === id ? "" : c));
        });
      },
      { rootMargin: "-35% 0px -45% 0px" }
    );
    LINKS.forEach((l) => {
      const el = document.querySelector(l.href);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    const desktop = window.matchMedia("(min-width: 768px)");
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    desktop.addEventListener("change", close);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      desktop.removeEventListener("change", close);
    };
  }, [open]);

  const highlighted = hover ?? active;

  return (
    <header className="fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-3 sm:pt-4">
      <div
        className={`flex w-full items-center justify-between rounded-full py-2 pr-2 pl-4 transition-all duration-300 sm:pl-5 ${
          open
            ? "max-w-6xl border border-transparent bg-transparent shadow-none"
            : scrolled
            ? "max-w-3xl border border-[#101C30]/10 bg-[#F3F1EB]/92 shadow-[0_6px_20px_-14px_rgba(16,28,48,0.16)] backdrop-blur-xl"
            : "max-w-5xl border border-transparent bg-transparent shadow-none"
        }`}
      >
        <Link
          href="/"
          onClick={() => setOpen(false)}
          className="flex shrink-0 items-center"
        >
          <BrandMark tone="ink" />
        </Link>

        <nav
          className="hidden items-center md:flex"
          onMouseLeave={() => setHover(null)}
        >
          {LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              onMouseEnter={() => setHover(l.href)}
              className={`relative rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors ${
                highlighted === l.href
                  ? "text-[#101C30]"
                  : "text-[#8B9099] hover:text-[#101C30]"
              }`}
            >
              {highlighted === l.href && (
                <motion.span
                  layoutId="nav-pill"
                  className="absolute inset-0 rounded-full bg-[#101C30]/[0.06]"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                />
              )}
              <span className="relative">{l.label}</span>
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-1.5">
          <Link
            href="/entrar"
            className="hidden rounded-full px-3.5 py-1.5 text-[13px] font-medium text-[#5E636B] transition-colors hover:text-[#101C30] md:inline-flex"
          >
            Entrar
          </Link>
          <Link
            href="/registar"
            style={{ backgroundColor: "#101C30", color: "#F3F1EB" }}
            className="btn-shine hidden rounded-full px-4 py-2 text-[13px] font-semibold transition-opacity hover:opacity-95 active:scale-95 md:inline-flex"
          >
         Assumir o controlo agora
          </Link>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Fechar menu" : "Abrir menu"}
            aria-expanded={open}
            aria-controls="menu-mobile"
            className="relative h-10 w-10 rounded-full bg-[#101C30]/[0.06] md:hidden"
          >
            <motion.span
              className="absolute left-3 h-[1.5px] w-4 rounded-full bg-[#101C30]"
              animate={open ? { top: 19.25, rotate: 45 } : { top: 16, rotate: 0 }}
            />
            <motion.span
              className="absolute left-3 h-[1.5px] w-4 rounded-full bg-[#101C30]"
              animate={open ? { top: 19.25, rotate: -45 } : { top: 22.5, rotate: 0 }}
            />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            id="menu-mobile"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 -z-10 flex flex-col justify-between overflow-y-auto bg-[#F3F1EB] px-6 pb-8 pt-28 md:hidden"
          >
            <nav className="flex flex-col gap-1">
              {LINKS.map((l, i) => (
                <motion.a
                  key={l.href}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.04 * i + 0.04, duration: 0.3, ease: EASE }}
                  className="py-2.5 font-display text-3xl font-semibold tracking-[-0.03em] text-[#101C30]"
                >
                  {l.label}
                </motion.a>
              ))}
            </nav>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.16, duration: 0.3, ease: EASE }}
              className="space-y-3 pt-8"
            >
              <Link
                href="/registar"
                onClick={() => setOpen(false)}
                style={{ backgroundColor: "#101C30", color: "#F3F1EB" }}
                className="btn-shine flex h-[50px] items-center justify-center gap-2 rounded-full text-sm font-semibold"
              >
                Criar conta grátis<ArrowRight size={15} />
              </Link>
              <Link
                href="/entrar"
                onClick={() => setOpen(false)}
                className="flex h-[50px] items-center justify-center rounded-full border border-[#101C30]/15 text-sm font-semibold text-[#101C30]"
              >
                Entrar
              </Link>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
