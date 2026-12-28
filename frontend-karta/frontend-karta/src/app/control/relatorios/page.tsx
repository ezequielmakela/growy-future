"use client";

import { motion } from "framer-motion";
import { CountUp } from "@/components/growy/CountUp";
import { BarChart } from "../_control/BarChart";
import { useData } from "../_control/context";
import { METHODS, STATUS, kz, month, num } from "../_control/format";
import { Card, CardTitle, EASE, Empty, ErrorBar, Loading, PageHead } from "../_control/kit";
import type { Reports, Status } from "../_control/types";

function Lines({ rows }: { rows: { label: string; value: number; text: string }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className="mt-4 space-y-3.5">
      {rows.map((r, i) => (
        <div key={r.label} className="grid grid-cols-[96px_1fr_auto] items-center gap-3 text-[12px]">
          <span className="truncate">{r.label}</span>
          <span className="h-1.5 overflow-hidden rounded-full bg-(--soft)">
            <motion.span initial={{ width: 0 }} animate={{ width: `${(r.value / max) * 100}%` }} transition={{ duration: 0.9, delay: i * 0.05, ease: EASE }} className="block h-full rounded-full bg-(--strong)" />
          </span>
          <span className="min-w-8 text-right tabular-nums text-(--muted)">{r.text}</span>
        </div>
      ))}
    </div>
  );
}

export default function ReportsPage() {
  const { data, error, stamp, reload } = useData<Reports>("reports");

  return (
    <>
      <PageHead title="Relatórios" note="Os últimos 12 meses e o retrato de hoje." />
      <ErrorBar message={error} onRetry={reload} />
      {!data ? (
        !error && <Loading />
      ) : (
        <div key={stamp} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {([["Recebido desde o início", data.total], ["Ticket médio", data.ticket]] as const).map(([label, value]) => (
              <Card key={label} className="p-5">
                <p className="text-[12px] text-(--muted)">{label}</p>
                <p className="mt-2 text-[28px] font-semibold tracking-[-0.03em]">
                  <CountUp value={value} /> <span className="text-[14px] font-medium text-(--muted)">Kz</span>
                </p>
              </Card>
            ))}
          </div>

          <Card className="p-5">
            <CardTitle title="Receita por mês" />
            <BarChart monthly points={data.months.map((m) => ({ date: m.date, value: m.value, previous: null, count: m.count, names: [], future: false }))} />
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="p-5">
              <CardTitle title="Do registo ao acesso" />
              <Lines rows={([["Registaram", data.funnel.registered], ["Já pagaram", data.funnel.paid], ["Com acesso", data.funnel.access]] as const).map(([label, value]) => ({ label, value, text: num(value) }))} />
            </Card>
            <Card className="p-5">
              <CardTitle title="Estado dos contratos" />
              <Lines rows={(Object.keys(STATUS) as Status[]).map((s) => ({ label: STATUS[s], value: data.statuses[s], text: num(data.statuses[s]) }))} />
            </Card>
            <Card className="p-5">
              <CardTitle title="Como pagam" />
              {data.methods.length ? (
                <Lines rows={data.methods.map((m) => ({ label: METHODS[m.method] ?? m.method, value: m.value, text: kz(m.value) }))} />
              ) : (
                <Empty title="Ainda sem pagamentos" />
              )}
            </Card>
            <Card className="overflow-hidden p-5">
              <CardTitle title="Novos e renovações" />
              <table className="mt-3 w-full text-[12px]">
                <thead className="text-(--muted)">
                  <tr>
                    <th className="py-1.5 text-left font-medium">Mês</th>
                    <th className="text-right font-medium">Novos</th>
                    <th className="text-right font-medium">Renovações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-(--line) tabular-nums">
                  {data.months.slice(-6).reverse().map((m) => (
                    <tr key={m.date}>
                      <td className="py-2 capitalize">{month(m.date)}</td>
                      <td className="text-right">{num(m.new)}</td>
                      <td className="text-right">{num(m.renewals)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          </div>
        </div>
      )}
    </>
  );
}
