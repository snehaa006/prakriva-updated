// How each condition's risk score has moved, one small chart per condition.
// Shared by the doctor's Patient analysis and the patient's own past checks.

import { useMemo } from "react";

import { TrendLine } from "@/components/charts";
import { Tile } from "@/components/ui/tile";
import { RISK_STYLES } from "@/lib/riskLevels";
import { cn } from "@/lib/utils";
import type { StoredScreening } from "@/types/diseaseDetection";

export interface RiskScoreTrendProps {
  /** Screenings for one patient, in any order. */
  screenings: StoredScreening[];
  /** How the active date range reads in a sentence, e.g. "the last 30 days". */
  rangeLabel: string;
}

const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

/** Renders nothing with fewer than two checks: one point has no trend. */
export const RiskScoreTrend = ({ screenings, rangeLabel }: RiskScoreTrendProps) => {
  const sorted = useMemo(
    () => [...screenings].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()),
    [screenings],
  );
  const latest = sorted[sorted.length - 1];
  if (!latest || sorted.length < 2) return null;

  // The latest check decides which conditions show, so one that has been
  // dropped from newer panels doesn't linger.
  const series = latest.result.conditions.map((condition) => ({
    ...condition,
    scores: sorted
      .map((s) => s.result.conditions.find((c) => c.condition === condition.condition)?.score)
      .filter((score): score is number => typeof score === "number"),
  }));

  return (
    <Tile title="Risk score trend" note={`Scores out of 100 over ${rangeLabel}. Lower is better.`}>
      <ul className="grid gap-x-8 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
        {series.map((condition) => {
          const change = Math.round(condition.scores[condition.scores.length - 1] - condition.scores[0]);
          return (
            <li key={condition.condition} className="flex min-w-0 flex-col gap-2">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="text-subhead font-semibold">{condition.label}</h3>
                <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-caption1 font-bold tabular-nums", RISK_STYLES[condition.risk_level].badge)}>
                  {Math.round(condition.score)}%
                </span>
              </div>
              <TrendLine
                values={condition.scores}
                minSpan={60}
                label={`${condition.label}: ${condition.scores.join(", ")}`}
                className="h-24 text-primary"
              />
              <p className="flex justify-between text-caption1 text-foreground-secondary">
                <span>{day(sorted[0].createdAt)}</span>
                <span>{change === 0 ? "No change" : change < 0 ? `Down ${-change}` : `Up ${change}`}</span>
                <span>{day(latest.createdAt)}</span>
              </p>
            </li>
          );
        })}
      </ul>
    </Tile>
  );
};
