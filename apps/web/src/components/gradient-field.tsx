"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

interface Band {
  /** Distance from the top of the group where this row of colours is at full strength. */
  at: number;
  /** Colours from left to right, evenly spaced. */
  colors: string[];
}

/**
 * The opening screen: deep blue at the top left, lavender and pink toward the bottom right.
 * The middle of the second and third rows is kept dark enough for the white text on top of it.
 */
const HERO: Band[] = [
  { at: 0, colors: ["#445c98", "#3b5692", "#375894", "#386fb5", "#4077bd", "#487fc5", "#5684cd"] },
  {
    at: 240,
    colors: ["#2e548e", "#295a96", "#2d60a4", "#3366b0", "#3a69b8", "#4f78c8", "#7c97e2"],
  },
  {
    at: 460,
    colors: ["#4e72b1", "#4377bb", "#3f70bf", "#4a70c4", "#5a74cc", "#8a8fe0", "#a69ce7"],
  },
  {
    at: 700,
    colors: ["#9396c6", "#788bd2", "#6f87d9", "#a5a0ed", "#baa9f2", "#c1a5ee", "#cb99e9"],
  },
  {
    at: 940,
    colors: ["#dcafc1", "#caa4d7", "#bea5ea", "#c5aaf2", "#d1a8f0", "#db9aeb", "#e391e9"],
  },
];

/**
 * Below the opening screen these rows repeat for as long as the page goes on. They are placed in
 * pixels, not percent, so nothing is repainted when the page changes height. Always light enough
 * for dark text. The first row equals the last one, which is also where the opening screen ends.
 */
const CYCLE: Band[] = [
  { at: 0, colors: HERO[HERO.length - 1].colors },
  {
    at: 700,
    colors: ["#f2c8b8", "#e3b8dc", "#c9b2f5", "#b9bbf8", "#aec2fb", "#b9bcf8", "#d3aef0"],
  },
  {
    at: 1450,
    colors: ["#c3cbf8", "#aecafc", "#a6cbfd", "#b0d3fb", "#bfddf6", "#bdd3f9", "#b7c1fa"],
  },
  {
    at: 2200,
    colors: ["#b3b4f6", "#c6b0f3", "#dbafed", "#eab4df", "#f2c4c9", "#e5b8de", "#c8aef0"],
  },
  {
    at: 2900,
    colors: ["#7fa9f4", "#94a6f1", "#b1a5f0", "#c9a4ed", "#dc9feb", "#e79be6", "#ecb3cf"],
  },
  { at: 3600, colors: HERO[HERO.length - 1].colors },
];

const HERO_HEIGHT = HERO[HERO.length - 1].at;
const CYCLE_HEIGHT = CYCLE[CYCLE.length - 1].at;

/** The rows are wider than the page by this much on each side, so they can drift without showing an edge. */
const BLEED = 12;

/** An eased fade, so no line shows where one row takes over from the last. */
const FADE = [0, 0.1, 0.35, 0.65, 0.9, 1];

function bandStyle(bands: Band[], index: number): CSSProperties {
  const { at, colors } = bands[index];
  const top = bands[index - 1]?.at ?? 0;
  // Reaches down to where the next row is opaque; the last one stops at its own line.
  const bottom = bands[index + 1]?.at ?? at;
  const fadeEnd = ((at - top) / (bottom - top)) * 100;

  const stops = colors.map((color, i) => {
    const visible = (i / (colors.length - 1)) * 100;
    return `${color} ${(((BLEED + visible) / (100 + 2 * BLEED)) * 100).toFixed(2)}%`;
  });
  const fade = FADE.map(
    (alpha, i) => `rgb(0 0 0 / ${alpha}) ${((i / (FADE.length - 1)) * fadeEnd).toFixed(2)}%`,
  );

  // The rows on either side of a join show the same colours, so they must also drift in step.
  const isJoin = index === bands.length - 1 || (bands === CYCLE && index === 0);
  const pace = isJoin ? 4 : index;

  return {
    top,
    height: bottom - top,
    left: `-${BLEED}%`,
    right: `-${BLEED}%`,
    backgroundImage: `linear-gradient(90deg, ${stops.join(", ")})`,
    maskImage: index > 0 ? `linear-gradient(${fade.join(", ")})` : undefined,
    animation: `drift ${22 + pace * 4}s ease-in-out ${-pace * 9}s infinite alternate`,
  };
}

function Bands({ bands }: { bands: Band[] }) {
  return bands.map((band, i) => (
    <div
      key={band.at}
      className="absolute motion-reduce:animate-none!"
      style={bandStyle(bands, i)}
    />
  ));
}

/** The paper outside a superellipse corner, as an SVG path in a unit square. */
const CORNER = (() => {
  const steps = 40;
  const curve = Array.from({ length: steps + 1 }, (_, i) => {
    const angle = ((1 - Math.cos((i / steps) * Math.PI)) / 2) * (Math.PI / 2);
    const x = 1 - Math.sqrt(Math.max(0, Math.sin(angle)));
    const y = 1 - Math.sqrt(Math.max(0, Math.cos(angle)));
    return `${x.toFixed(4)} ${y.toFixed(4)}`;
  });
  // Reaches slightly past the edges so that no gradient shows along them.
  return `M-.04-.04L1-.04L${curve.join("L")}L-.04 1Z`;
})();

/**
 * Rounds the frame by covering its corners. Clipping the page to a curve looks the same but makes
 * the browser mask everything on it, on every frame, which halves the speed of animations.
 */
function FrameCorners() {
  return [
    "top-0 left-0",
    "top-0 right-0 rotate-90",
    "right-0 bottom-0 rotate-180",
    "bottom-0 left-0 -rotate-90",
  ].map((place) => (
    <svg
      key={place}
      viewBox="0 0 1 1"
      className={`absolute size-[54px] overflow-visible fill-background ${place}`}
    >
      <path d={CORNER} />
    </svg>
  ));
}

/**
 * One gradient behind the whole page. Rows of colour are stacked and each fades into the next,
 * which gives a smooth two-way blend; each row drifts sideways at its own pace.
 */
export function GradientField() {
  const field = useRef<HTMLDivElement>(null);
  // Two repeats cover the page with a few dozen results; longer lists add more.
  const [cycles, setCycles] = useState(2);

  useEffect(() => {
    if (!field.current) return;
    const observer = new ResizeObserver(([entry]) => {
      const needed = Math.ceil((entry.contentRect.height - HERO_HEIGHT) / CYCLE_HEIGHT);
      setCycles((current) => Math.max(current, needed));
    });
    observer.observe(field.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={field} aria-hidden className="absolute inset-0 -z-10 overflow-clip">
      <div className="absolute inset-0 min-w-3xl">
        <div className="absolute inset-x-0 top-0" style={{ height: HERO_HEIGHT }}>
          <Bands bands={HERO} />
        </div>
        {Array.from({ length: cycles }, (_, i) => (
          <div
            key={i}
            className="absolute inset-x-0 [content-visibility:auto]"
            // The one pixel overlap hides the seam.
            style={{ top: HERO_HEIGHT + i * CYCLE_HEIGHT - 1, height: CYCLE_HEIGHT }}
          >
            <Bands bands={CYCLE} />
          </div>
        ))}
      </div>
      <FrameCorners />
    </div>
  );
}
