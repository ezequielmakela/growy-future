import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { MetricTicker } from "@/components/MetricTicker";
import { SoftwareShowcase } from "@/components/SoftwareShowcase";
import { MarginEngine } from "@/components/MarginEngine";
import { SoftwareFaq } from "@/components/SoftwareFaq";
import { CtaFinal } from "@/components/CtaFinal";
import { Footer } from "@/components/Footer";
import { MobileStickyCta } from "@/components/MobileStickyCta";

export default function GrowyOSLanding() {
  return (
    <main className="min-h-screen bg-marfim text-tinta">
      <Navbar />
      <Hero />
      <MetricTicker />
      <SoftwareShowcase />
      <MarginEngine />
      <SoftwareFaq />
      <CtaFinal />
      <Footer />
      <MobileStickyCta />
    </main>
  );
}
