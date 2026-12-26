"use client";

import { useEffect, useState } from "react";

/*
 * Mostra o /logo.jpg sem a caixa de fundo: o desenho vira uma máscara e pinta-se com a cor do texto.
 * Assim o mesmo ficheiro serve no claro, no escuro e no login.
 */
type Mask = { url: string; ratio: number };
let cache: Promise<Mask> | null = null;

function build(): Promise<Mask> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onerror = reject;
    img.onload = () => {
      const w = 320;
      const h = Math.max(1, Math.round((w * img.naturalHeight) / img.naturalWidth));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return reject();
      ctx.drawImage(img, 0, 0, w, h);
      const pixels = ctx.getImageData(0, 0, w, h);
      const d = pixels.data;
      const [r, g, b, a] = d;
      const transparent = a < 10;
      /* quanto cada ponto difere do fundo (o canto da imagem) */
      const diff = new Float32Array(w * h);
      let max = 1;
      for (let i = 0; i < diff.length; i++) {
        const k = i * 4;
        diff[i] = transparent ? d[k + 3] : Math.max(Math.abs(d[k] - r), Math.abs(d[k + 1] - g), Math.abs(d[k + 2] - b));
        if (diff[i] > max) max = diff[i];
      }
      let left = w, top = h, right = 0, bottom = 0;
      for (let i = 0; i < diff.length; i++) {
        const alpha = Math.min(1, Math.max(0, (diff[i] / max - 0.15) / 0.55));
        d[i * 4 + 3] = Math.round(alpha * 255);
        if (alpha > 0.5) {
          const x = i % w;
          const y = (i - x) / w;
          left = Math.min(left, x);
          right = Math.max(right, x);
          top = Math.min(top, y);
          bottom = Math.max(bottom, y);
        }
      }
      if (right <= left || bottom <= top) return reject();
      ctx.putImageData(pixels, 0, 0);
      const out = document.createElement("canvas");
      out.width = right - left + 1;
      out.height = bottom - top + 1;
      out.getContext("2d")?.drawImage(canvas, left, top, out.width, out.height, 0, 0, out.width, out.height);
      resolve({ url: out.toDataURL("image/png"), ratio: out.width / out.height });
    };
    img.src = "/logo.jpg";
  });
}

export function Logo({ height = 28, maxWidth = 160 }: { height?: number; maxWidth?: number }) {
  const [mask, setMask] = useState<Mask | null>(null);

  useEffect(() => {
    let active = true;
    (cache ??= build()).then((m) => active && setMask(m)).catch(() => (cache = null));
    return () => {
      active = false;
    };
  }, []);

  const image = mask ? `url(${mask.url})` : undefined;
  return (
    <span
      role="img"
      aria-label="Growy"
      className="block shrink-0 transition-opacity duration-500"
      style={{
        height,
        width: mask ? Math.min(height * mask.ratio, maxWidth) : height,
        opacity: mask ? 1 : 0,
        backgroundColor: "currentColor",
        maskImage: image,
        WebkitMaskImage: image,
        maskSize: "contain",
        WebkitMaskSize: "contain",
        maskRepeat: "no-repeat",
        WebkitMaskRepeat: "no-repeat",
        maskPosition: "left center",
        WebkitMaskPosition: "left center",
      }}
    />
  );
}
