import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Loader2, WandSparkles } from "@/components/ui/icons";

import { TrendLine } from "@/components/charts";
import { RichText } from "@/components/chat/RichText";
import { ScreeningExercisePlan } from "@/components/wellness/ExercisePlan";
import { Button } from "@/components/ui/button";
import { ON_PHOTO } from "@/components/ui/page-header";
import { PageHero } from "@/components/ui/page-hero";
import { Tile } from "@/components/ui/tile";
import { RISK_STYLES } from "@/lib/riskLevels";
import { byUrgency, changeSince, MEASURES, readings, scoreHistory, standing, verdict, weeksPregnant } from "@/lib/screeningTrends";
import { cn } from "@/lib/utils";
import { AnalysisUnavailableError, analyseScreenings, isAnalysisEnabled } from "@/services/analysisService";
import type { RiskLevel, StoredScreening } from "@/types/diseaseDetection";
import { RiskBars } from "./RiskBars";

const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
const TRIMESTER: Record<string, string> = { first: "first trimester", second: "second trimester", third: "third trimester" };

const CONDITION_TONE: Record<RiskLevel, string> = {
  low: "bg-tile-leaf text-foreground",
  moderate: "bg-tile-marigold text-foreground",
  high: "bg-red-700 text-white [--track:rgb(255_255_255/.25)]",
};

/** What the chosen condition asks of the clinician, on the photo. */
const NEXT_STEP: Record<RiskLevel, string> = {
  low: "Rescreen at the next visit",
  moderate: "Order follow-up tests",
  high: "Act on this today",
};

const Points = ({ title, items }: { title: string; items: string[] }) =>
  items.length === 0 ? null : (
    <div>
      <h3 className="text-footnote font-bold">{title}</h3>
      <ul className="mt-1.5 space-y-1.5 text-footnote">
        {items.map((item) => (
          <li key={item} className="flex gap-2.5">
            <span aria-hidden className="mt-[0.5em] h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-60" />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );

/**
 * A pregnant patient's screenings: the latest picture as bars of risk,
 * one condition open beside it, then each measurement over time.
 */
export function ScreeningAnalysis({
  patientId,
  name,
  assessment,
  screenings,
}: {
  patientId: string;
  name: string;
  assessment: Record<string, unknown>;
  /** Newest first, as stored. */
  screenings: StoredScreening[];
}) {
  const [viewingId, setViewingId] = useState(screenings[0].id);
  const viewing = screenings.find((s) => s.id === viewingId) ?? screenings[0];
  const conditions = useMemo(() => byUrgency(viewing.result.conditions), [viewing]);
  const [chosen, setChosen] = useState(conditions[0]?.condition ?? "");
  const condition = conditions.find((c) => c.condition === chosen) ?? conditions[0];
  // Scores only up to the screening being looked at, so an older one reads as it did then.
  const upTo = screenings.filter((s) => new Date(s.createdAt) <= new Date(viewing.createdAt));
  const scores = condition ? scoreHistory(upTo, condition.condition) : [];
  const first = [...upTo].reverse().find((s) => s.result.conditions.some((c) => c.condition === condition?.condition));

  const weeks = weeksPregnant(assessment.dueDate);
  const trimester = TRIMESTER[String(viewing.inputs.trimester ?? assessment.pregnancyTrimester ?? "")];
  const stage = [weeks ? `Week ${weeks}` : null, trimester].filter(Boolean).join(", ");
  const measured = MEASURES.map((m) => ({ measure: m, points: readings(screenings, m.key) })).filter((m) => m.points.length > 0);

  const ai = useQuery({ queryKey: ["analysis-enabled"], queryFn: isAnalysisEnabled, staleTime: 5 * 60_000 });
  const [written, setWritten] = useState<{ text?: string; error?: string; busy?: boolean }>({});
  useEffect(() => setWritten({}), [patientId]);
  const write = async () => {
    setWritten({ busy: true });
    try {
      setWritten({ text: await analyseScreenings([...screenings].reverse(), "all recorded screenings") });
    } catch (error) {
      setWritten({
        error:
          error instanceof AnalysisUnavailableError
            ? "The written read isn't available right now. Everything else on this page is unaffected."
            : "That didn't work. Try again in a moment.",
      });
    }
  };

  return (
    <>
      <PageHero
        className="col-span-2 md:col-span-6 xl:col-span-12"
        context={[name, stage].filter(Boolean).join(", ")}
        title={verdict(conditions)}
        titleAs="h2"
        photo="lavender"
        figure={
          condition && {
            value: String(Math.round(condition.score)),
            share: condition.score / 100,
            label: `${condition.label}: ${Math.round(condition.score)} out of 100`,
            unit: (
              <>
                out of 100,
                <br />
                {condition.label.toLowerCase()}
              </>
            ),
          }
        }
        statement={`${screenings[0].id === viewing.id ? "Latest check" : "Check"} on ${day(viewing.createdAt)}, filled in by ${
          viewing.submittedBy === "patient" ? "them" : "a clinician"
        }. Choose a condition below to read it.`}
        breakdown={<RiskBars conditions={conditions} chosen={condition?.condition ?? ""} onChoose={setChosen} className="-mx-3 w-auto" />}
        window={{
          kicker: condition ? `${condition.label}, ${RISK_STYLES[condition.risk_level].label.toLowerCase()}` : "This check",
          title: condition ? NEXT_STEP[condition.risk_level] : "Nothing to act on",
          body: condition?.recommendations[0],
          actions: (
            <Button asChild className={ON_PHOTO.solid}>
              <Link to={`/doctor/recipes?patientId=${patientId}`}>Plan their meals</Link>
            </Button>
          ),
        }}
      />

      {condition && (
        <section className={cn("col-span-2 flex min-w-0 flex-col gap-5 rounded-3xl p-card md:col-span-6 xl:col-span-4", CONDITION_TONE[condition.risk_level])}>
          <header className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-title2">{condition.label}</h2>
              <p className="text-footnote">{RISK_STYLES[condition.risk_level].label}</p>
            </div>
            <p className="shrink-0 text-display-sm tabular-nums leading-none">
              {Math.round(condition.score)}
              <span className="text-title3"> of 100</span>
            </p>
          </header>
          {scores.length > 1 && (
            <div>
              <TrendLine values={scores} label={`${condition.label} score at each check: ${scores.join(", ")}`} minSpan={30} className="h-20" />
              <p className="mt-2 text-footnote font-semibold">{changeSince(scores, first?.createdAt)}</p>
            </div>
          )}
          <Points title="Why" items={condition.reasons.length > 0 ? condition.reasons : ["Nothing in this check points to it."]} />
          <Points title="Next steps" items={condition.recommendations} />
        </section>
      )}

      <div className="col-span-2 grid gap-stack sm:grid-cols-2 md:col-span-6 xl:col-span-8">
      {measured.map(({ measure, points }) => {
        const latest = points[points.length - 1].value;
        const where = standing(measure, latest);
        const off = where === "low" || where === "high";
        return (
          <Tile
            key={measure.key}
            tone={off ? "marigold" : "white"}
            title={measure.label}
            note={`Normal ${measure.normal}`}
            className={cn(measured.length % 2 === 1 && measured.length > 1 ? "last:sm:col-span-2" : "", measured.length === 1 && "sm:col-span-2")}
          >
            <p className="text-title1 tabular-nums">
              {latest}
              {measure.unit && <span className="ml-1 text-subhead">{measure.unit}</span>}
            </p>
            {off && <p className="-mt-3 text-footnote font-semibold">{where === "low" ? "Below the range" : "Above the range"}</p>}
            {points.length > 1 ? (
              <TrendLine
                values={points.map((p) => p.value)}
                label={`${measure.label} at each check: ${points.map((p) => p.value).join(", ")}`}
                band={measure.low !== undefined && measure.high !== undefined ? [measure.low, measure.high] : undefined}
                className="h-16"
              />
            ) : (
              <p className="mt-auto text-footnote opacity-80">Measured once, on {day(points[0].at)}</p>
            )}
          </Tile>
        );
      })}
      {measured.length === 0 && (
        <Tile title="Measurements" className="sm:col-span-2">
          <p className="text-subhead">No lab values or blood pressure are on these checks yet. They appear here once a check includes them.</p>
        </Tile>
      )}
      </div>

      <Tile title="Checks" note={`${screenings.length} so far. Pick one to see it as it was.`} className="col-span-2 md:col-span-6 xl:col-span-4">
        <ul className="-mx-2 space-y-0.5">
          {screenings.map((s) => {
            const on = s.id === viewing.id;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    setViewingId(s.id);
                    setChosen(byUrgency(s.result.conditions)[0]?.condition ?? "");
                  }}
                  className={cn(
                    "flex min-h-12 w-full items-center justify-between gap-3 rounded-2xl px-3 text-left text-subhead transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    on ? "bg-night text-night-foreground" : "hover:bg-secondary",
                  )}
                >
                  <span className="font-semibold">{day(s.createdAt)}</span>
                  <span className="text-footnote">{RISK_STYLES[s.result.overall_risk_level].label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </Tile>

      {ai.data && (
        <Tile tone="night" title="A written read of every check" note="Written by AI from the checks above. The scores don't change." className="col-span-2 md:col-span-6 xl:col-span-12">
          {written.text ? (
            <RichText text={written.text} className="text-subhead" />
          ) : written.error ? (
            <p className="text-subhead">{written.error}</p>
          ) : null}
          <Button className="mt-auto w-fit bg-white text-night hover:bg-rose-100" disabled={written.busy} onClick={() => void write()}>
            {written.busy ? <Loader2 className="animate-spin" /> : <WandSparkles />}
            {written.busy ? "Reading the checks" : written.text ? "Write it again" : "Write it for me"}
          </Button>
        </Tile>
      )}

      <div className="col-span-2 md:col-span-6 xl:col-span-12">
        <ScreeningExercisePlan result={viewing.result} isPregnant audience="clinician" />
      </div>
      <p className="col-span-full px-1 text-caption1 text-foreground-secondary">{viewing.result.disclaimer}</p>
    </>
  );
}
