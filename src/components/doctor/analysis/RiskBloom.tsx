import { PETAL_PATH } from "@/components/illustrations/Bloom";
import { RISK_STYLES } from "@/lib/riskLevels";
import { cn } from "@/lib/utils";
import type { ConditionRisk, RiskLevel } from "@/types/diseaseDetection";

/** On the photograph: a low score is a pale outline, a moderate one marigold, a high one red. */
const FILL: Record<RiskLevel, string> = {
  low: "fill-white/20 stroke-white/80",
  moderate: "fill-marigold stroke-marigold",
  high: "fill-red-500 stroke-red-300",
};
const DOT: Record<RiskLevel, string> = {
  low: "border border-white/80",
  moderate: "bg-marigold",
  high: "bg-red-500",
};

/** A petal's reach for a score, as a share of the full petal. Even a zero shows. */
const reach = (score: number) => 0.38 + 0.62 * Math.min(1, Math.max(0, score) / 100);
const ring = (score: number) => 5 + 46 * reach(score);

/**
 * Every condition the screening looks at, as one flower. A petal's length is
 * its score out of 100, its colour the risk level, and the rings mark 50 and
 * 100. Pressing a petal, or its name in the list, opens that condition.
 */
export function RiskBloom({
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
  const width = Math.min(1.05, 4.8 / Math.max(conditions.length, 1));
  return (
    <div className={cn("flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:justify-between sm:gap-8", className)}>
      <svg viewBox="-56 -56 112 112" className="h-60 w-60 shrink-0 overflow-visible sm:h-72 sm:w-72" aria-hidden>
        {[50, 100].map((score) => (
          <circle key={score} r={ring(score)} fill="none" className="stroke-white/35" strokeWidth={0.6} strokeDasharray="1.5 2.5" />
        ))}
        {conditions.map((c, i) => (
          <g key={c.condition} transform={`rotate(${(360 / conditions.length) * i})`}>
            <path
              d={PETAL_PATH}
              transform={`translate(0 -5) scale(${width} ${reach(c.score)})`}
              vectorEffect="non-scaling-stroke"
              strokeWidth={c.condition === chosen ? 3 : 1.4}
              onClick={() => onChoose(c.condition)}
              className={cn(
                "cursor-pointer transition-[fill,stroke,opacity] duration-quick",
                FILL[c.risk_level],
                c.condition === chosen ? "stroke-white" : "[@media(hover:hover)]:hover:opacity-80",
              )}
            />
          </g>
        ))}
        <circle r={7} className="fill-white" />
      </svg>
      <ul className="grid w-full min-w-0 gap-0.5 sm:w-auto">
        {conditions.map((c) => {
          const on = c.condition === chosen;
          return (
            <li key={c.condition}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => onChoose(c.condition)}
                className={cn(
                  "flex min-h-10 w-full items-center gap-3 rounded-full px-3 text-left text-footnote transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white",
                  on ? "bg-white text-night" : "hover:bg-white/15",
                )}
              >
                <span aria-hidden className={cn("h-3 w-3 shrink-0 rounded-full", DOT[c.risk_level], on && c.risk_level === "low" && "border-night/60")} />
                <span className="min-w-0 flex-1 truncate font-semibold">{c.label}</span>
                <span className="font-bold tabular-nums">{Math.round(c.score)}</span>
                <span className="sr-only">out of 100, {RISK_STYLES[c.risk_level].label.toLowerCase()}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
