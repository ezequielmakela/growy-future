"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";

export function MobileStickyCta() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const anchor = document.getElementById("sistemas");
      if (!anchor) {
        setVisible(window.scrollY > 480);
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
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ duration: 0.25 }}
          className="fixed bottom-4 inset-x-4 z-50 md:hidden"
        >
          <Link
            href="/registar"
            className="flex w-full items-center justify-between rounded-full bg-bronze px-5 py-3.5 text-sm font-semibold text-tinta shadow-[0_20px_40px_-20px_rgba(0,0,0,0.8)]"
          >
            <span>Criar conta</span>
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-tinta text-bronze">
              <ArrowUpRight size={13} />
            </span>
          </Link>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
