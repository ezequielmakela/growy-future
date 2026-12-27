import type { Metadata } from "next";
import { Shell } from "./_control/Shell";

export const metadata: Metadata = { title: "Growy Control", robots: { index: false, follow: false } };

export default function ControlLayout({ children }: { children: React.ReactNode }) {
  return <Shell>{children}</Shell>;
}
