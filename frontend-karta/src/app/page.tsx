import type { Metadata } from "next";
import { Header } from "@/components/landing/Header";
import { Hero } from "@/components/landing/Hero";
import { Systems } from "@/components/landing/Systems";
import { Promises } from "@/components/landing/Promises";
import { Calculator } from "@/components/landing/Calculator";
import { Closing, Faq, Footer, Statement } from "@/components/landing/Sections";
import "@/components/landing/landing.css";

export const metadata: Metadata = {
  title: "Growy | Controlo e rentabilidade para restaurantes",
  description: "Pedidos, cozinha e vendas num só lugar, com uma equipa que te ajuda a controlar custos e a perceber a margem.",
};

export default function Home() {
  return (
    <div className="lp">
      <Header />
      <main>
        <Hero />
        <Promises />
        <Systems />
        <Statement />
        <Calculator />
        <Faq />
        <Closing />
      </main>
      <Footer />
    </div>
  );
}
