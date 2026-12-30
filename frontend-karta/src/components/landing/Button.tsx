import { ArrowRight } from "lucide-react";

export function Button({ href, children, className = "" }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <a href={href} className={`lp-primary h-12 px-6 text-[16px] ${className}`}>
      {children}
      <ArrowRight size={17} strokeWidth={1.8} />
    </a>
  );
}
