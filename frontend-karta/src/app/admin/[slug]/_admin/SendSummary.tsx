"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import { Segmented } from "@/app/control/_control/kit";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { NewtonsCradle } from "@/components/ui/newtons-cradle";
import { api } from "@/lib/admin";

type Day = "today" | "yesterday";

/* o gerente vê o texto antes de abrir o WhatsApp; sem custo nem margem */
export function SendSummary({ slug }: { slug: string }) {
  const [open, setOpen] = useState(false);
  const [day, setDay] = useState<Day>("today");
  const [data, setData] = useState<{ phone: string; text: string } | null>(null);
  const [error, setError] = useState("");

  const load = (d: Day) => {
    setDay(d);
    setData(null);
    setError("");
    api<{ phone: string; text: string }>(`${slug}/summary?day=${d}`).then(setData).catch((e: Error) => setError(e.message));
  };

  return (
    <div className="flex justify-end">
      <button type="button" onClick={() => { setOpen(true); load("today"); }} className="inline-flex items-center gap-2 rounded-full border border-(--line) bg-(--card) px-4 py-2 text-[13px] font-medium">
        <Send size={14} /> Enviar resumo ao dono
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent data-gc={typeof document !== "undefined" ? document.querySelector("[data-gc]")?.getAttribute("data-gc") ?? "light" : "light"} data-lenis-prevent className="gc-control max-w-sm rounded-3xl border-(--line) bg-(--card) text-(--ink)">
          <DialogHeader><DialogTitle>Resumo para o dono</DialogTitle></DialogHeader>
          <Segmented value={day} options={[["today", "Hoje"], ["yesterday", "Ontem"]]} onChange={(v) => load(v as Day)} />
          {error ? <p className="text-[13px]">{error}</p> : !data ? (
            <div className="flex h-32 items-center justify-center"><NewtonsCradle color="var(--ink)" /></div>
          ) : (
            <>
              <p className="whitespace-pre-line rounded-2xl bg-(--soft) p-4 text-[13.5px] leading-relaxed">{data.text.replaceAll("*", "")}</p>
              <a href={`https://wa.me/${data.phone}?text=${encodeURIComponent(data.text)}`} target="_blank" rel="noreferrer" onClick={() => setOpen(false)} className="flex h-11 items-center justify-center rounded-full bg-(--strong) text-[14px] font-semibold text-(--on-strong)!">
                Abrir no WhatsApp
              </a>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
