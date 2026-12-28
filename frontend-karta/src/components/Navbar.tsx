"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight } from "lucide-react";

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
    const onScroll = () => setScrolled(window.scrollY > 40);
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
          else setActive((current) => (current === id ? "" : current));
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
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
        className={`flex w-full items-center justify-between rounded-full py-2 pr-2 pl-4 transition-[max-width,background-color,box-shadow,border-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:pl-5 ${
          open
            ? "max-w-6xl border border-transparent bg-transparent"
            : scrolled
            ? "max-w-3xl border border-marfim/10 bg-tinta/90 shadow-[0_18px_40px_-24px_rgba(0,0,0,0.9)] backdrop-blur-xl"
            : "max-w-6xl border border-transparent bg-transparent"
        }`}
      >
        <Link href="/" onClick={() => setOpen(false)} className="flex shrink-0 items-center">
          <Image
            src="/logo.jpg"
            alt="Growy OS"
            width={106}
            height={28}
            unoptimized
            className="h-5 w-auto object-contain brightness-0 invert sm:h-6"
          />
        </Link>

        <nav className="hidden items-center md:flex" onMouseLeave={() => setHover(null)}>
          {LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              onMouseEnter={() => setHover(l.href)}
              className={`relative rounded-full px-4 py-2 text-[13px] font-medium transition-colors ${
                highlighted === l.href ? "text-marfim" : "text-cinza hover:text-marfim"
              }`}
            >
              {highlighted === l.href && (
                <motion.span
                  layoutId="nav-pill"
                  className="absolute inset-0 rounded-full bg-marfim/[0.07]"
                  transition={{ type: "spring", stiffness: 400, damping: 32 }}
                />
              )}
              <span className="relative">{l.label}</span>
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-1">
          <Link
            href="/entrar"
            className="hidden rounded-full px-4 py-2 text-[13px] font-medium text-marfim/70 transition-colors hover:text-marfim md:inline-flex"
          >
            Entrar
          </Link>
          <Link
            href="/registar"
            className="hidden rounded-full bg-bronze px-4 py-2 text-[13px] font-semibold text-tinta transition-colors hover:bg-[#b38a62] active:scale-95 md:inline-flex"
          >
            Criar conta
          </Link>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Fechar menu" : "Abrir menu"}
            aria-expanded={open}
            aria-controls="menu-mobile"
            className="relative h-10 w-10 rounded-full bg-marfim/[0.06] md:hidden"
          >
            <motion.span
              className="absolute left-3 h-[1.5px] w-4 rounded-full bg-marfim"
              animate={open ? { top: 19.25, rotate: 45 } : { top: 16, rotate: 0 }}
            />
            <motion.span
              className="absolute left-3 h-[1.5px] w-4 rounded-full bg-marfim"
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
            transition={{ duration: 0.25 }}
            className="fixed inset-0 -z-10 flex flex-col justify-between overflow-y-auto bg-tinta px-6 pt-28 pb-8 md:hidden"
          >
            <nav className="flex flex-col gap-1">
              {LINKS.map((l, i) => (
                <motion.a
                  key={l.href}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.05 * i + 0.05, duration: 0.4, ease: EASE }}
                  className="py-2.5 font-display text-3xl font-semibold tracking-[-0.03em] text-marfim"
                >
                  {l.label}
                </motion.a>
              ))}
            </nav>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.22, duration: 0.4, ease: EASE }}
              className="space-y-3 pt-8"
            >
              <Link
                href="/registar"
                onClick={() => setOpen(false)}
                className="flex h-[52px] items-center justify-center gap-2 rounded-full bg-bronze text-sm font-semibold text-tinta"
              >
                Criar conta <ArrowRight size={15} />
              </Link>
              <Link
                href="/entrar"
                onClick={() => setOpen(false)}
                className="flex h-[52px] items-center justify-center rounded-full border border-marfim/15 text-sm font-semibold text-marfim"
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
