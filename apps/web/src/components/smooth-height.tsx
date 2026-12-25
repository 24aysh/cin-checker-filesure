"use client";

import { animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import { useLayoutEffect, useRef, type ReactNode } from "react";

/** Glides to its content's new height when the content changes, instead of jumping. */
export function SmoothHeight({ children }: { children: ReactNode }) {
  const content = useRef<HTMLDivElement>(null);
  const height = useMotionValue<number | string>("auto");
  const reduceMotion = useReducedMotion();

  useLayoutEffect(() => {
    const element = content.current;
    if (!element) return;

    let last: number | null = null;
    const observer = new ResizeObserver(() => {
      const next = element.offsetHeight;
      if (next === last) return;
      // Resizing a large sheet of glass every frame is slow, so skip it if the edge is off screen.
      const top = element.getBoundingClientRect().top;
      const visible = last !== null && top + Math.min(last, next) < window.innerHeight;
      if (!visible || reduceMotion) height.jump(next);
      else animate(height, next, { type: "spring", stiffness: 210, damping: 27 });
      last = next;
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [height, reduceMotion]);

  return (
    <motion.div style={{ height }} className="overflow-y-clip">
      {/* Its own layer, so the text is not redrawn while the height moves. */}
      <div ref={content} className="will-change-transform">
        {children}
      </div>
    </motion.div>
  );
}
