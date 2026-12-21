"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Users, MessageCircle, Search, TrendingUp, Wallet } from "lucide-react";

export default function VoltaPage() {
  const params = useParams();
  const slug = params.slug as string;
  const [customers, setCustomers] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000'}/api/volta/${slug}/customers`)
      .then(res => res.json()).then(data => { setCustomers(data); setLoading(false); });
  }, [slug]);

  const filtered = customers.filter(c => c.name?.toLowerCase().includes(search.toLowerCase()) || c.whatsapp.includes(search));
  const totalSpent = customers.reduce((acc, c) => acc + Number(c.total_spent), 0);

  const sendWhatsApp = (phone: string, name: string) => {
    const msg = encodeURIComponent(`Olá ${name || ''}! Aqui é da Petite Madame. Sentimos a tua falta! Passa hoje para um café por nossa conta. ☕`);
    window.open(`https://wa.me/${phone.replace(/\s+/g, '')}?text=${msg}`, '_blank');
  };

  return (
    <div className="min-h-screen bg-[#0C1325] text-[#F7F6F2] p-8 font-sans">
      <header className="max-w-6xl mx-auto mb-10">
        <h1 className="text-3xl font-medium flex items-center gap-3"><Users className="text-amber-500" /> Volta <span className="text-white/40">/ CRM</span></h1>
        <p className="text-white/50 text-sm mt-1">Gerir clientes e acionar retenção.</p>
      </header>

      <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-[#12182A] p-6 rounded-2xl border border-white/[0.06]"><p className="text-white/50 text-sm mb-2 flex items-center gap-2"><Users size={16} /> Clientes</p><p className="text-3xl font-medium">{customers.length}</p></div>
        <div className="bg-[#12182A] p-6 rounded-2xl border border-white/[0.06]"><p className="text-white/50 text-sm mb-2 flex items-center gap-2"><Wallet size={16} /> LTV</p><p className="text-3xl font-medium">{new Intl.NumberFormat('pt-AO', { style: 'currency', currency: 'AOA', maximumFractionDigits: 0 }).format(totalSpent)}</p></div>
      </div>

      <div className="max-w-6xl mx-auto bg-[#12182A] border border-white/[0.06] rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-white/[0.06] bg-white/[0.01]">
          <div className="flex items-center gap-2 bg-black/20 px-3 py-2 rounded-lg w-72 border border-white/5"><Search size={16} className="text-white/40" /><input type="text" placeholder="Procurar..." value={search} onChange={e => setSearch(e.target.value)} className="bg-transparent outline-none text-sm w-full text-white" /></div>
        </div>
        {loading ? <p className="p-10 text-center">A carregar...</p> : (
          <table className="w-full text-left text-sm">
            <thead className="bg-white/[0.02] text-white/40"><tr><th className="p-4 font-medium">Cliente</th><th className="p-4 font-medium">WhatsApp</th><th className="p-4 font-medium text-center">Visitas</th><th className="p-4 font-medium">Gasto Total</th><th className="p-4 font-medium text-right">Ação</th></tr></thead>
            <tbody className="divide-y divide-white/[0.06]">
              {filtered.map(c => (
                <tr key={c.id} className="hover:bg-white/[0.02]">
                  <td className="p-4 flex items-center gap-3"><div className="w-8 h-8 rounded-full bg-amber-500/20 text-amber-500 flex items-center justify-center font-bold text-xs">{c.name ? c.name[0].toUpperCase() : 'C'}</div> {c.name || "Cliente"}</td>
                  <td className="p-4 text-white/60">{c.whatsapp}</td>
                  <td className="p-4 text-center"><span className="bg-white/10 px-2 py-1 rounded text-xs">{c.total_visits}</span></td>
                  <td className="p-4 font-medium">{new Intl.NumberFormat('pt-AO', { style: 'currency', currency: 'AOA', maximumFractionDigits: 0 }).format(c.total_spent)}</td>
                  <td className="p-4 text-right"><button onClick={() => sendWhatsApp(c.whatsapp, c.name)} className="bg-[#25D366]/10 text-[#25D366] hover:bg-[#25D366] hover:text-black px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-2"><MessageCircle size={14} /> Mensagem</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
