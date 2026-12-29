"use client";

import { useEffect, useRef, useState } from "react";

/* mostra uma imagem de /public; enquanto não existir, diz o nome do ficheiro que falta */
export function Shot({ name, alt, tall = false, className = "" }: { name: string; alt: string; tall?: boolean; className?: string }) {
  const shape = tall ? "mx-auto aspect-[9/16] h-[46svh] w-auto max-w-full lg:h-[64svh]" : "aspect-[16/10] w-full";
  const ref = useRef<HTMLImageElement>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    const img = ref.current;
    if (img?.complete && !img.naturalWidth) setMissing(true);
  }, []);

  if (missing) {
    return <div className={`flex ${shape} items-center justify-center bg-[#e9e7df] text-[13px] text-[#5e636b] ${className}`}>public/{name}</div>;
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={ref} src={`/${name}`} alt={alt} onError={() => setMissing(true)} className={`${shape} object-cover object-left-top ${className}`} />;
}
