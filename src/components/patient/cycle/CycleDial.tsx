import { PETAL_PATH } from "@/components/illustrations/Bloom";
import { cn } from "@/lib/utils";

export interface CycleDialProps {
  /** Days in this person's own average cycle, not a textbook 28. */
  length: number;
  /** Today's place in the cycle, counting from 1. Null leaves the ring open. */
  day: number | null;
  /** How many days the last period lasted. */
  bleeding?: number;
  label: string;
  children?: React.ReactNode;
  className?: string;
}

/** A cycle as a flower: one petal a day, filling round from the top. */
export function CycleDial({ length, day, bleeding = 0, label, children, className }: CycleDialProps) {
  const count = Math.min(70, Math.max(21, Math.round(length)));
  const today = day === null ? -1 : Math.min(day, count) - 1;
  const width = Math.min(0.5, (2 * Math.PI * 84) / count / 36);
  return (
    <div role="img" aria-label={label} className={cn("relative mx-auto aspect-square w-full max-w-72", className)}>
      <svg viewBox="-110 -110 220 220" aria-hidden className="block h-full w-full overflow-visible">
        {Array.from({ length: count }, (_, i) => (
          <path
            key={i}
            d={PETAL_PATH}
            transform={`rotate(${(i / count) * 360}) translate(0 -66) scale(${width} ${i === today ? 0.95 : 0.78})`}
            vectorEffect="non-scaling-stroke"
            strokeWidth={1}
            className={cn(
              i === today
                ? "fill-marigold stroke-marigold"
                : i < today
                  ? i < bleeding
                    ? "fill-tile-rose stroke-tile-rose"
                    : "fill-white stroke-white"
                  : "fill-white/10 stroke-white/60",
            )}
          />
        ))}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}
