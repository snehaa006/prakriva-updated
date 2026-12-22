// The garden window: the top of Today.
//
// The flower is the day. Each petal is one of today's meals, in order from the
// top, with its name and time beside it, and pressing a petal marks that meal
// eaten. On a phone the labels would collide, so the flower stands alone and
// the meals are listed under the tiles.

import { Bloom, type PetalState } from "@/components/illustrations/Bloom";
import type { MealStatus, TodayStats, TrackedMeal } from "@/lib/dietPlan";
import { cn } from "@/lib/utils";

const PETAL: Record<MealStatus, PetalState> = { eaten: "done", skipped: "skipped", pending: "open" };

const greeting = (hour = new Date().getHours()): string =>
  hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

const summary = (stats: TodayStats): string => {
  const left = stats.total - stats.eaten - stats.skipped;
  if (stats.total === 0) return "Follow a plan and its meals bloom here, one petal each.";
  if (left > 0) return `${left} of ${stats.total} meals left to bloom today.`;
  return stats.skipped === 0
    ? "Every meal eaten. Full bloom."
    : `All logged: ${stats.eaten} eaten, ${stats.skipped} skipped.`;
};

/** Where a petal's label sits, as a share of the square the flower is in. */
const labelSpot = (index: number, count: number): React.CSSProperties => {
  const angle = (index / count) * 2 * Math.PI - Math.PI / 2;
  return {
    left: `${50 + 42 * Math.cos(angle)}%`,
    top: `${50 + 42 * Math.sin(angle)}%`,
  };
};

/** "Khichdi with Ghee and Steamed Vegetables" is too long to hang on a petal. */
const shortName = (name: string): string => name.split(/ with | and |,|\(/i)[0].trim();

export interface DayWindowProps {
  firstName: string;
  stage: string;
  meals: TrackedMeal[];
  stats: TodayStats;
  onStatus: (mealId: string, status: MealStatus) => void;
  className?: string;
}

export function DayWindow({ firstName, stage, meals, stats, onStatus, className }: DayWindowProps) {
  return (
    <section
      className={cn(
        "relative isolate flex flex-col overflow-hidden rounded-3xl bg-night p-5 text-white sm:p-7",
        className,
      )}
    >
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-cover bg-center"
        style={{ backgroundImage: "url('/photos/meadow.webp')" }}
      />
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-b from-night/45 via-night/10 to-night/45" />

      <div>
        <h1 className="font-airy text-display-md text-balance">
          {greeting()}, {firstName}
        </h1>
        <p className="mt-2 text-subhead text-white/95">
          {stage}. {summary(stats)}
        </p>
      </div>

      {/* A square, so the labels can be placed round the flower in per cent. */}
      <div className="relative m-auto mt-4 flex aspect-square w-full max-w-[16rem] items-center justify-center sm:max-w-[27rem]">
        <Bloom
          on="photo"
          petals={meals.length > 0 ? meals.map((meal) => PETAL[meal.status]) : 5}
          className="h-full w-full sm:h-[62%] sm:w-[62%]"
          {...(meals.length > 0
            ? {
                role: "group",
                "aria-label": "Today's meals. Press a petal to mark a meal eaten.",
                petalLabel: (i: number) => `${meals[i].name}, ${meals[i].time}`,
                onPetalClick: (i: number) =>
                  onStatus(meals[i].id, meals[i].status === "eaten" ? "pending" : "eaten"),
              }
            : { "aria-hidden": true })}
        />
        {meals.length <= 7 &&
          meals.map((meal, i) => (
            <p
              key={meal.id}
              aria-hidden
              className="pointer-events-none absolute hidden w-32 -translate-x-1/2 -translate-y-1/2 text-center text-footnote font-semibold leading-tight drop-shadow-[0_1px_6px_rgba(40,10,28,.6)] sm:block"
              style={labelSpot(i, meals.length)}
            >
              {shortName(meal.name)}
              <span className="block text-caption1 font-medium text-white/90">{meal.time}</span>
            </p>
          ))}
      </div>

      {meals.length > 0 && (
        <p className="mt-3 text-center text-footnote text-white/90">Tap a petal when you've eaten</p>
      )}
    </section>
  );
}
