import { ArrowRight } from "lucide-react";

/* botão principal: azul, texto marfim, um brilho a cada 3 segundos */
export function Button({ href, children, className = "" }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <a href={href} className={`lp-primary lp-shine h-12 px-7 text-[16px] lg:h-14 lg:text-[17px] ${className}`}>
      {children}
      <ArrowRight size={17} strokeWidth={1.8} />
    </a>
  );
}
