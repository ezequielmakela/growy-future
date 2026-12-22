"use client";

export default function KartaError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f3f1eb] px-6 text-center text-[#101b30]">
      <h1 className="font-display text-3xl font-semibold tracking-tight">O menu não abriu.</h1>
      <p className="mt-2 text-base text-[#101b30]/55">Verifica a ligação ou chama a equipa.</p>
      <button
        onClick={reset}
        className="mt-6 h-12 rounded-full bg-[#101b30] px-7 text-sm font-semibold text-[#f3f1eb] active:scale-95"
      >
        Tentar de novo
      </button>
    </div>
  );
}
