// The top of My plan: energy eaten so far today, the next meal on the photo,
// and the day along the bottom. Tapping a meal opens it.

import { DayMeals } from "@/components/patient/DayMeals";
import { Button } from "@/components/ui/button";
import { ON_PHOTO } from "@/components/ui/page-header";
import { PageHero } from "@/components/ui/page-hero";
import { shortTime } from "@/lib/dayCopy";
import type { TodayStats, TrackedMeal } from "@/lib/dietPlan";
import { shareOf } from "@/lib/heroFigure";

const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];
const word = (n: number) => WORDS[n] ?? String(n);

const headline = ({ total, eaten, pending }: TodayStats) => {
  if (total === 0) return "A quiet day";
  if (pending === 0) return eaten === total ? "Every meal eaten" : "That's the day done";
  if (eaten === 0) return `${word(pending)} meal${pending === 1 ? "" : "s"} to look forward to`;
  return `${word(eaten)} eaten, ${word(pending).toLowerCase()} to go`;
};

export function PlanHero({
  meals,
  stats,
  plan,
  onOpen,
}: {
  meals: TrackedMeal[];
  stats: TodayStats;
  /** Whose plan this is, as a sentence. */
  plan: string;
  onOpen: (mealId: string) => void;
}) {
  const next = meals.find((meal) => meal.status === "pending");
  const proteinPlanned = Math.round(meals.reduce((sum, meal) => sum + meal.protein, 0));
  const kcal = Math.round(stats.caloriesConsumed);
  const total = Math.round(stats.totalCalories);

  return (
    <PageHero
      aria-label="Today"
      context={plan}
      title={headline(stats)}
      titleAs="h2"
      breakdownFromTablet
      photo="meadow"
      figure={
        meals.length > 0
          ? {
              value: kcal.toLocaleString("en-IN"),
              share: shareOf(kcal, total),
              label: `${kcal} of ${total} kcal eaten today`,
              unit: (
                <>
                  of {total.toLocaleString("en-IN")} kcal
                  <br />
                  eaten today
                </>
              ),
            }
          : undefined
      }
      statement={
        meals.length > 0
          ? `${stats.eaten} of ${stats.total} meals eaten, and ${Math.round(stats.proteinConsumed)} of ${proteinPlanned} g protein.`
          : "Nothing is planned for today."
      }
      breakdown={
        meals.length > 0 && (
          <DayMeals meals={meals} nextId={next?.id} onPress={(meal) => onOpen(meal.id)} pressLabel={() => "Press to open the meal."} />
        )
      }
      window={
        next
          ? {
              kicker: `Up next, ${shortTime(next.time)}`,
              title: next.name,
              body: `${Math.round(next.calories)} kcal, ${Math.round(next.protein)}g protein`,
              actions: (
                <Button className={ON_PHOTO.solid} onClick={() => onOpen(next.id)}>
                  Open the meal
                </Button>
              ),
            }
          : { kicker: "Today", title: meals.length > 0 ? "Every meal is logged" : "A quiet day" }
      }
    />
  );
}
