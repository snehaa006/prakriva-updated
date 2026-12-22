// Lifestyle: water, sleep and movement for today, with the fortnight behind it.
//
// One daily check-in on one page. The three things logged by hand come first,
// each in its own tile with its week underneath; food is read from the meals
// already ticked off on Today and My plan, so nothing is entered twice.

import { CloudOff, Minus, Plus } from "lucide-react";

import { ArcGauge, CapsuleChart, TrendLine } from "@/components/charts";
import { Button } from "@/components/ui/button";
import { ON_PHOTO } from "@/components/ui/page-header";
import { HeroStats, PageHero } from "@/components/ui/page-hero";
import { Slider } from "@/components/ui/slider";
import { LoadingState } from "@/components/ui/state";
import { Figure, Tile } from "@/components/ui/tile";
import { ExerciseAvoidList, ExerciseSuggestions } from "@/components/wellness/ExercisePlan";
import { useLifestyleTracker } from "@/hooks/useLifestyleTracker";
import { DEMO_DAYS } from "@/lib/demoLifestyleData";
import { EXERCISE_DISCLAIMER } from "@/lib/exerciseRecommendations";
import { formatHours, totalActivityMinutes, weekdayInitial, type SleepQuality } from "@/lib/lifestyleLog";
import { cn } from "@/lib/utils";

const SLEEP_QUALITIES: { value: SleepQuality; label: string }[] = [
  { value: "deep", label: "Deep" },
  { value: "disturbed", label: "Broken" },
  { value: "insufficient", label: "Too short" },
];

/** Minutes of movement that complete the day. */
const MOVE_TARGET = 30;

const headline = (done: number, started: boolean) =>
  done === 3 ? "All three done" : done === 2 ? "Two done, one to go" : done === 1 ? "One of three done" : started ? "Off to a start" : "A fresh day";

const days = (count: number) => `${count} day${count === 1 ? "" : "s"}`;

/** Glasses to tap. Tapping the last full one empties it again. */
function Glasses({ count, goal, onChange }: { count: number; goal: number; onChange: (count: number) => void }) {
  const shown = Math.max(goal, count);
  // One row while they fit a thumb, then two.
  const columns = shown <= 9 ? shown : Math.ceil(shown / 2);
  return (
    <div
      className="grid flex-1 gap-1.5 sm:gap-2.5"
      style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
    >
      {Array.from({ length: shown }, (_, i) => {
        const full = i < count;
        return (
          <button
            key={i}
            type="button"
            aria-label={full ? `Glass ${i + 1}, drunk` : `Glass ${i + 1}, empty`}
            aria-pressed={full}
            onClick={() => onChange(count === i + 1 ? i : i + 1)}
            className="press group relative min-h-20 overflow-hidden rounded-b-[1.1rem] rounded-t-md sm:min-h-24 bg-[var(--track)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span
              aria-hidden
              className={cn(
                "absolute inset-x-0 bottom-0 bg-vata transition-[height] duration-sweep ease-ios",
                full ? "h-[80%]" : "h-0",
              )}
            />
          </button>
        );
      })}
    </div>
  );
}

const LifestyleTracker = () => {
  const t = useLifestyleTracker();
  if (t.isFirstLoad) return <LoadingState label="Getting your days" />;

  const { log, minutes, waterGoal, hydrationMet, adherence: food } = t.today;
  const exerciseTarget = t.recommendation.exercises.reduce((sum, e) => sum + e.minutes, 0);
  const eaten = food?.caloriesConsumed ?? 0;
  const meters = [
    { id: "water", label: "Water", value: log.waterGlasses / waterGoal, text: `${log.waterGlasses} of ${waterGoal}` },
    { id: "sleep", label: "Sleep", value: (log.sleepHours ?? 0) / 7, text: log.sleepHours === null ? "Not yet" : formatHours(log.sleepHours) },
    { id: "movement", label: "Movement", value: minutes / MOVE_TARGET, text: `${minutes} min` },
  ];
  const done = meters.filter((meter) => meter.value >= 1).length;
  const nextUp = meters.find((meter) => meter.value < 1);
  const sleepHours = t.fortnight
    .map((date) => t.logByDate.get(date)?.sleepHours)
    .filter((hours): hours is number => typeof hours === "number" && hours > 0);

  return (
    <div className="page">
      <PageHero
        context={new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}
        title="Lifestyle"
        photo="lavender"
        figure={{
          value: String(done),
          share: done / 3,
          label: `${done} of 3 done today`,
          unit: (
            <>
              of 3 done
              <br />
              today
            </>
          ),
        }}
        statement={
          t.streaks.activity > 1 ? `You've moved ${t.streaks.activity} days in a row.` : "Water, sleep and movement. A minute a day is enough."
        }
        breakdown={<HeroStats items={meters.map((meter) => ({ label: meter.label, value: meter.text, share: meter.value }))} />}
        window={{
          kicker: nextUp ? "Still to do" : "All done",
          title: headline(done, meters.some((meter) => meter.value > 0)),
          body: nextUp ? `${nextUp.label} is still to do.` : "That's everything for today.",
          actions: nextUp && (
            <Button asChild className={ON_PHOTO.solid}>
              <a href={`#${nextUp.id}`}>Log {nextUp.label.toLowerCase()}</a>
            </Button>
          ),
        }}
      />

      {!t.isSynced && !t.demo.on && (
        <p className="flex items-center gap-3 rounded-2xl bg-tile-marigold px-5 py-3.5 text-footnote">
          <CloudOff aria-hidden className="h-5 w-5 shrink-0" />
          Saved on this device only. It will sync when the connection is back.
        </p>
      )}
      {t.demo.on && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-tile-marigold px-5 py-3">
          <p className="text-footnote">
            <strong>Showing {DEMO_DAYS} days of sample logs.</strong> None of it is saved, and your own logs are untouched.
          </p>
          <Button size="sm" variant="secondary" className="bg-white/60" onClick={t.demo.clear}>
            Back to my logs
          </Button>
        </div>
      )}

      <div className="bento">
        <Tile
          tone="lilac"
          title="Water"
          id="water"
          note={hydrationMet ? "That's today's target met" : `${waterGoal - log.waterGlasses} more to reach today's target`}
          className="col-span-full xl:col-span-7"
        >
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
            <Figure value={log.waterGlasses} unit={`of ${waterGoal} glasses`} className="mt-0" />
            <div className="flex gap-2">
              <Button
                size="icon"
                variant="secondary"
                className="bg-white/60"
                aria-label="Remove a glass"
                disabled={log.waterGlasses === 0}
                onClick={() => t.setWater(log.waterGlasses - 1)}
              >
                <Minus />
              </Button>
              <Button disabled={log.waterGlasses >= 20} onClick={() => t.setWater(log.waterGlasses + 1)}>
                <Plus /> Add a glass
              </Button>
            </div>
          </div>
          <Glasses count={log.waterGlasses} goal={waterGoal} onChange={t.setWater} />
          <div className="mt-auto flex flex-wrap items-center justify-between gap-x-6 gap-y-2 pt-2 text-footnote">
            <span>
              On target {days(t.streaks.hydration)} in a row, {t.averages.avgWaterGlasses} glasses a day this week
            </span>
            <span className="-my-2 flex items-center gap-1">
              Daily target
              <Button size="icon" variant="ghost" aria-label="Lower the daily target" disabled={waterGoal <= 1} onClick={() => t.setWaterGoal(waterGoal - 1)}>
                <Minus />
              </Button>
              <span className="w-5 text-center font-bold tabular-nums">{waterGoal}</span>
              <Button size="icon" variant="ghost" aria-label="Raise the daily target" disabled={waterGoal >= 20} onClick={() => t.setWaterGoal(waterGoal + 1)}>
                <Plus />
              </Button>
            </span>
          </div>
        </Tile>

        <Tile tone="night" title="Sleep" note="Last night" id="sleep" className="col-span-full scroll-mt-4 xl:col-span-5">
          <Figure
            className="mt-0"
            value={log.sleepHours === null ? "Not logged" : formatHours(log.sleepHours)}
            size={log.sleepHours === null ? "sm" : "lg"}
          />
          <div>
            <Slider
              aria-label="Hours slept"
              min={0}
              max={12}
              step={0.5}
              value={[log.sleepHours ?? 7]}
              onValueChange={([hours]) => t.setSleep(hours)}
            />
            <p className="mt-2 flex justify-between text-caption1 text-night-muted">
              <span>None</span>
              <span>12 hours</span>
            </p>
          </div>
          <div role="group" aria-label="How it was" className="flex flex-wrap gap-1.5">
            {SLEEP_QUALITIES.map((quality) => (
              <button
                key={quality.value}
                type="button"
                aria-pressed={log.sleepQuality === quality.value}
                onClick={() => t.setQuality(quality.value)}
                className={cn(
                  "press min-h-11 rounded-full px-4 text-footnote font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white",
                  log.sleepQuality === quality.value ? "bg-white text-night" : "bg-white/15",
                )}
              >
                {quality.label}
              </button>
            ))}
          </div>
          <CapsuleChart
            label="Hours slept each night this week"
            max={10}
            data={t.week.map((date) => {
              const hours = t.logByDate.get(date)?.sleepHours ?? null;
              return { label: weekdayInitial(date), value: hours, text: hours === null ? undefined : formatHours(hours) };
            })}
          />
        </Tile>

        <Tile
          tone="leaf"
          title="Movement"
          id="movement"
          note={
            t.recommendation.isGeneral
              ? "A balanced week to start with"
              : `Chosen for ${t.recommendation.plans.map((plan) => plan.label).join(" and ")}`
          }
          className="col-span-full"
        >
          <div className="grid gap-x-10 gap-y-6 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:items-end">
            <Figure
              className="mt-0"
              value={minutes}
              unit="min today"
              caption={
                minutes === 0 && t.streaks.activity > 0
                  ? `Any movement keeps your ${t.streaks.activity}-day streak going`
                  : `Suggested ${exerciseTarget} min. Your best streak is ${days(t.streaks.bestActivity)}.`
              }
            />
            <CapsuleChart
              label="Minutes moved each day for two weeks"
              data={t.fortnight.map((date) => {
                const moved = totalActivityMinutes(t.logByDate.get(date));
                return { label: weekdayInitial(date), value: moved, text: `${moved} minutes` };
              })}
            />
          </div>
          <ExerciseSuggestions
            recommendation={t.recommendation}
            isDone={(exercise) => (log.activityMinutes[exercise.id] ?? 0) >= exercise.minutes}
            renderAction={(exercise) => {
              const logged = log.activityMinutes[exercise.id] ?? 0;
              return (
                <div className="flex items-center gap-1 rounded-full bg-secondary p-0.5">
                  <Button
                    size="icon"
                    variant="ghost"
                    disabled={logged === 0}
                    aria-label={`Take off 5 minutes of ${exercise.name}`}
                    onClick={() => t.adjustExercise(exercise.id, -5)}
                  >
                    <Minus />
                  </Button>
                  <span className="w-14 text-center text-footnote font-bold tabular-nums">{logged} min</span>
                  <Button
                    size="icon"
                    aria-label={`Add 5 minutes of ${exercise.name}`}
                    onClick={() => t.adjustExercise(exercise.id, 5)}
                  >
                    <Plus />
                  </Button>
                </div>
              );
            }}
          />
          <p className="text-caption1">{EXERCISE_DISCLAIMER.patient}</p>
        </Tile>

        <ExerciseAvoidList items={t.recommendation.avoid} className="col-span-full" />

        <Tile
          title="Energy eaten today"
          note={`Your range is ${t.calorieTarget.min.toLocaleString("en-IN")} to ${t.calorieTarget.max.toLocaleString("en-IN")} kcal`}
          className="col-span-full md:col-span-3 xl:col-span-4"
        >
          <ArcGauge value={eaten / t.calorieTarget.min} label={`${eaten} of at least ${t.calorieTarget.min} kcal eaten`}>
            <p className="text-figure-sm tabular-nums">{eaten.toLocaleString("en-IN")}</p>
            <p className="text-footnote">
              {food?.overTarget ? "over your range" : food?.nutritionComplete ? "in your range" : "kcal so far"}
            </p>
          </ArcGauge>
        </Tile>

        <Tile
          tone="rose"
          title="Plan followed"
          note={food?.hasPlan ? `${food.mealsEaten} of ${food.mealsPlanned} meals today` : "No plan for today"}
          to="/patient/plans"
          className="col-span-full md:col-span-3 xl:col-span-4"
        >
          <CapsuleChart
            label="Share of planned meals eaten each day"
            max={100}
            data={t.adherence.map((day) => ({
              label: weekdayInitial(day.date),
              value: day.hasPlan ? day.planCompletionPct : null,
              text: `${day.planCompletionPct}%`,
            }))}
          />
        </Tile>

        <Tile title="Sleep over two weeks" note="The band is seven to nine hours" className="col-span-full xl:col-span-4">
          {sleepHours.length > 1 ? (
            <TrendLine values={sleepHours} band={[7, 9]} label={`Hours slept over the last ${sleepHours.length} logged nights`} className="text-primary" />
          ) : (
            <p className="mt-auto text-subhead text-foreground-secondary">Log two nights and the line starts here.</p>
          )}
        </Tile>
      </div>

      {t.demo.available && !t.demo.on && t.logByDate.size < 3 && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
          <p className="text-footnote text-foreground-secondary">Want to see this page with a month of logs in it?</p>
          <Button size="sm" variant="outline" onClick={t.demo.load}>
            Show sample logs
          </Button>
        </div>
      )}
    </div>
  );
};

export default LifestyleTracker;
