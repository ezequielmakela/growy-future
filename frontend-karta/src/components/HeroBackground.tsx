export function HeroBackground() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden bg-[#F3F1EB]"
    >
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 92% 64% at 50% 108%, rgba(16,28,48,0.50) 0%, rgba(21,36,61,0.24) 36%, rgba(139,144,153,0.18) 60%, rgba(162,123,85,0.08) 76%, transparent 100%)",
        }}
      />
      <div
        className="bg-ribbed absolute inset-0"
        style={{
          maskImage:
            "linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.18) 38%, rgba(0,0,0,0.85) 78%, black 100%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.18) 38%, rgba(0,0,0,0.85) 78%, black 100%)",
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(to bottom, #F3F1EB 0%, rgba(243,241,235,0.84) 28%, rgba(243,241,235,0.24) 60%, transparent 86%)",
        }}
      />
    </div>
  );
}
