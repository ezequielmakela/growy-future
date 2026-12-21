"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUpRight } from "lucide-react";

export function StickySpecialistCta() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const anchor = document.getElementById("karta");
      if (!anchor) {
        setVisible(window.scrollY > 500);
        return;
      }
      const rect = anchor.getBoundingClientRect();
      setVisible(rect.top <= 120);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 24, scale: 0.96 }}
          transition={{ duration: 0.25 }}
          className="fixed bottom-5 right-4 sm:right-6 z-50"
        >
          <Link
            href="/contacto"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#101b30] text-[#f3f1eb] dark:bg-[#f3f1eb] dark:text-[#101b30] shadow-xl border border-border/20 text-xs sm:text-sm font-semibold hover:opacity-95 transition-opacity"
          >
            Falar com especialista
            <span className="w-5 h-5 rounded-full bg-accent text-[#101b30] flex items-center justify-center">
              <ArrowUpRight size={12} />
            </span>
          </Link>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
