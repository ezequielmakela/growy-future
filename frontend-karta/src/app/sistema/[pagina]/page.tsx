import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InfoPage, type Info } from "@/components/landing/InfoPage";

const PAGES = {
  "menu-qr": {
    "title": "Menu QR",
    "intro": "O cliente lê o código da mesa, escolhe e envia o pedido do próprio telemóvel.",
    "points": [
      [
        "Sem instalar nada",
        "O menu abre no navegador, directo da câmara."
      ],
      [
        "Sugestões no carrinho",
        "O menu pode sugerir um complemento antes de o pedido seguir."
      ],
      [
        "O teu menu",
        "Categorias, preços e fotografias são geridos por ti na Gerência."
      ]
    ]
  },
  "cozinha": {
    "title": "Cozinha",
    "intro": "Os pedidos aparecem num ecrã, pela ordem em que chegam.",
    "points": [
      [
        "Estados claros",
        "Recebido, em preparo e entregue."
      ],
      [
        "Por mesa",
        "Cada pedido diz de que mesa vem."
      ],
      [
        "Acesso próprio",
        "A equipa da cozinha só vê o que precisa para preparar."
      ]
    ]
  },
  "gerencia": {
    "title": "Gerência",
    "intro": "O que entrou, quantos pedidos houve e o que falta cobrar.",
    "points": [
      [
        "Uma frase",
        "O resumo do dia compara com ontem à mesma hora."
      ],
      [
        "Detalhes quando quiseres",
        "Média por pedido, o prato mais vendido e o melhor dia."
      ],
      [
        "Permissões",
        "O dono e o gerente têm cada um o seu acesso."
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
  return <InfoPage {...page} />;
}
