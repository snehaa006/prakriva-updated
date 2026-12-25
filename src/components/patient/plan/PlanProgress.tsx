// How the last seven days went against the plan.

import { ArcGauge, CapsuleChart, Columns, WeekMeals } from "@/components/charts";
import { Figure, Tile } from "@/components/ui/tile";
import type { DayTracking } from "@/context/DietPlanContext";
import { dayKey, type TodayStats } from "@/lib/dietPlan";
import { weekdayInitial } from "@/lib/lifestyleLog";

const lastSevenDays = () =>
  Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - i));
    return dayKey(date);
  });

export function PlanProgress({
  history,
  today,
}: {
  history: Record<string, DayTracking>;
  today: TodayStats;
}) {
  const week = lastSevenDays().map((key) => ({ key, day: history[key] }));
  const tracked = week.filter((d) => d.day && d.day.total > 0);
  const eaten = tracked.reduce((sum, d) => sum + d.day.eaten, 0);
  const planned = tracked.reduce((sum, d) => sum + d.day.total, 0);
  const energyDays = tracked.filter((d) => d.day.calories > 0);
  const averageEnergy = energyDays.length
    ? Math.round(energyDays.reduce((sum, d) => sum + d.day.calories, 0) / energyDays.length)
    : 0;
  const best = tracked.reduce<(typeof tracked)[number] | null>(
    (top, d) => (!top || d.day.eaten / d.day.total > top.day.eaten / top.day.total ? d : top),
    null,
  );

  return (
    <div className="bento">
      <Tile title="Your week" note="Meals eaten out of meals planned" className="col-span-full xl:col-span-8">
        <WeekMeals
          days={week.map(({ key, day }) => ({
            label: weekdayInitial(key),
            done: day?.eaten ?? 0,
            planned: day?.total ?? 0,
          }))}
        />
      </Tile>
      <Tile tone="leaf" title="Followed" note="Last seven days" className="col-span-full md:col-span-3 xl:col-span-4">
        <ArcGauge value={planned ? eaten / planned : 0} label={`${eaten} of ${planned} planned meals eaten`}>
          <p className="text-figure-sm tabular-nums">{planned ? Math.round((eaten / planned) * 100) : 0}%</p>
          <p className="text-footnote">
            {eaten} of {planned} meals
          </p>
        </ArcGauge>
      </Tile>
      <Tile title="Energy each day" className="col-span-full md:col-span-3 xl:col-span-5">
        <p className="text-title1 tabular-nums">
          {averageEnergy.toLocaleString("en-IN")} <span className="text-subhead">kcal a day on average</span>
        </p>
        <CapsuleChart
          label="Energy eaten each day"
          data={week.map(({ key, day }) => ({
            label: weekdayInitial(key),
            value: day ? day.calories : null,
            text: day ? `${day.calories} kcal` : undefined,
          }))}
        />
      </Tile>
      <Tile title="Today so far" className="col-span-full md:col-span-3 xl:col-span-3">
        <Figure value={`${today.eaten}/${today.total}`} unit="meals" />
        <Columns
          className="mt-0"
          items={[
            { label: "Protein", value: `${today.proteinConsumed}g` },
            { label: "Energy, kcal", value: today.caloriesConsumed.toLocaleString("en-IN") },
          ]}
        />
      </Tile>
      <Tile tone="night" title="Best day" className="col-span-full min-h-56 md:col-span-3 xl:col-span-4">
        {best ? (
          <Figure
            value={new Date(`${best.key}T12:00:00`).toLocaleDateString("en-IN", { weekday: "long" })}
            caption={`${best.day.eaten} of ${best.day.total} meals eaten`}
          />
        ) : (
          <p className="mt-auto text-subhead">Mark a meal as eaten and your week starts to fill in.</p>
        )}
      </Tile>
    </div>
  );
}
