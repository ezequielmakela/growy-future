"use client";

import { useState } from "react";

import {
  ArrowUpRight,
  TrendingDown,
  TrendingUp,
} from "lucide-react";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { cn } from "@/lib/utils";
import { STATUS, compact, date, kz, num } from "./format";

import {
  Badge,
  Card,
  CardTitle,
  Empty,
  Pills,
  primary,
} from "./ui";

import type {
  AuditEvent,
  Client,
  Overview as Data,
  PaymentEntry,
  Tab,
} from "./types";

type Period = "today" | "month" | "30d" | "year" | "all";

const PERIODS: [Period, string][] = [
  ["today", "Hoje"],
  ["month", "Este mês"],
  ["30d", "30 dias"],
  ["year", "Este ano"],
  ["all", "Tudo"],
];

const time = (p: PaymentEntry) =>
  p.received_at
    ? new Date(p.received_at).getTime()
    : NaN;

/* -------------------------------------------------------
   INTERVALO ESCOLHIDO E ANTERIOR
------------------------------------------------------- */

function range(period: Period, payments: PaymentEntry[]) {
  const now = new Date();

  const day = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  );

  if (period === "today") {
    return {
      from: day,
      prev: new Date(day.getTime() - 864e5),
    };
  }

  if (period === "month") {
    return {
      from: new Date(now.getFullYear(), now.getMonth(), 1),
      prev: new Date(now.getFullYear(), now.getMonth() - 1, 1),
    };
  }

  if (period === "30d") {
    return {
      from: new Date(day.getTime() - 29 * 864e5),
      prev: new Date(day.getTime() - 59 * 864e5),
    };
  }

  if (period === "year") {
    return {
      from: new Date(now.getFullYear(), 0, 1),
      prev: new Date(now.getFullYear() - 1, 0, 1),
    };
  }

  const first = Math.min(
    day.getTime(),
    ...payments.map(time).filter(Number.isFinite),
  );

  return {
    from: new Date(first),
    prev: null,
  };
}

/* -------------------------------------------------------
   SÉRIE TEMPORAL
------------------------------------------------------- */

function series(from: Date, payments: PaymentEntry[]) {
  const today = new Date();

  const monthly =
    today.getTime() - from.getTime() > 92 * 864e5;

  const key = (d: Date) =>
    `${d.getFullYear()}-${d.getMonth()}-${monthly ? 0 : d.getDate()}`;

  const points = new Map<
    string,
    {
      label: string;
      total: number;
      count: number;
    }
  >();

  for (
    let d = new Date(
      from.getFullYear(),
      from.getMonth(),
      monthly ? 1 : from.getDate(),
    );
    d <= today;
    monthly
      ? d.setMonth(d.getMonth() + 1)
      : d.setDate(d.getDate() + 1)
  ) {
    const label = new Intl.DateTimeFormat(
      "pt-AO",
      monthly
        ? { month: "short" }
        : { day: "2-digit", month: "short" },
    ).format(d);

    points.set(key(d), {
      label,
      total: 0,
      count: 0,
    });
  }

  payments.forEach((p) => {
    const t = time(p);

    if (!(t >= from.getTime())) return;

    const point = points.get(key(new Date(t)));

    if (point) {
      point.total += Number(p.amount);
      point.count += 1;
    }
  });

  return [...points.values()];
}

/* -------------------------------------------------------
   TOOLTIP
------------------------------------------------------- */

function Tip({
  active,
  payload,
  label,
  money,
}: {
  active?: boolean;
  payload?: { value?: number }[];
  label?: string;
  money: boolean;
}) {
  if (!active || !payload?.length) return null;

  return (
    <div className="rounded-xl border border-(--line) bg-(--card) px-3 py-2 text-(--ink) shadow-[0_12px_30px_-12px_rgba(0,0,0,0.35)]">
      <p className="text-[11px] text-(--muted)">
        {label}
      </p>

      <p className="mt-1 text-[13px] font-semibold tabular-nums">
        {money
          ? kz(payload[0].value)
          : `${num(payload[0].value)} pagamentos`}
      </p>
    </div>
  );
}

const axis = {
  tick: {
    fill: "var(--muted)",
    fontSize: 11,
  },
  axisLine: false,
  tickLine: false,
} as const;

/* -------------------------------------------------------
   OVERVIEW
------------------------------------------------------- */

export function Overview({
  data,
  clients,
  payments,
  audit,
  onTab,
  onPay,
}: {
  data: Data | null;
  clients: Client[];
  payments: PaymentEntry[];
  audit: AuditEvent[];
  onTab: (t: Tab) => void;
  onPay: (c?: Client) => void;
}) {
  const [period, setPeriod] = useState<Period>("month");
  const [bars, setBars] = useState<"total" | "count">("total");

  const { from, prev } = range(period, payments);

  const current = payments.filter(
    (p) => time(p) >= from.getTime(),
  );

  const before = prev
    ? payments.filter(
        (p) =>
          time(p) >= prev.getTime() &&
          time(p) < from.getTime(),
      )
    : [];

  const sum = (list: PaymentEntry[]) =>
    list.reduce(
      (s, p) => s + Number(p.amount),
      0,
    );

  const calculatedTotal = sum(current);
  const previous = sum(before);

  /*
   * O endpoint do control.py entrega valores agregados
   * para o mês e para todo o histórico.
   *
   * A lista de pagamentos tem um limite de 500 registos.
   * Não usar essa lista como fonte do total histórico.
   */
  const total =
    period === "month"
      ? Number(data?.arrecadado_mes ?? calculatedTotal)
      : period === "all"
        ? Number(data?.arrecadado_total ?? calculatedTotal)
        : calculatedTotal;

  const limitedLedger = payments.length >= 500;

  /*
   * Se o backend atingiu o limite da lista,
   * não calcular uma comparação potencialmente incompleta.
   */
  const change =
    previous > 0 && !limitedLedger
      ? ((calculatedTotal - previous) / previous) * 100
      : null;

  const average =
    current.length > 0
      ? sum(current) / current.length
      : 0;

  const points = series(
    period === "today"
      ? new Date(from.getTime() - 6 * 864e5)
      : from,
    payments,
  );

  const year = series(
    new Date(
      new Date().getFullYear(),
      new Date().getMonth() - 6,
      1,
    ),
    payments,
  );

  const names = new Map(
    clients.map((c) => [c.slug, c.name]),
  );

  const todo = [
    "pending",
    "grace",
    "expired",
    "expiring",
  ]
    .flatMap((s) =>
      clients.filter((c) => c.contract_status === s),
    )
    .slice(0, 4);

  const stats: [string, string, string][] = [
    [
      "Pagamentos",
      num(current.length),
      "na lista carregada",
    ],
    [
      "Valor médio",
      kz(average),
      "por pagamento listado",
    ],
    [
      "Clientes activos",
      num(data?.ativos),
      `de ${num(clients.length)} registados`,
    ],
    [
      "Por activar",
      num(data?.pendentes),
      "à espera de pagamento",
    ],
  ];

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
      {/* COLUNA PRINCIPAL */}

      <div className="min-w-0 space-y-5">
        {/* FILTRO DE PERÍODO */}

        <div className="flex justify-end">
          <Pills
            value={period}
            options={PERIODS}
            onChange={setPeriod}
          />
        </div>

        {/* RECEBIMENTOS */}

        <div id="gc-overview-performance">
          <Card className="overflow-hidden">
            <div className="p-5 pb-2 sm:p-6 sm:pb-2">
              <p className="text-[12px] text-(--muted)">
                Recebido
              </p>

              <div className="mt-2 flex flex-wrap items-baseline gap-x-3">
                <p className="text-[39px] font-semibold leading-tight tracking-[-0.045em] tabular-nums sm:text-[46px]">
                  {data ? num(total) : "—"}

                  <span className="ml-1.5 text-[19px] font-medium text-(--muted)">
                    Kz
                  </span>
                </p>

                {change !== null && (
                  <span className="inline-flex items-center gap-1 text-[12px] font-medium">
                    {change >= 0 ? (
                      <TrendingUp size={14} />
                    ) : (
                      <TrendingDown size={14} />
                    )}

                    {Math.abs(change).toFixed(0)}%

                    <span className="font-normal text-(--muted)">
                      face ao período anterior
                    </span>
                  </span>
                )}
              </div>

              {limitedLedger && (
                <p className="mt-2 text-[10px] leading-5 text-(--muted)">
                  Os gráficos e médias usam os últimos 500 pagamentos disponíveis.
                  Os totais mensal e histórico vêm do servidor.
                </p>
              )}
            </div>

            <div className="h-60 px-2 pb-3">
              <ResponsiveContainer
                width="100%"
                height="100%"
              >
                <AreaChart
                  data={points}
                  margin={{
                    top: 16,
                    right: 12,
                    left: 0,
                    bottom: 0,
                  }}
                >
                  <defs>
                    <pattern
                      id="gc-lines"
                      width="5"
                      height="8"
                      patternUnits="userSpaceOnUse"
                    >
                      <rect
                        width="1"
                        height="8"
                        fill="var(--ink)"
                        opacity="0.2"
                      />
                    </pattern>
                  </defs>

                  <CartesianGrid
                    vertical={false}
                    stroke="var(--line)"
                  />

                  <XAxis
                    dataKey="label"
                    {...axis}
                    minTickGap={28}
                    tickMargin={10}
                  />

                  <YAxis
                    {...axis}
                    width={46}
                    tickFormatter={compact}
                  />

                  <Tooltip
                    content={<Tip money />}
                    cursor={{
                      stroke: "var(--ink)",
                      strokeWidth: 1,
                    }}
                  />

                  <Area
                    type="monotone"
                    dataKey="total"
                    stroke="var(--ink)"
                    strokeWidth={1.5}
                    fill="url(#gc-lines)"
                    fillOpacity={1}
                    activeDot={{
                      r: 4,
                      fill: "var(--card)",
                      stroke: "var(--ink)",
                      strokeWidth: 1.5,
                    }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>

        {/* INDICADORES */}

        <div id="gc-overview-stats">
          <Card className="grid grid-cols-2 overflow-hidden lg:grid-cols-4">
            {stats.map(([label, value, note], index) => (
              <div
                key={label}
                className={cn(
                  "min-w-0 p-5",
                  index % 2 === 1 && "border-l border-(--line)",
                  index > 1 && "border-t border-(--line) lg:border-t-0",
                  index === 2 && "lg:border-l",
                )}
              >
                <p className="text-[11px] text-(--muted)">
                  {label}
                </p>

                <p className="mt-2 truncate text-[24px] font-semibold tracking-[-0.035em] tabular-nums">
                  {data ? value : "—"}
                </p>

                <p className="mt-1 text-[11px] text-(--muted)">
                  {note}
                </p>
              </div>
            ))}
          </Card>
        </div>

        {/* EVOLUÇÃO MENSAL */}

        <div id="gc-overview-evolution">
          <Card className="p-5 sm:p-6">
            <CardTitle title="Evolução mensal">
              <Pills
                value={bars}
                options={[
                  ["total", "Valor"],
                  ["count", "Pagamentos"],
                ]}
                onChange={setBars}
              />
            </CardTitle>

            <div className="mt-4 h-56">
              <ResponsiveContainer
                width="100%"
                height="100%"
              >
                <BarChart
                  data={year}
                  margin={{
                    top: 4,
                    right: 0,
                    left: 0,
                    bottom: 0,
                  }}
                >
                  <CartesianGrid
                    vertical={false}
                    stroke="var(--line)"
                  />

                  <XAxis
                    dataKey="label"
                    {...axis}
                    tickMargin={10}
                  />

                  <YAxis
                    {...axis}
                    width={46}
                    tickFormatter={compact}
                    allowDecimals={false}
                  />

                  <Tooltip
                    content={<Tip money={bars === "total"} />}
                    cursor={{ fill: "var(--soft)" }}
                  />

                  <Bar
                    dataKey={bars}
                    fill="var(--strong)"
                    radius={[5, 5, 2, 2]}
                    maxBarSize={40}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      </div>

      {/* COLUNA LATERAL */}

      <div className="grid min-w-0 gap-5 md:grid-cols-2 xl:grid-cols-1">
        {/* A PRECISAR DE ATENÇÃO */}

        <Card className="p-5">
          <CardTitle title="A precisar de ti">
            <button
              type="button"
              onClick={() => onTab("clients")}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-(--muted) transition-colors hover:text-(--ink)"
            >
              Ver tudo
              <ArrowUpRight size={13} />
            </button>
          </CardTitle>

          {todo.length === 0 ? (
            <Empty title="Está tudo em dia" />
          ) : (
            <ul className="mt-2 divide-y divide-(--line)">
              {todo.map((c) => (
                <li
                  key={c.slug}
                  className="flex items-center gap-3 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12px] font-medium">
                      {c.name}
                    </p>

                    <p className="mt-1 text-[11px] text-(--muted)">
                      {STATUS[c.contract_status] ?? c.contract_status}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onPay(c)}
                    className={cn(
                      primary,
                      "!h-8 !rounded-lg !px-3 !text-[11px]",
                    )}
                  >
                    Pagamento
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* CONTRATOS */}

        <div id="gc-overview-contracts">
          <Card className="p-5">
            <CardTitle title="Contratos" />

            <dl className="mt-2 divide-y divide-(--line)">
              {(
                [
                  ["active", data?.ativos],
                  ["expiring", data?.a_expirar],
                  ["grace", data?.em_tolerancia],
                  ["pending", data?.pendentes],
                  ["expired", data?.expirados],
                  ["suspended", data?.suspensos],
                ] as const
              ).map(([status, value]) => (
                <div
                  key={status}
                  className="flex items-center justify-between py-2.5"
                >
                  <dt>
                    <Badge status={status} />
                  </dt>

                  <dd className="text-[13px] font-semibold tabular-nums">
                    {num(value)}
                  </dd>
                </div>
              ))}
            </dl>
          </Card>
        </div>

        {/* ACTIVIDADE */}

        <div
          id="gc-overview-activity"
          className="md:col-span-2 xl:col-span-1"
        >
          <Card className="p-5">
            <CardTitle title="Actividade recente">
              <button
                type="button"
                onClick={() => onTab("activity")}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-(--muted) transition-colors hover:text-(--ink)"
              >
                Ver tudo
                <ArrowUpRight size={13} />
              </button>
            </CardTitle>

            {audit.length === 0 ? (
              <Empty title="Sem actividade" />
            ) : (
              <ul className="mt-2 divide-y divide-(--line)">
                {audit.slice(0, 5).map((e, i) => (
                  <li
                    key={`${e.when}-${i}`}
                    className="py-3"
                  >
                    <p className="truncate text-[12px]">
                      <span className="font-medium">
                        {names.get(e.restaurant_slug) ?? "Operação interna"}
                      </span>

                      <span className="text-(--muted)">
                        {" "}{e.action}
                      </span>
                    </p>

                    <p className="mt-1 text-[11px] text-(--muted)">
                      {e.who} · {date(e.when, true)}
                      {e.amount != null && ` · ${kz(e.amount)}`}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
