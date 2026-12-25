"use client";

import { ReactLenis } from "lenis/react";
import "lenis/dist/lenis.css";
import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";

/** Eased page scrolling, and springs that respect the reduced motion setting. */
export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <ReactLenis
        root
        options={{ lerp: 0.1, anchors: true, allowNestedScroll: true, respectReducedMotion: true }}
      />
      {children}
    </MotionConfig>
  );
}
