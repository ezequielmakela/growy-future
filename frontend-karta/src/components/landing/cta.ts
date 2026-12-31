/* O botão principal abre o WhatsApp da Growy. Sem número definido, leva ao registo (nunca um botão morto). */
const phone = (process.env.NEXT_PUBLIC_WHATSAPP ?? "").replace(/\D/g, "");

export const CTA = phone
  ? { label: "Marcar diagnóstico", href: `https://wa.me/${phone}?text=${encodeURIComponent("Olá, quero marcar o diagnóstico do meu restaurante.")}` }
  : { label: "Assumir o controlo do meu lucro", href: "/registar" };
