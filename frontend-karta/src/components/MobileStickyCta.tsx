"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUpRight } from "lucide-react";

export function MobileStickyCta() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const anchor = document.getElementById("karta");
      if (!anchor) {
        setVisible(window.scrollY > 480);
        return;
      }
      const rect = anchor.getBoundingClientRect();
      setVisible(rect.top <= 140);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ duration: 0.25 }}
          className="fixed bottom-4 inset-x-4 z-50 md:hidden"
        >
          <Link
            href="/contacto"
            className="w-full flex items-center justify-between px-5 py-3.5 rounded-full bg-[#b89a62] text-[#101b30] font-semibold text-sm shadow-2xl"
          >
            <span>Falar com especialista</span>
            <span className="w-6 h-6 rounded-full bg-[#101b30] text-[#f3f1eb] flex items-center justify-center">
              <ArrowUpRight size={13} />
            </span>
          </Link>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
