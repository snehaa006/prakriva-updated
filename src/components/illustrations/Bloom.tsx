// The Bloom: one flower per day, one petal per thing to do.
//
// This is Prakriva's progress mark. A day with five meals planned is a flower
// with five petals; a petal fills when its meal is eaten and goes pale when it
// is skipped. The same shape is used large on Today, small in the week strip
// and the doctor's patient list, and empty in loading and empty states, so
// "how is the day going" always looks like the same thing.

import { cn } from "@/lib/utils";

export type PetalState = "open" | "done" | "skipped";

/** A petal standing on the origin and pointing up: 46 units tall. */
export const PETAL_PATH = "M0 0 C -7 -9 -17 -20 -15.5 -33 C -14.3 -42.5 -6 -46 0 -46 C 6 -46 14.3 -42.5 15.5 -33 C 17 -20 7 -9 0 0 Z";

const surfaceFills: Record<PetalState, string> = {
  open: "fill-rose-100 stroke-rose-300 dark:fill-rose-900/40 dark:stroke-rose-700",
  done: "fill-primary stroke-primary",
  skipped: "fill-transparent stroke-border-strong [stroke-dasharray:3_3]",
};

/** Over a photograph the flower turns white, like jasmine at dusk. */
const photoFills: Record<PetalState, string> = {
  open: "fill-white/15 stroke-white/80",
  done: "fill-white stroke-white",
  skipped: "fill-transparent stroke-white/60 [stroke-dasharray:3_3]",
};

export interface BloomProps extends React.SVGProps<SVGSVGElement> {
  /** How many petals, or the state of each one in order from the top. */
  petals: number | PetalState[];
  /** With a numeric `petals`, how many of them are filled. */
  filled?: number;
  /** Petals open one after another, on a loop. */
  loading?: boolean;
  /** What it sits on. Defaults to the page. */
  on?: "surface" | "photo";
  /** Draw the marigold centre. */
  centre?: boolean;
  /** Makes each petal pressable. `index` follows `petals`. */
  onPetalClick?: (index: number) => void;
  /** Accessible name of each petal when they can be pressed. */
  petalLabel?: (index: number) => string;
}

export const Bloom = ({
  petals,
  filled = 0,
  loading = false,
  on = "surface",
  centre = true,
  onPetalClick,
  petalLabel,
  className,
  ...props
}: BloomProps) => {
  const states: PetalState[] = Array.isArray(petals)
    ? petals
    : Array.from({ length: petals }, (_, i) => (i < filled ? "done" : "open"));
  const fills = on === "photo" ? photoFills : surfaceFills;
  const count = Math.max(states.length, 1);
  // Past six petals they would overlap into a blob, so they slim down.
  const width = Math.min(1.08, 6.3 / count);

  return (
    <svg
      viewBox="-52 -52 104 104"
      className={cn("shrink-0 overflow-visible", className)}
      {...props}
    >
      {states.map((state, index) => {
        const pressable = Boolean(onPetalClick);
        return (
          <g key={index} transform={`rotate(${(360 / count) * index})`}>
            <path
              d={PETAL_PATH}
              transform={`translate(0 -5) scale(${width} 1)`}
              strokeWidth={1.6}
              vectorEffect="non-scaling-stroke"
              className={cn(
                "transition-[fill,stroke,opacity] duration-sweep",
                fills[state],
                loading && "animate-petal",
                pressable &&
                  "cursor-pointer outline-none [@media(hover:hover)]:hover:opacity-75 focus-visible:stroke-foreground focus-visible:stroke-[3px]",
              )}
              style={loading ? { animationDelay: `${index * 160}ms` } : undefined}
              {...(pressable
                ? {
                    role: "button",
                    tabIndex: 0,
                    "aria-pressed": state === "done",
                    "aria-label": petalLabel?.(index),
                    onClick: () => onPetalClick?.(index),
                    onKeyDown: (event: React.KeyboardEvent) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        onPetalClick?.(index);
                      }
                    },
                  }
                : {})}
            />
          </g>
        );
      })}
      {centre && <circle r={9} className="fill-marigold" />}
    </svg>
  );
};

export default Bloom;
