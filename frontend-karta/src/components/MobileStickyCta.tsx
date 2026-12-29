"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight } from "lucide-react";

export function MobileStickyCta() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const check = () => {
      if (document.body.style.overflow === "hidden") {
        setVisible(false);
        return;
      }
      if (window.scrollY < 460) {
        setVisible(false);
        return;
      }
      const finalCta = document.querySelector(
        'section[aria-label="CTA final"], footer'
      );
      if (finalCta) {
        const rect = finalCta.getBoundingClientRect();
        if (rect.top <= window.innerHeight * 0.85) {
          setVisible(false);
          return;
        }
      }
      setVisible(true);
    };

    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    check();
    return () => {
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 14 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-x-3 z-50 md:hidden"
          style={{ bottom: "max(0.85rem, env(safe-area-inset-bottom))" }}
        >
          <Link
            href="/registar"
            style={{ backgroundColor: "#101C30", color: "#F3F1EB" }}
            className="btn-shine flex h-12 w-full items-center justify-between rounded-full pl-5 pr-1.5 text-[14px] font-semibold shadow-[0_14px_30px_-16px_rgba(16,28,48,0.55)]"
          >
            <span>Pedir diagnóstico</span>
            <span
              style={{ backgroundColor: "#A27B55", color: "#101C30" }}
              className="flex h-9 w-9 items-center justify-center rounded-full"
            >
              <ArrowRight size={15} />
            </span>
          </Link>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
