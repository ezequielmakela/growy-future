import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./_control/theme.css";

export const metadata: Metadata = {
  title: "Growy Control | Gestão interna",
  description:
    "Painel interno da Growy para acompanhar clientes, contratos, pagamentos e actividade operacional.",
  robots: {
    index: false,
    follow: false,
  },
};

/**
 * Layout exclusivo de /control.
 * Não altera o html/body nem os estilos globais do site Growy.
 */
export default function ControlLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return <div className="gc-control-route">{children}</div>;
}
