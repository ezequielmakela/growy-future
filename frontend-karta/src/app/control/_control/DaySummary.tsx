"use client";

import { useState } from "react";
import { MessageCircle } from "lucide-react";
import { useData } from "./context";
import { Card, CardTitle, Segmented, primary } from "./kit";

/* o sistema escreve, a pessoa envia: abre o WhatsApp do dono com o resumo já feito */
export function DaySummary({ slug }: { slug: string }) {
  const [day, setDay] = useState<"today" | "yesterday">("today");
  const { data, error, loading } = useData<{ phone: string; text: string }>(`restaurants/${encodeURIComponent(slug)}/summary?day=${day}`);

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <CardTitle title="Resumo para o dono" />
        <Segmented value={day} options={[["today", "Hoje"], ["yesterday", "Ontem"]]} onChange={setDay} />
      </div>
      {error ? (
        <p role="alert" className="mt-3 text-[13px]">{error}</p>
      ) : !data || loading ? (
        <p className="mt-3 text-[13px] text-(--muted)">A preparar...</p>
      ) : (
        <>
          <p className="mt-3 whitespace-pre-line break-words rounded-xl bg-(--soft) p-3 text-[13px] leading-relaxed">{data.text.replaceAll("*", "")}</p>
          {data.phone ? (
            <a href={`https://wa.me/${data.phone}?text=${encodeURIComponent(data.text)}`} target="_blank" rel="noopener noreferrer" className={`${primary} mt-3 w-full`}>
              <MessageCircle size={15} /> Enviar no WhatsApp
            </a>
          ) : (
            <p className="mt-3 text-[13px] text-(--muted)">Este restaurante não tem WhatsApp registado.</p>
          )}
        </>
      )}
    </Card>
  );
}
