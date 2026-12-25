// The top of Today: how many of the day's meals are eaten, the one to eat
// next, and the whole day along the bottom. Tapping a meal there ticks it off.

import { Check } from "@/components/ui/icons";

import { DayMeals } from "@/components/patient/DayMeals";
import { Button } from "@/components/ui/button";
import { ON_PHOTO } from "@/components/ui/page-header";
import { PageHero } from "@/components/ui/page-hero";
import { greeting, nextMealLine, shortTime } from "@/lib/dayCopy";
import type { MealStatus, TodayStats, TrackedMeal } from "@/lib/dietPlan";
import { shareOf } from "@/lib/heroFigure";

export interface TodayHeroProps {
  firstName: string;
  /** The date and stage, e.g. "Tuesday 22 December. Week 22". */
  context: string;
  meals: TrackedMeal[];
  stats: TodayStats;
  onStatus: (mealId: string, status: MealStatus) => void;
  /** Where to go when there's nothing to log. */
  planAction: { label: string; onClick: () => void };
}

export function TodayHero({ firstName, context, meals, stats, onStatus, planAction }: TodayHeroProps) {
  const next = meals.find((meal) => meal.status === "pending");
  const title = `${greeting()}, ${firstName}`;

  if (meals.length === 0)
    return (
      <PageHero
        className="col-span-full"
        context={context}
        title={title}
        photo="meadow"
        statement="Choose a plan and the day's meals appear here, ready to tick off as you eat."
        window={{
          kicker: "Start here",
          title: "Choose what you'll eat this week",
          actions: (
            <Button className={ON_PHOTO.solid} onClick={planAction.onClick}>
              {planAction.label}
            </Button>
          ),
        }}
      />
    );

  return (
    <PageHero
      className="col-span-full max-sm:-order-2"
      breakdownFromTablet
      context={context}
      title={title}
      photo="meadow"
      figure={{
        value: String(stats.eaten),
        share: shareOf(stats.eaten, stats.total),
        label: `${stats.eaten} of ${stats.total} meals eaten today`,
        unit: (
          <>
            of {stats.total} meals
            <br />
            eaten today
          </>
        ),
      }}
      statement={next ? nextMealLine(next.type) : stats.skipped === 0 ? "Every meal is eaten. See you tomorrow." : "Every meal is logged. See you tomorrow."}
      breakdown={
        <DayMeals
          meals={meals}
          nextId={next?.id}
          onPress={(meal) => onStatus(meal.id, meal.status === "eaten" ? "pending" : "eaten")}
          pressLabel={(meal) => (meal.status === "eaten" ? "Press to mark it not eaten." : "Press to mark it eaten.")}
        />
      }
      window={
        next
          ? {
              kicker: `Up next, ${shortTime(next.time)}`,
              title: next.name,
              body: `${Math.round(next.calories)} kcal, ${Math.round(next.protein)}g protein`,
              actions: (
                <>
                  <Button className={ON_PHOTO.solid} onClick={() => onStatus(next.id, "eaten")}>
                    <Check /> Mark as eaten
                  </Button>
                  <Button variant="outline" className={ON_PHOTO.ghost} onClick={() => onStatus(next.id, "skipped")}>
                    Skip
                  </Button>
                </>
              ),
            }
          : {
              kicker: "That's the day",
              title: "All your meals are logged",
              actions: (
                <Button className={ON_PHOTO.solid} onClick={planAction.onClick}>
                  {planAction.label}
                </Button>
              ),
            }
      }
    />
  );
}
