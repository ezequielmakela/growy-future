import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";

const LINK = "text-[13px] font-medium text-cinza transition-colors hover:text-marfim";

export function Footer() {
  return (
    <footer className="border-t border-marfim/[0.06] bg-tinta-2 px-5 py-12 text-marfim sm:px-6">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div>
            <Image
              src="/logo.jpg"
              alt="Growy OS"
              width={108}
              height={30}
              unoptimized
              className="h-5 w-auto object-contain brightness-0 invert"
            />
            <p className="mt-4 max-w-xs text-xs leading-relaxed text-cinza">
              Growth Partner o sector gastronômico em Angola.
            </p>
          </div>

          <nav aria-label="Rodapé" className="flex flex-col items-start gap-3 md:items-end">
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
              growygrowth.com <ArrowUpRight size={12} />
            </a>
          </nav>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-marfim/[0.06] pt-5 text-[11px] text-cinza sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Growy OS</p>
          <p className="text-bronze">
            Faturamento é ego, Lucro é rei, Caixa é realidade.
          </p>
        </div>
      </div>
    </footer>
  );
}
