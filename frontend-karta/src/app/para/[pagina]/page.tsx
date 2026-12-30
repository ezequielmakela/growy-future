import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InfoPage, type Info } from "@/components/landing/InfoPage";

const PAGES = {
  "restaurantes": {
    "title": "Para restaurantes",
    "intro": "Serviço à mesa com o menu, a cozinha e as vendas ligados.",
    "points": [
      [
        "No balcão e na mesa",
        "O cliente consulta o menu e pede a partir da mesa."
      ],
      [
        "Na cozinha",
        "Os pedidos chegam escritos, sem depender da memória de quem anotou."
      ],
      [
        "No fim do dia",
        "Vês o que entrou e o que falta cobrar."
      ]
    ]
  },
  "pizzarias": {
    "title": "Para pizzarias",
    "intro": "Menos confusão nos pedidos quando a sala enche.",
    "points": [
      [
        "No balcão e na mesa",
        "Organizas as pizzas e as bebidas por categorias."
      ],
      [
        "Na cozinha",
        "Os pedidos chegam escritos, sem depender da memória de quem anotou."
      ],
      [
        "No fim do dia",
        "Vês o que entrou e o que falta cobrar."
      ]
    ]
  },
  "hamburguerias": {
    "title": "Para hamburguerias",
    "intro": "Pedidos rápidos, escritos como o cliente quer.",
    "points": [
      [
        "No balcão e na mesa",
        "O cliente junta notas ao pedido e vê sugestões de complemento."
      ],
      [
        "Na cozinha",
        "Os pedidos chegam escritos, sem depender da memória de quem anotou."
      ],
      [
        "No fim do dia",
        "Vês o que entrou e o que falta cobrar."
      ]
    ]
  },
  "cafetarias": {
    "title": "Para cafetarias",
    "intro": "Um menu leve para um serviço rápido.",
    "points": [
      [
        "No balcão e na mesa",
        "Os preços mudam na Gerência, sem reimprimir o menu."
      ],
      [
        "Na cozinha",
        "Os pedidos chegam escritos, sem depender da memória de quem anotou."
      ],
      [
        "No fim do dia",
        "Vês o que entrou e o que falta cobrar."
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
