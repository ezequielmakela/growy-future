import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";

export function Footer() {
  return (
    <footer className="bg-[#050912] border-t border-white/[0.08] px-5 sm:px-6 py-14 text-[#f3f1eb]">
      <div className="max-w-5xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
        <div>
          <Image
            src="/logo.jpg"
            alt="Growy OS"
            width={108}
            height={30}
            unoptimized
            className="h-7 w-auto object-contain brightness-0 invert mb-3"
          />
          <p className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#858b94]">
            Karta · Volta · Konta
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs text-[#858b94]">
          <Link href="/entrar" className="hover:text-[#f3f1eb] transition-colors">
            Entrar
          </Link>
          <Link href="/registar" className="hover:text-[#f3f1eb] transition-colors">
            Registar
          </Link>
          <Link
            href="/contacto"
            className="text-[#b89a62] hover:text-[#d4b77f] font-medium transition-colors inline-flex items-center gap-1"
          >
            Falar com especialista <ArrowUpRight size={12} />
          </Link>
          <a
            href="https://www.growygrowth.com"
            target="_blank"
            rel="noreferrer"
            className="hover:text-[#f3f1eb] transition-colors"
          >
            growygrowth.com
          </a>
        </div>
      </div>

      <div className="max-w-5xl mx-auto mt-10 pt-6 border-t border-white/[0.06] flex flex-col sm:flex-row justify-between gap-2 font-mono-tech text-[10px] text-[#858b94]/70">
        <p>© {new Date().getFullYear()} Growy OS</p>
        <p className="text-[#b89a62]">Faturamento é ego, Lucro é rei.</p>
      </div>
    </footer>
  );
}
