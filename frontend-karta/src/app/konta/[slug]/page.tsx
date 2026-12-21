"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { TrendingUp, TrendingDown, DollarSign, Percent, Activity } from "lucide-react";

export default function KontaPage() {
  const params = useParams();
  const slug = params.slug as string;
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    if (!slug) return;
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/konta/${slug}/profit`)
      .then(res => res.json())
      .then(setData)
      .catch(err => console.error(err));
  }, [slug]);

  if (!data) return <div className="min-h-screen bg-[#0E0E10] text-white flex items-center justify-center">A carregar Diagnóstico...</div>;

  return (
    <div className="min-h-screen bg-[#0E0E10] text-[#F7F6F2] p-8 font-sans selection:bg-amber-500 selection:text-black">
      <header className="max-w-5xl mx-auto mb-10">
        <h1 className="text-2xl font-medium flex items-center gap-3"><DollarSign className="text-amber-500" /> Konta <span className="text-white/30">/ Diagnóstico</span></h1>
        <p className="text-white/40 text-sm mt-1">Faturamento é ego. Lucro é rei.</p>
      </header>

      {/* KPI Cards (Design Linear/Vercel) */}
      <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card title="Faturamento" value={data.revenue} color="text-white" icon={<TrendingUp size={16}/>} />
        <Card title="Despesas" value={data.expenses} color="text-red-400" icon={<TrendingDown size={16}/>} />
        <Card title="Lucro Real" value={data.profit} color="text-emerald-400" icon={<DollarSign size={16}/>} />
        <Card title="Margem" value={`${data.margin}%`} color="text-amber-400" icon={<Percent size={16}/>} />
      </div>

      {/* O Diagnóstico da Algarys (O Insight de IA) */}
      <div className="max-w-5xl mx-auto bg-[#18181B] border border-white/[0.06] p-6 rounded-xl flex gap-4 items-start">
        <div className="p-3 bg-white/5 rounded-lg"><Activity size={24} className="text-amber-500" /></div>
        <div>
          <h2 className="text-lg font-medium mb-1">Diagnóstico de Prioridade</h2>
          <p className="text-sm text-white/60 leading-relaxed max-w-3xl">{data.diagnostic}</p>
        </div>
      </div>
    </div>
  );
}

function Card({ title, value, color, icon }: any) {
  return (
    <div className="bg-[#18181B] border border-white/[0.06] p-5 rounded-xl hover:border-white/[0.12] transition-colors">
      <div className={`flex items-center gap-2 ${color} mb-3 opacity-80`}>{icon} <span className="text-xs font-medium uppercase tracking-wider">{title}</span></div>
      <p className={`text-2xl font-semibold tracking-tight ${color}`}>
        {typeof value === 'number' ? new Intl.NumberFormat('pt-AO', { style: 'currency', currency: 'AOA', maximumFractionDigits: 0 }).format(value) : value}
      </p>
    </div>
  );
}
