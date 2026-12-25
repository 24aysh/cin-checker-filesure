"use client";

import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
  useVelocity,
} from "motion/react";
import { useLayoutEffect, useRef, type RefObject } from "react";
import { cn } from "@/lib/utils";

/** The edge in front is quicker than the one behind, so the glass stretches as it moves. */
const FRONT = { type: "spring", stiffness: 420, damping: 25 } as const;
const BACK = { type: "spring", stiffness: 230, damping: 20 } as const;

interface LiquidSelectionProps {
  /** Changes whenever the selection does. */
  selected: string;
  /** The glass card below, joined to the selection by a neck. */
  card: RefObject<HTMLDivElement | null>;
  className?: string;
}

/**
 * The glass bubble behind the selected item. Render it inside a `relative isolate` row whose
 * selected item has `data-selected-item`; lift the item labels above it with `relative z-20`.
 */
export function LiquidSelection({ selected, card, className }: LiquidSelectionProps) {
  const bubble = useRef<HTMLDivElement>(null);
  const target = useRef<{ left: number; right: number } | null>(null);
  const cardOffset = useRef(0);
  const reduceMotion = useReducedMotion();

  const left = useMotionValue(0);
  const right = useMotionValue(0);
  const opacity = useMotionValue(0);
  const width = useTransform(() => Math.max(0, right.get() - left.get()));
  const center = useTransform(() => (left.get() + right.get()) / 2);
  // Moving fast flattens it a little, as if its volume stayed the same.
  const scaleY = useTransform(useVelocity(center), [-2000, 0, 2000], [0.86, 1, 0.86]);

  // The card's rim stays open where the neck meets it.
  useMotionValueEvent(center, "change", (x) => {
    card.current?.style.setProperty("--join", `${x + cardOffset.current}px`);
  });

  useLayoutEffect(() => {
    const row = bubble.current?.parentElement;
    const item = row?.querySelector<HTMLElement>("[data-selected-item]");
    if (!row || !item) return;

    const place = (glide: boolean) => {
      const next = { left: item.offsetLeft, right: item.offsetLeft + item.offsetWidth };
      const last = target.current;
      if (card.current) {
        cardOffset.current =
          row.getBoundingClientRect().left - card.current.getBoundingClientRect().left;
      }
      if (last && last.left === next.left && last.right === next.right) return;
      target.current = next;

      if (last && glide && !reduceMotion) {
        const goingRight = next.left > last.left;
        animate(left, next.left, goingRight ? BACK : FRONT);
        animate(right, next.right, goingRight ? FRONT : BACK);
      } else {
        left.jump(next.left);
        right.jump(next.right);
        opacity.jump(1);
        card.current?.style.setProperty(
          "--join",
          `${(next.left + next.right) / 2 + cardOffset.current}px`,
        );
      }
    };

    place(true);
    // Fonts loading or the window resizing moves the items: follow at once, without a glide.
    const observer = new ResizeObserver(() => {
      place(false);
      card.current?.style.setProperty("--join", `${center.get() + cardOffset.current}px`);
    });
    observer.observe(item);
    observer.observe(row);
    if (card.current) observer.observe(card.current);
    return () => observer.disconnect();
  }, [selected, card, reduceMotion, left, right, center, opacity]);

  return (
    <>
      <motion.div
        ref={bubble}
        aria-hidden
        style={{ x: left, width, scaleY, opacity }}
        className={cn(
          "chip-bubble pointer-events-none absolute inset-y-0 left-0 z-10 origin-bottom",
          className,
        )}
      />
      <motion.div
        aria-hidden
        style={{ x: center, opacity }}
        className="neck-below pointer-events-none absolute top-full left-0 z-10"
      />
    </>
  );
}
