import type { Metadata } from "next";
import { Header } from "@/components/landing/Header";
import { Hero } from "@/components/landing/Hero";
import { Systems } from "@/components/landing/Systems";
import { Promises } from "@/components/landing/Promises";
import { Calculator } from "@/components/landing/Calculator";
import { Cloche } from "@/components/landing/Cloche";
import { Diagnosis } from "@/components/landing/Diagnosis";
import { Closing, Faq, Footer } from "@/components/landing/Sections";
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
        <Cloche />
        <Systems />
        <Calculator />
        <Diagnosis />
        <Faq />
        <Closing />
      </main>
      <Footer />
    </div>
  );
}
