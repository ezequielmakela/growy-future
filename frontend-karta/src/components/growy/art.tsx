import type { ReactNode } from "react";
import "./art.css";

/* Ilustrações isométricas da Growy: um objecto sobre um pedestal com luz. */
const C = 0.866;
const at = (x: number, y: number, z: number) => `${(60 + (x - y) * C).toFixed(1)},${(78 + (x + y) * 0.5 - z).toFixed(1)}`;

function Box({ x, y, z, w, d, h, tone = "a" }: { x: number; y: number; z: number; w: number; d: number; h: number; tone?: "a" | "b" }) {
  return (
    <g stroke={`var(--art-${tone}-edge)`} strokeWidth="0.6" strokeLinejoin="round">
      <polygon fill={`var(--art-${tone}-left)`} points={[at(x, y + d, z), at(x + w, y + d, z), at(x + w, y + d, z + h), at(x, y + d, z + h)].join(" ")} />
      <polygon fill={`var(--art-${tone}-right)`} points={[at(x + w, y, z), at(x + w, y + d, z), at(x + w, y + d, z + h), at(x + w, y, z + h)].join(" ")} />
      <polygon fill={`var(--art-${tone}-top)`} points={[at(x, y, z + h), at(x + w, y, z + h), at(x + w, y + d, z + h), at(x, y + d, z + h)].join(" ")} />
    </g>
  );
}

const face = (x: number, y: number, z: number, w: number, h: number) => [at(x, y, z), at(x + w, y, z), at(x + w, y, z + h), at(x, y, z + h)].join(" ");

const OBJECTS: Record<ArtName, ReactNode> = {
  cash: (
    <>
      {[0, 1, 2].map((i) => (
        <Box key={i} x={-18} y={-12} z={8 + i * 7} w={36} d={24} h={4.5} />
      ))}
      <ellipse cx="60" cy="51.5" rx="9" ry="5" fill="none" stroke="var(--art-ink)" strokeWidth="1.4" />
      <path d="M60 48.6v5.8M58 50.2h3a1.2 1.2 0 0 1 0 2.4h-3" fill="none" stroke="var(--art-ink)" strokeWidth="1" />
    </>
  ),
  calendar: (
    <>
      <Box x={-20} y={-3} z={8} w={40} d={6} h={36} />
      <polygon fill="var(--art-ink)" points={face(-20, 3, 36, 40, 8)} />
      {[0, 1, 2, 3].flatMap((c) => [0, 1, 2].map((r) => <polygon key={`${c}-${r}`} fill="var(--art-ink)" opacity={c === 2 && r === 1 ? 1 : 0.28} points={face(-16 + c * 9, 3, 13 + r * 7.5, 5.5, 4.5)} />))}
    </>
  ),
  store: (
    <>
      <Box x={-17} y={-13} z={8} w={34} d={26} h={24} />
      <Box x={-20} y={-16} z={32} w={40} d={32} h={5} tone="b" />
      <polygon fill="var(--art-ink)" opacity="0.85" points={face(-5, 13, 8, 10, 15)} />
      <polygon fill="var(--art-ink)" opacity="0.3" points={face(-14, 13, 18, 6, 8)} />
      <polygon fill="var(--art-ink)" opacity="0.3" points={face(8, 13, 18, 6, 8)} />
    </>
  ),
  dish: (
    <>
      <ellipse cx="60" cy="66" rx="30" ry="15" fill="var(--art-a-left)" stroke="var(--art-a-edge)" strokeWidth="0.6" />
      <ellipse cx="60" cy="63" rx="30" ry="15" fill="var(--art-a-top)" stroke="var(--art-a-edge)" strokeWidth="0.6" />
      <path d="M40 60c0-26 40-26 40 0 0 6-9 10-20 10s-20-4-20-10Z" fill="var(--art-a-right)" stroke="var(--art-a-edge)" strokeWidth="0.6" />
      <path d="M46 52c2-7 8-11 15-11" fill="none" stroke="var(--art-ink)" strokeOpacity="0.5" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="60" cy="38" r="3.4" fill="var(--art-ink)" />
    </>
  ),
  qr: (
    <>
      <Box x={-20} y={-3} z={8} w={40} d={6} h={40} />
      {[[-16, 33], [5, 33], [-16, 12]].map(([x, z]) => (
        <g key={`${x}-${z}`}>
          <polygon fill="var(--art-ink)" points={face(x, 3, z, 11, 11)} />
          <polygon fill="var(--art-a-left)" points={face(x + 3, 3, z + 3, 5, 5)} />
        </g>
      ))}
      {[[4, 12], [11, 18], [2, 23], [10, 26], [-2, 30], [12, 12]].map(([x, z]) => (
        <polygon key={`${x}-${z}`} fill="var(--art-ink)" points={face(x, 3, z, 4.5, 4.5)} />
      ))}
    </>
  ),
};

export type ArtName = "cash" | "calendar" | "store" | "dish" | "qr";

export function Art({ name, size = 96, className }: { name: ArtName; size?: number; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 120 120" width={size} height={size} className={className}>
      <Box x={-30} y={-30} z={-22} w={60} d={60} h={9} tone="b" />
      <Box x={-25} y={-25} z={-12} w={50} d={50} h={7} />
      <ellipse cx="60" cy="83" rx="27" ry="14" fill="var(--art-glow)" />
      <ellipse cx="60" cy="83" rx="16" ry="8" fill="var(--art-glow)" />
      <g className="gc-float">{OBJECTS[name]}</g>
    </svg>
  );
}
