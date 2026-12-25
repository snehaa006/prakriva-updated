// A kolam that behaves like thread laid over pegs. It sways a little, gives way
// to the pointer and springs back, and can be plucked. `anchors` are the pegs:
// the line holds still there, so a label can sit on one. It rests off screen,
// and keeps still when reduced motion is asked for.

import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from "react";

import { useInView } from "@/hooks/useInView";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { drawTo, type Dot } from "@/lib/kolam";
import { cn } from "@/lib/utils";

const TONES = {
  photo: { line: "stroke-white", rest: "stroke-white/30", dot: "fill-marigold" },
  card: { line: "stroke-primary", rest: "stroke-foreground/10", dot: "fill-foreground" },
} as const;

/** Spring and drag of the thread: loose enough to swing back once or twice. */
const STIFFNESS = 46;
const DRAG = 5.5;
const REACH = 1.15;
const PUSH = 0.17;

/** How freely a point moves: not at all on a peg, fully a cell away from one. */
const freedom = (x: number, y: number, anchors: readonly Dot[]) => {
  const near = Math.min(...anchors.map(([ax, ay]) => Math.hypot(x - ax, y - ay)), 9);
  const t = Math.min(1, Math.max(0, (near - 0.42) / 0.55));
  return t * t * (3 - 2 * t);
};

export interface LivingKolamHandle {
  /** Sets the thread swinging, hardest near this dot. */
  pluck: (x: number, y: number) => void;
}

interface LivingKolamProps {
  /** Path data with dots one unit apart, from `loopPath`. */
  path: string;
  dots: readonly Dot[];
  /** How much of the line is drawn, 0 to 1. */
  share: number;
  anchors?: readonly Dot[];
  tone?: keyof typeof TONES;
  weight?: number;
  slow?: boolean;
  /** Fill the box and crop, rather than fit inside it. */
  cover?: boolean;
  className?: string;
}

const NONE: readonly Dot[] = [];

export const LivingKolam = forwardRef<LivingKolamHandle, LivingKolamProps>(function LivingKolam(
  { path, dots, share, anchors = NONE, tone = "photo", weight = 0.055, slow, cover, className },
  handle,
) {
  const [svg, seen] = useInView<SVGSVGElement>();
  const still = useReducedMotion();
  const lines = useRef<(SVGPathElement | null)[]>([]);
  const circles = useRef<(SVGCircleElement | null)[]>([]);

  // Every control point of the line, then every dot, as one list of moving points.
  const rest = useMemo(() => [...(path.match(/-?\d+(\.\d+)?/g) ?? []).map(Number), ...dots.flat()], [path, dots]);
  const onLine = rest.length - dots.length * 2;
  const state = useRef({ at: rest, speed: rest.map(() => 0) });

  useImperativeHandle(handle, () => ({
    pluck: (px, py) => {
      const { speed } = state.current;
      for (let i = 0; i < rest.length; i += 2) {
        const [dx, dy] = [rest[i] - px, rest[i + 1] - py];
        const far = Math.hypot(dx, dy) || 1;
        const kick = 2.1 * Math.exp(-far / 1.6) * freedom(rest[i], rest[i + 1], anchors);
        speed[i] += (dx / far) * kick;
        speed[i + 1] += (dy / far) * kick;
      }
    },
  }), [rest, anchors]);

  useEffect(() => {
    if (state.current.at.length !== rest.length) state.current = { at: rest, speed: rest.map(() => 0) };
    // Without an observer there is no telling when to rest, so it doesn't start.
    if (!seen || still || typeof IntersectionObserver === "undefined") return;
    const free = rest.map((_, i) => (i % 2 ? 0 : freedom(rest[i], rest[i + 1], anchors)));
    const at = [...state.current.at];
    state.current.at = at;
    const { speed } = state.current;
    let pointer: { x: number; y: number } | null = null;
    let frame = 0;
    let last = 0;

    const onMove = (e: PointerEvent) => {
      const matrix = e.pointerType === "touch" ? null : svg.current?.getScreenCTM?.();
      if (!matrix) return;
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse());
      pointer = { x: p.x, y: p.y };
    };

    const step = (now: number) => {
      const dt = Math.min(0.032, (now - (last || now)) / 1000);
      last = now;
      const t = now / 1000;
      for (let i = 0; i < rest.length; i += 2) {
        const [x, y] = [rest[i], rest[i + 1]];
        let dx = 0.05 * Math.sin(t * 0.9 + y * 1.6) + 0.025 * Math.sin(t * 0.53 + x * 2.1);
        let dy = 0.045 * Math.sin(t * 0.74 + x * 1.5 + 1);
        if (pointer) {
          const [px, py] = [x - pointer.x, y - pointer.y];
          const far = Math.hypot(px, py);
          if (far < REACH) {
            // Zero under the pointer as well as at the edge, so nothing jumps.
            const push = (PUSH * Math.sin((far / REACH) * Math.PI)) / (far || 1);
            dx += px * push;
            dy += py * push;
          }
        }
        speed[i] += ((x + dx * free[i] - at[i]) * STIFFNESS - speed[i] * DRAG) * dt;
        speed[i + 1] += ((y + dy * free[i] - at[i + 1]) * STIFFNESS - speed[i + 1] * DRAG) * dt;
        at[i] += speed[i] * dt;
        at[i + 1] += speed[i + 1] * dt;
      }
      let d = `M${at[0].toFixed(3)} ${at[1].toFixed(3)}`;
      for (let i = 2; i < onLine; i += 6) d += `C${at[i].toFixed(3)} ${at[i + 1].toFixed(3)} ${at[i + 2].toFixed(3)} ${at[i + 3].toFixed(3)} ${at[i + 4].toFixed(3)} ${at[i + 5].toFixed(3)}`;
      for (const line of lines.current) line?.setAttribute("d", `${d}Z`);
      circles.current.forEach((circle, i) => {
        circle?.setAttribute("cx", at[onLine + i * 2].toFixed(3));
        circle?.setAttribute("cy", at[onLine + i * 2 + 1].toFixed(3));
      });
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
    };
  }, [rest, onLine, anchors, seen, still, svg]);

  const [xs, ys] = [dots.map((d) => d[0]), dots.map((d) => d[1])];
  const [left, top] = [Math.min(...xs) - 0.5, Math.min(...ys) - 0.5];
  const { line, rest: faint, dot } = TONES[tone];
  return (
    <svg
      ref={svg}
      aria-hidden
      viewBox={`${left} ${top} ${Math.max(...xs) + 0.5 - left} ${Math.max(...ys) + 0.5 - top}`}
      preserveAspectRatio={cover ? "xMidYMid slice" : undefined}
      className={cn("block", !cover && "overflow-visible", className)}
    >
      <g fill="none" strokeWidth={weight} strokeLinejoin="round" strokeLinecap="round">
        <path ref={(el) => (lines.current[0] = el)} d={path} className={faint} />
        <path
          ref={(el) => (lines.current[1] = el)}
          d={path}
          pathLength={100}
          {...drawTo(Math.min(1, Math.max(0, share)))}
          className={cn(line, "transition-[stroke-dashoffset] ease-in-out", slow ? "duration-[2400ms]" : "duration-1000")}
        />
      </g>
      {dots.map(([x, y], i) =>
        // A peg carries a label in place of its dot.
        anchors.some(([ax, ay]) => ax === x && ay === y) ? null : (
          <circle key={`${x},${y}`} ref={(el) => (circles.current[i] = el)} cx={x} cy={y} r={0.08} className={dot} />
        ),
      )}
    </svg>
  );
});
