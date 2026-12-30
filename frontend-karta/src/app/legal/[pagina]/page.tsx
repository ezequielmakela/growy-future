import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InfoPage, type Info } from "@/components/landing/InfoPage";

const PAGES = {
  "termos": {
    "title": "Termos de uso",
    "intro": "As regras de utilização do Growy OS. Versão provisória, sujeita a revisão.",
    "points": [
      [
        "O serviço",
        "O Growy OS é disponibilizado no âmbito do acompanhamento contratado com a Growy."
      ],
      [
        "Acessos",
        "Cada pessoa usa o seu próprio acesso e guarda a sua palavra-passe."
      ],
      [
        "Faturação",
        "O Growy OS não substitui o software de faturação certificado pela AGT."
      ],
      [
        "Contrato",
        "Preços, prazos e condições são os do contrato assinado com cada restaurante."
      ]
    ]
  },
  "privacidade": {
    "title": "Privacidade",
    "intro": "Que dados guardamos e para quê. Versão provisória, sujeita a revisão.",
    "points": [
      [
        "Conta",
        "Nome de utilizador, contacto e dados do restaurante, para dar acesso ao sistema."
      ],
      [
        "Pedidos",
        "Itens, mesa, valor e estado, para a cozinha e a gestão."
      ],
      [
        "Clientes",
        "O número de WhatsApp só é guardado se o cliente o der e aceitar."
      ],
      [
        "Os teus direitos",
        "Podes pedir à Growy para consultar, corrigir ou apagar os teus dados."
      ]
    ]
  }
} as unknown as Record<string, Info>;

type Props = { params: Promise<{ pagina: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(PAGES).map((pagina) => ({ pagina }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = PAGES[(await params).pagina];
  return page ? { title: `${page.title} | Growy`, description: page.intro } : {};
}

export default async function Page({ params }: Props) {
  const page = PAGES[(await params).pagina];
  if (!page) notFound();
  return <InfoPage {...page} legal />;
}
