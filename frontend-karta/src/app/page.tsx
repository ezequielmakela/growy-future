import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { ErroSection } from "@/components/ErroSection";
import { SoftwareShowcase } from "@/components/SoftwareShowcase";
import { Method360 } from "@/components/Method360";
import { MarginEngine } from "@/components/MarginEngine";
import { SoftwareFaq } from "@/components/SoftwareFaq";
import { CtaFinal } from "@/components/CtaFinal";
import { Footer } from "@/components/Footer";
import { MobileStickyCta } from "@/components/MobileStickyCta";

export default function GrowyOSLanding() {
  return (
    <main className="min-h-screen bg-tinta text-marfim">
      <Navbar />
      <Hero />
      <ErroSection />
      <SoftwareShowcase />
      <MarginEngine />
      <SoftwareFaq />
      <CtaFinal />
      <Footer />
      <MobileStickyCta />
    </main>
  );
}
