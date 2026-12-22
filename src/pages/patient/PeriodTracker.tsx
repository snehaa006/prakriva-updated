// The cycle half of "Cycle and skin". Built around how a PCOS cycle really goes
// (long gaps, missed months, heavy bleeding), so it measures everything against
// this person's own average and never against a textbook 28 days.

import { useState } from "react";
import { CloudOff, Pencil, Plus, Trash2 } from "lucide-react";

import { CapsuleChart, TrendLine } from "@/components/charts";
import { MissedMonthForm, PeriodForm, WeightForm } from "@/components/patient/cycle/CycleForms";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ON_PHOTO } from "@/components/ui/page-header";
import { HeroStats, PageHero } from "@/components/ui/page-hero";
import { EmptyState, LoadingState } from "@/components/ui/state";
import { Figure, Tile } from "@/components/ui/tile";
import { useCycleTracker } from "@/hooks/useCycleTracker";
import { CYCLE_SYMPTOMS, FLOW_LABELS, LONG_CYCLE_DAYS, REGULARITY_LABELS, daysBetween, type PeriodEntry } from "@/lib/cycleTracking";
import { shareOf } from "@/lib/heroFigure";
import { BMI_BAND_LABELS, needsWeightReduction } from "@/lib/weightLog";
import { cn } from "@/lib/utils";

const format = (iso: string, options: Intl.DateTimeFormatOptions) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { ...options, timeZone: "UTC" });
const day = (iso: string) => format(iso, { day: "numeric", month: "long" });
const monthName = (month: string) => format(`${month}-01`, { month: "long", year: "numeric" });
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const symptomLabel = (value: string) => CYCLE_SYMPTOMS.find((s) => s.value === value)?.label ?? value;

type Open = { form: "period"; period?: PeriodEntry } | { form: "missed" } | { form: "weight" } | null;

/** The hero's words: where this person is in their cycle, said plainly. */
const headline = (t: ReturnType<typeof useCycleTracker>): { title: string; detail: string } => {
  const { analysis, isPregnant, today } = t;
  if (isPregnant)
    return {
      title: "Your cycle is resting",
      detail: "Periods stop while you're pregnant, so there's nothing to log. Your history still helps shape your plan.",
    };
  if (analysis.daysSinceLastPeriod === null) return { title: "When did your last period start?", detail: "Log it and your cycle starts taking shape here." };
  if (!analysis.predictedNextStart)
    return { title: "One more to go", detail: "Log your next period and we can start estimating when to expect the one after." };
  const until = daysBetween(today, analysis.predictedNextStart);
  const why = `around ${day(analysis.predictedNextStart)}, going by your ${Math.round(analysis.averageCycleLength ?? 0)}-day average`;
  if (until > 3) return { title: `${until} days to go`, detail: `Your next period should come ${why}.` };
  if (until >= -3) return { title: "Any day now", detail: `Your period is due ${why}.` };
  return { title: `${-until} days late`, detail: `We expected your period ${why}.` };
};

const PeriodTracker = () => {
  const t = useCycleTracker();
  const [open, setOpen] = useState<Open>(null);

  if (t.isLoading) return <LoadingState label="Getting your cycle history" />;

  const { analysis, weight, isPregnant } = t;
  const { title, detail } = headline(t);
  const since = isPregnant ? null : analysis.daysSinceLastPeriod;
  const length = Math.round(analysis.averageCycleLength ?? 28);
  const recent = t.cycles.slice(-8);
  const flags = analysis.flags.filter((flag) => flag.key !== "pregnant");

  // One history, newest first, with the months that had no period in their place.
  const history = [
    ...t.periods.map((period) => ({ at: period.startDate, period, missed: null })),
    ...t.missedMonths.map((missed) => ({ at: `${missed.month}-15`, period: null, missed })),
  ].sort((a, b) => b.at.localeCompare(a.at));

  return (
    <div className="space-y-stack">
      {!t.isSynced && (
        <p className="flex items-start gap-3 rounded-3xl bg-tile-marigold px-card py-4 text-footnote">
          <CloudOff aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
          Saved on this device only. We'll sync it when the connection is back.
        </p>
      )}

      <PageHero
        context="Your cycle"
        title={title}
        titleAs="h2"
        photo="lavender"
        figure={
          since === null
            ? undefined
            : {
                value: String(since + 1),
                share: shareOf(since + 1, length),
                label: `Day ${since + 1} of a cycle that averages ${length} days`,
                unit: (
                  <>
                    days in, of
                    <br />a {length}-day cycle
                  </>
                ),
              }
        }
        statement={detail}
        breakdown={
          <HeroStats
            items={[
              { label: "Cycles last", value: analysis.averageCycleLength ? `${Math.round(analysis.averageCycleLength)} days` : "Not yet" },
              { label: "Periods last", value: analysis.averagePeriodDuration ? `${Math.round(analysis.averagePeriodDuration)} days` : "Not yet" },
              { label: "Pattern", value: analysis.regularity === "insufficient-data" ? "Too early" : REGULARITY_LABELS[analysis.regularity] },
            ]}
          />
        }
        window={{
          kicker: isPregnant ? "While you're pregnant" : analysis.predictedNextStart ? "Next period, about" : "Next period",
          title: isPregnant ? "Nothing to log" : analysis.predictedNextStart ? day(analysis.predictedNextStart) : "Not enough to tell yet",
          body: isPregnant
            ? "Add past periods any time, so your history is complete."
            : analysis.predictedNextStart
              ? `Going by your ${length}-day average.`
              : "Two periods logged is enough to start estimating.",
          actions: (
            <>
              <Button className={ON_PHOTO.solid} onClick={() => setOpen({ form: "period" })}>
                <Plus /> {isPregnant ? "Add a past period" : "Log a period"}
              </Button>
              {!isPregnant && (
                <Button variant="outline" className={ON_PHOTO.ghost} onClick={() => setOpen({ form: "missed" })}>
                  No period this month
                </Button>
              )}
            </>
          ),
        }}
      />

      <div className="bento">
        <Tile
          tone="lilac"
          title="How long each cycle lasted"
          note={recent.length > 0 ? `In days. The line marks ${LONG_CYCLE_DAYS}, where a cycle counts as long.` : undefined}
          className={cn("col-span-full min-h-72", flags.length > 0 ? "xl:col-span-7" : "xl:col-span-8")}
        >
          {recent.length > 0 ? (
            <>
              <CapsuleChart
                showValues
                max={45}
                className="flex-1"
                target={LONG_CYCLE_DAYS}
                label="Days in each of your recent cycles"
                data={recent.map((cycle) => ({
                  label: format(cycle.start, { month: "short" }),
                  value: cycle.length,
                  text: plural(cycle.length, "day"),
                }))}
              />
              <p className="text-footnote">
                {analysis.regularity === "insufficient-data" ? "" : `${REGULARITY_LABELS[analysis.regularity]}. `}
                {Math.round(analysis.averageCycleLength ?? 0)} days on average
                {analysis.cycleSpread ? `, anywhere from ${analysis.shortestCycle} to ${analysis.longestCycle}` : ""}.
              </p>
            </>
          ) : (
            <p className="my-auto max-w-prose text-subhead">Log two periods and the gap between them shows up here.</p>
          )}
        </Tile>

        {flags.length > 0 && (
          <Tile title="What stands out" note="Patterns to talk over with your doctor, not a diagnosis" className="col-span-full xl:col-span-5">
            <ul className="space-y-5">
              {flags.map((flag) => (
                <li key={flag.key} className="flex gap-3">
                  <span
                    aria-hidden
                    className={cn(
                      "mt-1.5 h-3 w-3 shrink-0 rounded-full",
                      flag.severity === "high" ? "bg-red-700" : flag.severity === "moderate" ? "bg-marigold" : "bg-tile-leaf"
                    )}
                  />
                  <div className="min-w-0">
                    <h3 className="text-subhead font-semibold">{flag.label}</h3>
                    <p className="mt-0.5 text-footnote text-foreground-secondary">{flag.detail}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Tile>
        )}

        <Tile
          tone="leaf"
          title="Weight"
          aside={
            <Button size="sm" variant="outline" className="border-transparent bg-white/60 hover:bg-white" onClick={() => setOpen({ form: "weight" })}>
              Log weight
            </Button>
          }
          className={cn("col-span-full", flags.length === 0 ? "xl:col-span-4" : t.symptoms.length > 0 && "xl:col-span-7")}
        >
          {weight.latest ? (
            <>
              {t.weights.length > 1 && (
                <TrendLine
                  values={t.weights.map((w) => w.weightKg)}
                  label={`Weight from ${t.weights[0].weightKg} to ${weight.latest.weightKg} kilos`}
                  className="h-36"
                />
              )}
              <Figure
                value={weight.latest.weightKg}
                unit="kg"
                size="sm"
                caption={[
                  weight.changeKg !== null && weight.earliest
                    ? `${weight.changeKg === 0 ? "No change" : `${weight.changeKg > 0 ? "Up" : "Down"} ${Math.abs(weight.changeKg)} kg`} since ${day(
                        weight.earliest.date
                      )}.`
                    : "Log again in a couple of weeks to see a trend.",
                  weight.band && !isPregnant ? `BMI ${weight.bmi}, ${BMI_BAND_LABELS[weight.band].toLowerCase()}.` : "",
                ].join(" ")}
              />
              <p className="max-w-prose text-footnote">
                {isPregnant
                  ? "Gaining weight is expected now, so this never changes your calorie target. That's for you and your obstetrician."
                  : weight.isRapidGain
                  ? `That's about ${weight.changeKgPerMonth} kg a month. Your next plan will lean lighter, and it's worth mentioning to your doctor.`
                  : needsWeightReduction(weight)
                  ? `Getting to ${weight.fivePercentTargetKg} kg, 5% less, is the change with the best evidence for steadier cycles.`
                  : null}
              </p>
            </>
          ) : (
            <p className="my-auto text-subhead">Nothing logged yet. Once a week is plenty.</p>
          )}
        </Tile>

        {t.symptoms.length > 0 && (
          <Tile
            tone="rose"
            title="How they tend to feel"
            note={`Out of ${plural(t.periods.length, "period")}`}
            className={cn("col-span-full", flags.length > 0 ? "xl:col-span-5" : "xl:col-span-12")}
          >
            <ul className={cn("grid gap-x-10 gap-y-3.5", flags.length === 0 && "md:grid-cols-2")}>
              {t.symptoms.slice(0, 6).map(({ symptom, count }) => (
                <li key={symptom}>
                  <p className="flex justify-between gap-3 text-footnote">
                    <span className="font-semibold">{symptomLabel(symptom)}</span>
                    <span className="tabular-nums">{plural(count, "time")}</span>
                  </p>
                  <span aria-hidden className="mt-1.5 block h-2.5 overflow-hidden rounded-full bg-[var(--track)]">
                    <span className="block h-full rounded-full bg-current" style={{ width: `${(count / t.periods.length) * 100}%` }} />
                  </span>
                </li>
              ))}
            </ul>
          </Tile>
        )}

        <Tile title="Your history" className="col-span-full">
          {history.length === 0 ? (
            <EmptyState
              title="Nothing logged yet"
              description="Start with your last period, even if you only remember roughly when."
              action={<Button onClick={() => setOpen({ form: "period" })}>Log a period</Button>}
            />
          ) : (
            <ul className="-my-2 divide-y divide-border">
              {history.map(({ at, period, missed }) => (
                <li key={at} className="flex items-center gap-2 py-3">
                  <div className="min-w-0 flex-1 md:grid md:grid-cols-[15rem_1fr] md:items-center md:gap-6">
                    <p className="text-subhead font-semibold">
                      {period ? format(period.startDate, { day: "numeric", month: "long", year: "numeric" }) : monthName(missed.month)}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-footnote text-foreground-secondary">
                      {period ? (
                        <>
                          {period.flow && (
                            <Badge
                              variant="outline"
                              className={cn("border-transparent text-foreground", period.flow === "heavy" ? "bg-marigold" : "bg-tile-rose")}
                            >
                              {FLOW_LABELS[period.flow]}
                            </Badge>
                          )}
                          <span>
                            {[
                              period.endDate ? plural(daysBetween(period.startDate, period.endDate) + 1, "day") : "No end date yet",
                              ...period.symptoms.map((s) => symptomLabel(s).toLowerCase()),
                            ].join(", ")}
                            {period.notes && `. ${period.notes}`}
                          </span>
                        </>
                      ) : (
                        `No period${missed.notes ? `. ${missed.notes}` : ""}`
                      )}
                    </div>
                  </div>
                  {period && (
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Change the period from ${day(period.startDate)}`}
                      onClick={() => setOpen({ form: "period", period })}
                    >
                      <Pencil />
                    </Button>
                  )}
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={period ? `Remove the period from ${day(period.startDate)}` : `Remove ${monthName(missed.month)}`}
                    onClick={() => (period ? t.removePeriod(period.id) : t.removeMissedMonth(missed.month))}
                  >
                    <Trash2 />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Tile>
      </div>

      {open?.form === "period" && <PeriodForm today={t.today} period={open.period} onSave={t.logPeriod} onClose={() => setOpen(null)} />}
      {open?.form === "missed" && <MissedMonthForm today={t.today} onSave={t.logMissedMonth} onClose={() => setOpen(null)} />}
      {open?.form === "weight" && <WeightForm today={t.today} onSave={t.logWeight} onClose={() => setOpen(null)} />}
    </div>
  );
};

export default PeriodTracker;
