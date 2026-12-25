import { useMemo } from "react";

import { diamond, drawTo, loopPath, oneLine } from "@/lib/kolam";
import { cn } from "@/lib/utils";

const TONES = {
  /** Rice flour, over a photograph. */
  photo: { line: "stroke-white", rest: "stroke-white/30", dot: "fill-marigold" },
  /** On a white card or a light tile. */
  card: { line: "stroke-primary", rest: "stroke-[hsl(var(--foreground)/0.09)]", dot: "fill-foreground" },
} as const;

export interface KolamLineProps {
  /** How much of the line is drawn, 0 to 1. */
  share: number;
  /** Rings of dots around the middle one. */
  radius?: 2 | 3;
  seed?: number;
  tone?: keyof typeof TONES;
  /** Thickness of the line, as a share of the space between dots. */
  weight?: number;
  /** How long the line takes to reach a new share. */
  slow?: boolean;
  /** Read aloud in place of the drawing. Leave out when it is decoration. */
  label?: string;
  className?: string;
}

/** A kolam drawn as far as `share`: one unbroken line round every dot. The line moves only when the share does. */
export function KolamLine({ share, radius = 3, seed = 4, tone = "card", weight = 0.12, slow, label, className }: KolamLineProps) {
  const dots = useMemo(() => diamond(radius), [radius]);
  const d = useMemo(() => loopPath(oneLine(dots, seed)), [dots, seed]);
  const drawn = Math.min(1, Math.max(0, share));
  const edge = radius + 0.5;
  const { line, rest, dot } = TONES[tone];
  return (
    <svg
      viewBox={`${-edge} ${-edge} ${edge * 2} ${edge * 2}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn("block", className)}
    >
      <g fill="none" strokeWidth={weight} strokeLinejoin="round" strokeLinecap="round">
        <path d={d} className={rest} />
        <path
          d={d}
          pathLength={100}
          {...drawTo(drawn)}
          className={cn(line, "transition-[stroke-dashoffset] ease-in-out", slow ? "duration-[2400ms]" : "duration-1000")}
        />
      </g>
      {dots.map(([x, y]) => (
        <circle key={`${x},${y}`} cx={x} cy={y} r={0.08} className={dot} />
      ))}
    </svg>
  );
}
