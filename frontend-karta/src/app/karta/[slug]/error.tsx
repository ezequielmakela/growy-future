"use client";

export default function KartaError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f3f1eb] px-6 text-center text-[#080d16]">
      <h1 className="text-3xl font-semibold tracking-tight">O menu não abriu.</h1>
      <p className="mt-2 text-base text-[#080d16]/55">Verifica a ligação ou chama a equipa.</p>
      <button
        onClick={reset}
        className="mt-6 h-12 rounded-full bg-[#080d16] px-7 text-sm font-semibold text-[#f3f1eb] active:scale-95"
      >
        Tentar de novo
      </button>
    </div>
  );
}
