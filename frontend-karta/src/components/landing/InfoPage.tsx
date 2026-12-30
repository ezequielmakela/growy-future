import Link from "next/link";
import { Button } from "./Button";
import { CTA } from "./cta";
import { Header } from "./Header";
import { Footer } from "./Sections";
import "./landing.css";

export interface Info {
  title: string;
  intro: string;
  points: [string, string][];
}

/* as páginas do rodapé: um título, uma frase, o essencial */
export function InfoPage({ title, intro, points, legal = false }: Info & { legal?: boolean }) {
  return (
    <div className="lp">
      <Header />
      <main className="lp-white">
        <article className="mx-auto max-w-[768px] px-6 pb-24 pt-32 sm:pt-40">
          <h1 className="text-[34px] font-semibold leading-[1.12] tracking-[-0.04em] sm:text-[44px]">{title}</h1>
          <p className="mt-5 text-[16px] leading-relaxed text-[#4a5568] sm:text-[17px]">{intro}</p>
          <div className="mt-10">
            {points.map(([head, text]) => (
              <section key={head} className="border-t border-[#e7eaf0] py-6">
                <h2 className="text-[17px] font-semibold tracking-[-0.02em]">{head}</h2>
                <p className="mt-2 text-[15px] leading-relaxed text-[#4a5568]">{text}</p>
              </section>
            ))}
          </div>
          {!legal && <Button href={CTA.href} className="mt-6">{CTA.label}</Button>}
          <p className="mt-10 text-[14px]"><Link href="/" className="font-medium underline underline-offset-4">Voltar ao início</Link></p>
        </article>
      </main>
      <Footer />
    </div>
  );
}
