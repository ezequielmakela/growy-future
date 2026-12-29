import Link from "next/link";
import { BrandMark } from "@/components/Motion";

export function Footer() {
  return (
    <footer className="border-t border-[#F3F1EB]/08 bg-[#0B1424] px-5 py-9 text-[#8B9099] sm:px-6">
      <div className="mx-auto flex max-w-[1040px] flex-col items-center justify-between gap-5 sm:flex-row">
        <BrandMark tone="light" />

        <div className="flex items-center gap-6 text-[13px] font-medium">
          <a href="#sistemas" className="transition-colors hover:text-[#F3F1EB]">
            Sistemas
          </a>
          <a href="#margem" className="transition-colors hover:text-[#F3F1EB]">
            Margem
          </a>
          <a href="#faq" className="transition-colors hover:text-[#F3F1EB]">
            FAQ
          </a>
          <Link href="/entrar" className="transition-colors hover:text-[#F3F1EB]">
            Entrar
          </Link>
        </div>

        <p className="text-[11.5px] text-[#A27B55]">
          Faturamento é ego. Lucro é rei. Caixa é realidade.
        </p>
      </div>
    </footer>
  );
} 
