import { RISK_STYLES } from "@/lib/riskLevels";
import { cn } from "@/lib/utils";
import type { ConditionRisk, RiskLevel } from "@/types/diseaseDetection";

/** The backend's cut-offs (backend/disease_detection/rules.py): moderate from 30, high from 60. */
const MODERATE = 30;
const HIGH = 60;

/** A low score is night, a moderate one marigold, a high one red. The level is also read out. */
const FILL: Record<RiskLevel, string> = {
  low: "bg-night",
  moderate: "bg-marigold",
  high: "bg-red-600",
};

const Bands = () => (
  <span aria-hidden className="absolute inset-0 flex">
    <span className="bg-[hsl(var(--foreground)/0.06)]" style={{ width: `${MODERATE}%` }} />
    <span className="border-x border-[hsl(var(--foreground)/0.18)] bg-[hsl(var(--foreground)/0.1)]" style={{ width: `${HIGH - MODERATE}%` }} />
    <span className="flex-1 bg-[hsl(var(--foreground)/0.14)]" />
  </span>
);

/**
 * Every condition the screening looks at, highest score first, each as a bar
 * across the low, moderate and high bands. Pressing one opens that condition.
 */
export function RiskBars({
  conditions,
  chosen,
  onChoose,
  className,
}: {
  conditions: ConditionRisk[];
  chosen: string;
  onChoose: (condition: string) => void;
  className?: string;
}) {
  const sorted = [...conditions].sort((a, b) => b.score - a.score);
  const columns = "sm:grid-cols-[minmax(0,10rem)_minmax(0,1fr)_2.5rem]";
  return (
    <div className={cn("w-full min-w-0", className)}>
      <div aria-hidden className={cn("mb-1 hidden gap-3 px-3 text-caption1 text-foreground-secondary sm:grid", columns)}>
        <span />
        <span className="relative h-4">
          <span className="absolute left-0">Low</span>
          <span className="absolute" style={{ left: `${MODERATE}%` }}>Moderate</span>
          <span className="absolute" style={{ left: `${HIGH}%` }}>High</span>
        </span>
        <span />
      </div>
      <ul className="grid gap-1">
        {sorted.map((c) => {
          const on = c.condition === chosen;
          const score = Math.round(c.score);
          return (
            <li key={c.condition}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => onChoose(c.condition)}
                className={cn(
                  "grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 rounded-2xl px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  columns,
                  on ? "bg-secondary ring-1 ring-[hsl(var(--foreground)/0.2)]" : "[@media(hover:hover)]:hover:bg-muted",
                )}
              >
                <span className={cn("truncate text-subhead", on ? "font-bold" : "font-semibold")}>{c.label}</span>
                <span className="relative order-last col-span-2 h-2 overflow-hidden rounded-full sm:order-none sm:col-span-1">
                  <Bands />
                  <span
                    className={cn("absolute inset-y-0 left-0 rounded-full transition-[width] duration-sweep ease-ios", FILL[c.risk_level])}
                    style={{ width: `${Math.max(2, Math.min(100, score))}%` }}
                  />
                </span>
                <span className="text-right text-subhead font-bold tabular-nums">
                  {score}
                  <span className="sr-only"> out of 100, {RISK_STYLES[c.risk_level].label.toLowerCase()}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
