import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { LoadingState } from "@/components/ui/state";
import { Tile } from "@/components/ui/tile";
import { ACNE_SEVERITY_LABELS, ACNE_TREND_LABELS } from "@/lib/acneGuidance";
import { REGULARITY_LABELS } from "@/lib/cycleTracking";
import { BMI_BAND_LABELS, TREND_LABELS } from "@/lib/weightLog";
import type { PcosAnalysis } from "@/services/pcosAnalysisService";

const date = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
const SPAN = "col-span-2 md:col-span-3 xl:col-span-4";

/** What a PCOD/PCOS patient's own logs say, and what that changes in their plan. */
export function LogAnalysis({
  patientId,
  analysis,
  loading,
  pregnant,
}: {
  patientId: string;
  analysis?: PcosAnalysis;
  loading: boolean;
  pregnant: boolean;
}) {
  if (loading) return <LoadingState label="Reading their logs" className="col-span-full" />;
  if (!analysis)
    return (
      <Tile title="Cycle, weight and movement" className="col-span-full">
        <p className="text-subhead">Their logs didn't load. Check your connection and try again.</p>
      </Tile>
    );
  const { cycles, weight, activity, acne, insight } = analysis;
  return (
    <>
      <Tile tone="lilac" title="Cycles" note={REGULARITY_LABELS[cycles.regularity]} className={SPAN}>
        {cycles.averageCycleLength ? (
          <p className="text-display-sm tabular-nums leading-none">
            {Math.round(cycles.averageCycleLength)}
            <span className="ml-1.5 text-subhead">days on average</span>
          </p>
        ) : (
          <p className="text-subhead">Not enough periods logged to measure a cycle.</p>
        )}
        <p className="mt-auto text-footnote">
          {cycles.shortestCycle !== null && `Shortest ${cycles.shortestCycle} days, longest ${cycles.longestCycle}. `}
          {pregnant
            ? "Periods stop in pregnancy, so this is the pattern from before it."
            : cycles.lastPeriodStart
              ? `Last period started ${date(cycles.lastPeriodStart)}.`
              : ""}
        </p>
      </Tile>

      <Tile title="Weight" note={TREND_LABELS[weight.trend]} className={SPAN}>
        {weight.latest ? (
          <p className="text-display-sm tabular-nums leading-none">
            {weight.latest.weightKg}
            <span className="ml-1.5 text-subhead">kg</span>
          </p>
        ) : (
          <p className="text-subhead">No weight logged yet.</p>
        )}
        <p className="mt-auto text-footnote">
          {[
            weight.bmi && weight.band ? `BMI ${weight.bmi}, ${BMI_BAND_LABELS[weight.band].toLowerCase()}` : null,
            weight.changeKg !== null && weight.changeKg !== 0 ? `${weight.changeKg > 0 ? "up" : "down"} ${Math.abs(weight.changeKg)} kg over the logs` : null,
          ]
            .filter(Boolean)
            .join(", ")}
        </p>
      </Tile>

      <Tile tone="leaf" title="Movement" note={`${activity.activeDaysPerWeek} active ${activity.activeDaysPerWeek === 1 ? "day" : "days"} last week`} className={SPAN}>
        <p className="text-display-sm tabular-nums leading-none">
          {activity.avgMinutesPerDay}
          <span className="ml-1.5 text-subhead">minutes a day</span>
        </p>
      </Tile>

      <Tile
        title="What this changes in their plan"
        note={insight.hasEnoughData ? insight.summary : undefined}
        className={acne ? "col-span-2 md:col-span-6 xl:col-span-8" : "col-span-2 md:col-span-6 xl:col-span-12"}
      >
        {insight.hasEnoughData ? (
          <ul className="grid gap-x-8 gap-y-4 lg:grid-cols-2">
            {insight.drivers.map((driver) => (
              <li key={driver.key}>
                <h3 className="text-subhead font-bold">{driver.label}</h3>
                <p className="mt-0.5 text-footnote text-foreground-secondary">{driver.detail}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-subhead">{insight.summary}</p>
        )}
        {insight.gaps.length > 0 && (
          <ul className="space-y-1 rounded-2xl bg-secondary px-4 py-3 text-footnote">
            {insight.gaps.map((gap) => (
              <li key={gap}>{gap}</li>
            ))}
          </ul>
        )}
        <Button asChild variant="secondary" className="mt-auto w-fit">
          <Link to={`/doctor/recipes?patientId=${patientId}`}>Plan their meals</Link>
        </Button>
      </Tile>

      {acne && (
        <Tile tone="rose" title="Skin" note={ACNE_TREND_LABELS[acne.trend]} className="col-span-2 md:col-span-6 xl:col-span-4">
          <p className="text-title1">{acne.severity ? ACNE_SEVERITY_LABELS[acne.severity] : "Nothing logged"}</p>
          <p className="mt-auto text-footnote">
            {acne.isHormonalPattern
              ? "Mostly along the jaw, chin and neck, the pattern that follows hormones."
              : acne.persistentRegions.length > 0
                ? `Mostly on the ${acne.persistentRegions.join(", ")}.`
                : `${acne.entryCount} ${acne.entryCount === 1 ? "entry" : "entries"} logged.`}
          </p>
        </Tile>
      )}
    </>
  );
}
