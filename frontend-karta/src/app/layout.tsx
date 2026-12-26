import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { SmoothScroll } from "@/components/SmoothScroll";
import "./globals.css";


const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const display = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Growy OS | Controlo operacional e financeiro para restaurantes",
  description:
    "Karta, Volta e Konta no mesmo ecossistema, do pedido na mesa ao lucro real. Faturamento é ego. Lucro é rei.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="pt-AO"
      className={`dark ${inter.variable} ${display.variable}`}
    >
      <body className="antialiased bg-[#050912] text-[#f3f1eb]">
        <SmoothScroll>{children}</SmoothScroll>
      </body>
    </html>
  );
}
