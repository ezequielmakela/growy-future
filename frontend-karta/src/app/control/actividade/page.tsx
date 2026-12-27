"use client";

import { useState } from "react";
import Link from "next/link";
import { useData } from "../_control/context";
import { ACTIONS, eventNote, clock, kz, longDay } from "../_control/format";
import { Card, Empty, ErrorBar, Loading, PageHead, Pager } from "../_control/kit";
import type { AuditEvent, Page } from "../_control/types";

export default function ActivityPage() {
  const [page, setPage] = useState(1);
  const { data, error, reload } = useData<Page<AuditEvent>>(`audit?page=${page}`);
  const days = new Map<string, AuditEvent[]>();
  data?.items.forEach((e) => {
    const day = longDay(e.when);
    days.set(day, [...(days.get(day) ?? []), e]);
  });

  return (
    <>
      <PageHead title="Actividade" note="Quem fez o quê, e quando." />
      <ErrorBar message={error} onRetry={reload} />
      {!data ? (
        !error && <Loading />
      ) : data.items.length === 0 ? (
        <Card><Empty title="Ainda não há registos" /></Card>
      ) : (
        <div className="space-y-5">
          {[...days].map(([day, events]) => (
            <div key={day}>
              <h3 className="mb-2 text-[12px] text-(--muted) first-letter:uppercase">{day}</h3>
              <Card className="divide-y divide-(--line)">
                {events.map((e) => (
                  <div key={e.id} className="flex items-start justify-between gap-3 px-5 py-3.5 text-[13px]">
                    <div className="min-w-0">
                      <p>
                        <span className="font-semibold">{ACTIONS[e.action] ?? e.action}</span>
                        {e.restaurant_slug && (
                          <Link href={`/control/clientes/${e.restaurant_slug}`} className="ml-2 text-(--muted) underline-offset-4 hover:text-(--ink) hover:underline">{e.restaurant_name}</Link>
                        )}
                      </p>
                      {e.notes && <p className="break-words text-[12px] text-(--muted)">{eventNote(e.action, e.notes)}</p>}
                      <p className="text-[12px] text-(--muted)">{clock(e.when)}{e.who && ` · ${e.who}`}</p>
                    </div>
                    {e.amount !== null && <span className="shrink-0 font-semibold tabular-nums">{kz(e.amount)}</span>}
                  </div>
                ))}
              </Card>
            </div>
          ))}
          <Pager page={data.page} pages={data.pages} onPage={setPage} />
        </div>
      )}
    </>
  );
}
