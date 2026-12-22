"use client";

import { ReactLenis } from "lenis/react";
import { MotionConfig, useReducedMotion } from "framer-motion";

export function SmoothScroll({ children }: { children: React.ReactNode }) {
  const reduce = useReducedMotion();

  return (
    <MotionConfig reducedMotion="user">
      <ReactLenis
        root
        options={{
          lerp: 0.08,
          smoothWheel: !reduce,
          syncTouch: !reduce,
          wheelMultiplier: 1,
          touchMultiplier: 1.6,
          gestureOrientation: "vertical",
          anchors: true,
        }}
      >
        {children}
      </ReactLenis>
    </MotionConfig>
  );
}
