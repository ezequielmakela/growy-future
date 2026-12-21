export function HeroBackground() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden bg-[#040812]"
    >
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 85% 55% at 50% 105%, #1d4e96 0%, #0e284e 38%, rgba(5,10,22,0.78) 68%, transparent 100%)",
        }}
      />
      <div className="hero-stripes absolute inset-0" />
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(to bottom, #040812 0%, rgba(4,8,18,0.58) 46%, transparent 100%)",
        }}
      />
    </div>
  );
}
