import { useEffect, useId, useRef, useState } from "react";

import type { PhotoName } from "@/components/ui/page-header";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { easeOut, fillTop, roughBox, type GlyphBox } from "@/lib/heroFigure";
import { cn } from "@/lib/utils";

const SIZE = 200;
const TRACK = -0.045 * SIZE;
const RISE_MS = 1000;

/** The ink box of `text` in Rethink Sans bold, from the browser's own font metrics. */
function measure(text: string): GlyphBox {
  // No font loading means no real fonts (jsdom): estimate rather than ask a canvas that isn't there.
  if (typeof document === "undefined" || !("fonts" in document)) return roughBox(text, SIZE);
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) return roughBox(text, SIZE);
  ctx.font = `700 ${SIZE}px "Rethink Sans"`;
  const spaced = "letterSpacing" in ctx;
  if (spaced) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${TRACK}px`;
  const m = ctx.measureText(text);
  if (!m.actualBoundingBoxAscent) return roughBox(text, SIZE);
  const left = m.actualBoundingBoxLeft;
  return {
    left,
    // Tracking also trails the last glyph; take it back off.
    width: m.actualBoundingBoxRight + left - (spaced ? TRACK : 0),
    ascent: m.actualBoundingBoxAscent,
    descent: Math.max(0, m.actualBoundingBoxDescent),
  };
}

export interface HeroFigureProps {
  /** What to draw, e.g. "2" or "56". Keep it short. */
  value: string;
  /** How much of it the photograph fills, 0 to 1. */
  share: number;
  photo: PhotoName;
  /** Read aloud in place of the drawing, e.g. "2 of 5 meals eaten". */
  label: string;
  /** Set the height here; the width follows the number. */
  className?: string;
}

/**
 * A number cut from one of the page photographs and filled to its share. The
 * rest of the number stays as a faint shape. It rises once when it first
 * appears, and again only when the share changes.
 */
export function HeroFigure({ value, share, photo, label, className }: HeroFigureProps) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const still = useReducedMotion();
  const [box, setBox] = useState<GlyphBox>(() => measure(value));
  const [shown, setShown] = useState(still ? share : 0);
  const from = useRef(shown);
  from.current = shown;

  // Measure again once the web font is in, and whenever the number changes.
  useEffect(() => {
    let live = true;
    setBox(measure(value));
    if (typeof document !== "undefined" && "fonts" in document)
      void document.fonts.ready.then(() => live && setBox(measure(value)));
    return () => {
      live = false;
    };
  }, [value]);

  useEffect(() => {
    if (still) {
      setShown(share);
      return;
    }
    const start = from.current;
    let frame = 0;
    const t0 = performance.now();
    const step = (t: number) => {
      const k = easeOut((t - t0) / RISE_MS);
      setShown(start + (share - start) * k);
      if (k < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [share, still]);

  const { left, width, ascent, descent } = box;
  const height = ascent + descent;
  const top = fillTop(box, shown);
  const text = (props: React.SVGProps<SVGTextElement>) => (
    <text x={0} y={0} fontFamily="Rethink Sans, system-ui, sans-serif" fontWeight={700} fontSize={SIZE} letterSpacing={TRACK} {...props}>
      {value}
    </text>
  );

  return (
    <svg
      viewBox={`${-left} ${-ascent} ${width} ${height}`}
      role="img"
      aria-label={label}
      className={cn("block w-auto shrink-0 overflow-visible", className)}
    >
      <defs>
        <pattern id={`${id}p`} patternUnits="userSpaceOnUse" x={-left} y={-ascent} width={width} height={height}>
          <image href={`/photos/${photo}.webp`} width={width} height={height} preserveAspectRatio="xMidYMid slice" />
        </pattern>
        <clipPath id={`${id}c`}>
          <rect x={-left - 2} y={top} width={width + 4} height={Math.max(0, descent - top) + 2} />
        </clipPath>
      </defs>
      {text({ style: { fill: "hsl(var(--foreground))", fillOpacity: 0.06 } })}
      {text({ fill: `url(#${id}p)`, clipPath: `url(#${id}c)` })}
    </svg>
  );
}
