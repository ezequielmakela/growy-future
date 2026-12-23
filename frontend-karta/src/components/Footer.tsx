import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Words } from "@/components/Motion";

const LINK = "text-[15px] font-medium transition-opacity hover:opacity-60";

export function Footer() {
  return (
    <footer className="overflow-hidden bg-[#f3f1eb] px-5 pt-16 text-[#101b30] sm:px-6 sm:pt-24">
      <div className="mx-auto max-w-5xl">
        <div className="grid gap-12 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <Image
              src="/logo.jpg"
              alt="Growy OS"
              width={108}
              height={30}
              unoptimized
              className="h-6 w-auto object-contain brightness-0"
            />
            <p className="mt-6 font-display text-3xl font-semibold leading-[1.1] tracking-[-0.03em] sm:text-4xl">
              <Words text="Vê o teu lucro" />
              <br />
              <Words text="ainda hoje." delay={0.3} className="font-normal italic text-[#b89a62]" />
            </p>
            <Link
              href="/registar"
              className="group mt-7 inline-flex h-12 items-center gap-2 rounded-full bg-[#101b30] px-6 text-sm font-semibold !text-[#f3f1eb] transition active:scale-95"
            >
              Criar conta
              <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
            </Link>
          </div>

          <nav aria-label="Rodapé" className="flex flex-col items-start gap-4 md:items-end">
            <Link href="/entrar" className={LINK}>
              Entrar
            </Link>
            <Link href="/registar" className={LINK}>
              Registar
            </Link>
            <a
              href="https://www.growygrowth.com"
              target="_blank"
              rel="noreferrer"
              className={`${LINK} inline-flex items-center gap-1`}
            >
              growygrowth.com <ArrowUpRight size={14} />
            </a>
          </nav>
        </div>

        <div className="mt-16 flex flex-col gap-2 border-t border-[#101b30]/10 py-6 text-xs text-[#101b30]/50 sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} Growy All rights reserved</p>
          <p>Faturamento é ego, Lucro é rei.</p>
        </div>

      </div>
    </footer>
  );
}
