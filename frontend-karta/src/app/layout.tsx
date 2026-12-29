import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { SmoothScroll } from "@/components/SmoothScroll";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://app.growygrowth.com"),
  title: {
    default: "Growy OS | Controlo operacional e financeiro para restaurantes",
    template: "%s | Growy OS",
  },
  description:
    "Karta, Cozinha e Gerência no mesmo sistema. Controlo operacional e financeiro para restaurantes, pizzarias, hamburguerias, açaiterias e geladarias.",
  applicationName: "Growy OS",
  openGraph: {
    type: "website",
    locale: "pt_AO",
    url: "https://app.growygrowth.com",
    siteName: "Growy OS",
    title: "Growy OS | Controlo operacional e financeiro para restaurantes",
    description:
      "Karta, Cozinha e Gerência no mesmo sistema. Faturamento é ego. Lucro é rei. Caixa é realidade.",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#F3F1EB",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-AO" className={inter.variable}>
      <body className="antialiased bg-marfim text-tinta">
        <SmoothScroll>{children}</SmoothScroll>
      </body>
    </html>
  );
}
