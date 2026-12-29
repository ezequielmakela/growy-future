"use client";

const METRICS = [
  "Faturamento · 453 900 Kz",
  "Pedidos pagos · 25",
  "Ticket médio · 18 156 Kz",
  "Margem real · 32%",
  "Falta cobrar · 0 Kz",
  "CMV controlado · 68%",
];

export function MetricTicker() {
  const items = [...METRICS, ...METRICS];

  return (
    <section
      aria-label="Indicadores Growy"
      className="relative overflow-hidden border-y border-[#101C30]/06 bg-[#F3F1EB] py-3"
    >
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-20 bg-gradient-to-r from-[#F3F1EB] to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-20 bg-gradient-to-l from-[#F3F1EB] to-transparent" />

      <div className="flex w-max animate-marquee items-center gap-10">
        {items.map((item, i) => (
          <div
            key={`${item}-${i}`}
            className="flex items-center gap-2.5 whitespace-nowrap text-[12.5px] font-medium tracking-[-0.01em] text-[#5E636B]"
          >
            <span className="h-1 w-1 rounded-full bg-[#A27B55]" />
            <span>{item}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
