// The kolam as one soft white ribbon, passing over and under itself. A little
// colour wanders round its arms, and one arm can be lit in its own pastel. It drifts a little, gives way to the pointer and springs back,
// can be plucked, and can be filled to a share: the rest stays as a pale track.
// A canvas, because every frame re-cuts the weave. It rests off screen, and
// keeps still when reduced motion is asked for.

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";

import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cubics, diamond, loopPath, oneLine, overCrossings, type Dot } from "@/lib/kolam";
import { cn } from "@/lib/utils";

const PATH = cubics(loopPath(oneLine(diamond(2), 1)));
const SEGMENTS = (PATH.length - 2) / 6;
const OVER = overCrossings(PATH);

/** Clockwise from the top: the colour of each arm. */
export const ARMS = ["rose", "marigold", "lilac", "leaf"] as const;
export type Arm = (typeof ARMS)[number];
/** The four end loops, in the same order. */
export const TIPS: readonly Dot[] = [[0, -2], [2, 0], [0, 2], [-2, 0]];

/** The ribbon at rest: white with a breath of the meadow in it. */
const PLAIN = [255, 243, 247];
/** Room left either side of the ribbon where another passes over it, in cells. */
const GAP = 0.06;
/** Loose enough to swing back once or twice. */
const STIFFNESS = 40;
const DRAG = 5.5;
const REACH = 1.3;
const PUSH = 0.2;

export interface KolamRibbonHandle {
  /** Sets the ribbon swinging, hardest near this point of the kolam. */
  pluck: (x: number, y: number) => void;
}

interface KolamRibbonProps {
  /** How much of it is filled in, 0 to 1. */
  share: number;
  /** The arm that takes its colour. */
  lit?: Arm;
  /** Thickness, in cells. */
  weight?: number;
  /** How many cells fit the box's shorter side. The kolam is five across. */
  cells?: number;
  /** Where its middle sits in the box, 0 to 1 each way. */
  centre?: Dot;
  /** Degrees. */
  tilt?: number;
  className?: string;
}

const MIDDLE: Dot = [0.5, 0.5];

export const KolamRibbon = forwardRef<KolamRibbonHandle, KolamRibbonProps>(function KolamRibbon(
  { share, lit, weight = 0.17, cells = 5, centre = MIDDLE, tilt = 0, className },
  handle,
) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const still = useReducedMotion();
  const speed = useRef(PATH.map(() => 0));
  const want = useRef({ share, lit });
  want.current = { share, lit };
  const settle = useRef<() => void>();
  const [cx, cy] = centre;

  useImperativeHandle(handle, () => ({
    pluck: (px, py) => {
      const v = speed.current;
      for (let i = 0; i < PATH.length; i += 2) {
        const [dx, dy] = [PATH[i] - px, PATH[i + 1] - py];
        const far = Math.hypot(dx, dy) || 1;
        const kick = 1.5 * Math.exp(-far / 1.5);
        v[i] += (dx / far) * kick;
        v[i + 1] += (dy / far) * kick;
      }
    },
  }), []);

  useEffect(() => {
    if (still) settle.current?.();
  }, [share, lit, still]);

  useEffect(() => {
    const el = canvas.current;
    // Without observers there is no telling its size, or when to rest.
    if (!el || typeof IntersectionObserver === "undefined" || typeof ResizeObserver === "undefined") return;
    const ctx = el.getContext("2d");
    const weave = document.createElement("canvas");
    const cut = weave.getContext("2d");
    if (!ctx || !cut) return;

    // The theme's colours, read back as numbers so they can be blended.
    const palette = ARMS.map((arm) => {
      cut.fillStyle = `hsl(${getComputedStyle(el).getPropertyValue(`--tile-${arm}`).trim().replace(/\s+/g, ", ")})`;
      const hex = String(cut.fillStyle);
      return [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16));
    });
    const at = [...PATH];
    const colours = palette.map(() => [...PLAIN]);
    const turn = (tilt * Math.PI) / 180;
    let shown = still ? want.current.share : 0;
    let [w, h, cell] = [0, 0, 0];
    let pointer: { x: number; y: number } | null = null;
    let frame = 0;
    let last = 0;

    const place = (c: CanvasRenderingContext2D) =>
      c.setTransform(cell * Math.cos(turn), cell * Math.sin(turn), -cell * Math.sin(turn), cell * Math.cos(turn), w * cx, h * cy);
    const along = (c: CanvasRenderingContext2D) => {
      c.beginPath();
      c.moveTo(at[0], at[1]);
      for (let i = 2; i < at.length; i += 6) c.bezierCurveTo(at[i], at[i + 1], at[i + 2], at[i + 3], at[i + 4], at[i + 5]);
      c.closePath();
    };
    /** The short length of ribbon either side of the end of a curve. */
    const bridge = (segment: number, reach: number) => {
      const next = (segment + 1) % SEGMENTS;
      cut.beginPath();
      for (let k = -6; k <= 6; k++) {
        const t = (k / 6) * reach;
        cut.lineTo(...pointOn(at, t < 0 ? segment : next, t < 0 ? 1 + t : t));
      }
    };

    const paint = () => {
      if (!w || !h) return;
      cut.setTransform(1, 0, 0, 1, 0, 0);
      cut.globalCompositeOperation = "source-over";
      cut.clearRect(0, 0, w, h);
      place(cut);
      cut.lineJoin = "round";
      cut.strokeStyle = "#fff";
      cut.lineWidth = weight;
      along(cut);
      cut.stroke();
      for (const segment of OVER) {
        cut.globalCompositeOperation = "destination-out";
        cut.lineWidth = weight + GAP * 2;
        bridge(segment, 0.4);
        cut.stroke();
        cut.globalCompositeOperation = "source-over";
        cut.lineWidth = weight;
        bridge(segment, 0.46);
        cut.stroke();
      }

      // The filled part of the ribbon, coloured, then the track under the rest.
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, w, h);
      if (shown > 0.002) {
        place(ctx);
        ctx.strokeStyle = "#fff";
        ctx.lineCap = "round";
        ctx.lineWidth = weight * 1.1;
        ctx.setLineDash(shown > 0.995 ? [] : [LENGTH * shown, LENGTH * 2]);
        along(ctx);
        ctx.stroke();
        ctx.setLineDash([]);
        const fill = ctx.createConicGradient(-Math.PI / 2, 0, 0);
        colours.forEach((c, i) => {
          const colour = `rgb(${c.map(Math.round).join(" ")})`;
          fill.addColorStop(i ? i / 4 - 0.07 : 0, colour);
          fill.addColorStop(i / 4 + 0.07, colour);
          if (!i) {
            fill.addColorStop(0.93, colour);
            fill.addColorStop(1, colour);
          }
        });
        ctx.globalCompositeOperation = "source-in";
        ctx.fillStyle = fill;
        ctx.fillRect(-40, -40, 80, 80);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalCompositeOperation = "destination-in";
        ctx.drawImage(weave, 0, 0);
      }
      if (shown <= 0.995) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalCompositeOperation = "destination-over";
        ctx.globalAlpha = 0.22;
        ctx.drawImage(weave, 0, 0);
      }
    };

    /** Moves the fill and the colours towards what is wanted. */
    const ease = (fill: number, tint: number, t?: number) => {
      const { share: target, lit: arm } = want.current;
      shown += (target - shown) * fill;
      if (Math.abs(target - shown) < 0.004) shown = target;
      colours.forEach((c, i) => {
        // With nothing lit, colour passes slowly from arm to arm. It takes about half a minute to go round.
        const wander = t === undefined ? 0 : 0.8 * Math.max(0, Math.cos(t * 0.21 - (i * Math.PI) / 2));
        const much = arm ? Number(ARMS[i] === arm) : wander;
        for (let k = 0; k < 3; k++) c[k] += (PLAIN[k] + (palette[i][k] - PLAIN[k]) * much - c[k]) * tint;
      });
    };

    const step = (now: number) => {
      const dt = Math.min(0.032, (now - (last || now)) / 1000);
      last = now;
      const t = now / 1000;
      const v = speed.current;
      ease(1 - Math.exp(-dt * 1.9), 1 - Math.exp(-dt * 5), t);
      for (let i = 0; i < PATH.length; i += 2) {
        const [x, y] = [PATH[i], PATH[i + 1]];
        let dx = 0.045 * Math.sin(t * 0.8 + y * 1.3) + 0.025 * Math.sin(t * 0.47 + x * 1.7);
        let dy = 0.045 * Math.sin(t * 0.66 + x * 1.2 + 1);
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
        v[i] += ((x + dx - at[i]) * STIFFNESS - v[i] * DRAG) * dt;
        v[i + 1] += ((y + dy - at[i + 1]) * STIFFNESS - v[i + 1] * DRAG) * dt;
        at[i] += v[i] * dt;
        at[i + 1] += v[i + 1] * dt;
      }
      paint();
      frame = requestAnimationFrame(step);
    };

    settle.current = () => {
      ease(1, 1);
      paint();
    };
    const sized = new ResizeObserver(() => {
      const sharp = Math.min(window.devicePixelRatio || 1, 1.5);
      w = el.width = weave.width = Math.round(el.clientWidth * sharp);
      h = el.height = weave.height = Math.round(el.clientHeight * sharp);
      cell = Math.min(w, h) / cells;
      if (still) settle.current?.();
      else paint();
    });
    sized.observe(el);
    const seen = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      last = 0;
      if (entry.isIntersecting && !still) frame = requestAnimationFrame(step);
    });
    seen.observe(el);

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch" || !cell) return;
      const box = el.getBoundingClientRect();
      const sharp = w / (box.width || 1);
      const [x, y] = [((e.clientX - box.left) * sharp - w * cx) / cell, ((e.clientY - box.top) * sharp - h * cy) / cell];
      pointer = { x: x * Math.cos(turn) + y * Math.sin(turn), y: y * Math.cos(turn) - x * Math.sin(turn) };
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      sized.disconnect();
      seen.disconnect();
      window.removeEventListener("pointermove", onMove);
      settle.current = undefined;
    };
  }, [weight, cells, cx, cy, tilt, still]);

  return <canvas ref={canvas} aria-hidden className={cn("block", className)} />;
});

/** A point on one of a path's curves, `t` from 0 to 1. */
function pointOn(p: readonly number[], segment: number, t: number): [number, number] {
  const i = segment * 6;
  const s = 1 - t;
  const [a, b, c, d] = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t];
  return [a * p[i] + b * p[i + 2] + c * p[i + 4] + d * p[i + 6], a * p[i + 1] + b * p[i + 3] + c * p[i + 5] + d * p[i + 7]];
}

const LENGTH = (() => {
  let total = 0;
  let was = pointOn(PATH, 0, 0);
  for (let k = 1; k <= SEGMENTS * 8; k++) {
    const now = pointOn(PATH, Math.floor((k - 1) / 8), ((k - 1) % 8 + 1) / 8);
    total += Math.hypot(now[0] - was[0], now[1] - was[1]);
    was = now;
  }
  return total;
})();
