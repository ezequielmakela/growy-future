import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { SoftwareShowcase } from "@/components/SoftwareShowcase";
import { MarginEngine } from "@/components/MarginEngine";
import { SoftwareFaq } from "@/components/SoftwareFaq";
import { MobileStickyCta } from "@/components/MobileStickyCta";
import { Footer } from "@/components/Footer";

export default function GrowyOSLanding() {
  return (
    <main className="min-h-screen bg-[#050912] text-[#f3f1eb]">
      <Navbar />
      <Hero />
      <SoftwareShowcase />
      <MarginEngine />
      <SoftwareFaq />
      <MobileStickyCta />
      <Footer />
    </main>
  );
}
