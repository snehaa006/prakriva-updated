// The top of My plan: the day's meals as flowers along one vine.
//
// Each flower is a meal, in the order it's eaten. Eating it opens the flower
// and the vine fills in up to there; tapping it opens the meal.

import { Bloom } from "@/components/illustrations/Bloom";
import type { TodayStats, TrackedMeal } from "@/lib/dietPlan";
import { cn } from "@/lib/utils";

const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];
const word = (n: number) => WORDS[n] ?? String(n);

const headline = ({ total, eaten, pending }: TodayStats) => {
  if (total === 0) return "A quiet day";
  if (pending === 0) return eaten === total ? "Every meal in bloom" : "That's the day done";
  if (eaten === 0) return `${word(pending)} meal${pending === 1 ? "" : "s"} to look forward to`;
  return `${word(eaten)} in bloom, ${word(pending).toLowerCase()} to go`;
};

// The vine is drawn in a 100 by 100 box stretched over the row of flowers.
const CREST = 34;
const DIP = 62;
const level = (i: number) => (i % 2 === 0 ? DIP : CREST);

function vinePath(count: number, upTo: number) {
  const x = (i: number) => ((i + 0.5) / count) * 100;
  let path = `M0 50 C${x(0) / 2} 50 ${x(0) / 2} ${level(0)} ${x(0)} ${level(0)}`;
  for (let i = 1; i <= Math.min(upTo, count - 1); i++) {
    const mid = (x(i - 1) + x(i)) / 2;
    path += ` C${mid} ${level(i - 1)} ${mid} ${level(i)} ${x(i)} ${level(i)}`;
  }
  if (upTo >= count) {
    const last = x(count - 1);
    path += ` C${(last + 100) / 2} ${level(count - 1)} ${(last + 100) / 2} 50 100 50`;
  }
  return path;
}

function Reading({ label, value, of, unit }: { label: string; value: number; of: number; unit: string }) {
  return (
    <div className="min-w-0 flex-1">
      <dt className="text-footnote text-white/90">{label}</dt>
      <dd>
        <span className="text-title2 tabular-nums">{value.toLocaleString("en-IN")}</span>
        <span className="text-footnote tabular-nums text-white/90">
          {" "}
          of {of.toLocaleString("en-IN")} {unit}
        </span>
        <span aria-hidden className="mt-2 block h-1.5 overflow-hidden rounded-full bg-white/25">
          <span
            className="block h-full rounded-full bg-marigold transition-[width] duration-sweep ease-ios"
            style={{ width: `${of > 0 ? Math.min(100, (value / of) * 100) : 0}%` }}
          />
        </span>
      </dd>
    </div>
  );
}

export function MealVine({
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
  const count = meals.length;
  const nextIndex = meals.findIndex((meal) => meal.status === "pending");
  const reached = nextIndex === -1 ? count : nextIndex - 1;
  const proteinPlanned = meals.reduce((sum, meal) => sum + meal.protein, 0);

  return (
    <section aria-label="Today" className="relative isolate overflow-hidden rounded-3xl bg-night text-white">
      <div aria-hidden className="absolute inset-0 -z-10 bg-cover bg-[center_70%]" style={{ backgroundImage: "url('/photos/meadow.webp')" }} />
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-b from-night/70 via-night/30 to-night/75" />

      <div className="flex flex-col gap-6 p-5 sm:p-7 lg:flex-row lg:items-start lg:justify-between lg:p-8">
        <div className="min-w-0">
          <h2 className="max-w-[16ch] font-airy text-display-sm sm:max-w-none lg:text-display-md">{headline(stats)}</h2>
          <p className="mt-2 text-subhead text-white/90">{plan}</p>
        </div>
        {count > 0 && (
          <dl className="tile-glass flex w-full gap-6 rounded-2xl px-5 py-4 lg:w-[25rem] lg:shrink-0">
            <Reading label="Energy" value={stats.caloriesConsumed} of={stats.totalCalories} unit="kcal" />
            <Reading label="Protein" value={stats.proteinConsumed} of={proteinPlanned} unit="g" />
          </dl>
        )}
      </div>

      {count > 0 && (
        <div className="relative pb-5 sm:pb-7">
          <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-x-0 top-0 h-32 w-full sm:h-44">
            <path d={vinePath(count, count)} fill="none" stroke="white" strokeOpacity={0.4} strokeWidth={2} vectorEffect="non-scaling-stroke" />
            {reached >= 0 && (
              <path d={vinePath(count, reached)} fill="none" stroke="hsl(var(--marigold))" strokeWidth={3} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            )}
          </svg>
          <ol className="relative grid" style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}>
            {meals.map((meal, i) => {
              const next = i === nextIndex;
              return (
                <li key={meal.id} className="min-w-0">
                  <button
                    onClick={() => onOpen(meal.id)}
                    className="group flex w-full flex-col items-center rounded-2xl px-1 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <span className="relative block h-32 w-full sm:h-44">
                      <span
                        className={cn(
                          "absolute left-1/2 block -translate-x-1/2 -translate-y-1/2 transition-transform duration-sweep ease-ios [@media(hover:hover)]:group-hover:scale-110",
                          next ? "w-16 sm:w-24" : "w-14 sm:w-[5.5rem]",
                          meal.status === "skipped" && "opacity-45",
                        )}
                        style={{ top: `${level(i)}%` }}
                      >
                        {next && <span aria-hidden className="absolute inset-[-10%] rounded-full bg-white/20 backdrop-blur-sm" />}
                        <Bloom on="photo" petals={5} filled={meal.status === "eaten" ? 5 : 0} className="relative h-auto w-full" aria-hidden />
                      </span>
                    </span>
                    <span className={cn("text-caption1 tabular-nums sm:text-footnote", next ? "font-bold" : "text-white/90")}>
                      {meal.time}
                    </span>
                    <span className="mt-0.5 hidden text-subhead font-semibold sm:line-clamp-2 sm:max-w-[11rem]">{meal.name}</span>
                    <span className="sr-only sm:hidden">{meal.name}</span>
                    <span className="sr-only">
                      {meal.status === "eaten" ? ", eaten" : meal.status === "skipped" ? ", skipped" : next ? ", next" : ""}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </section>
  );
}
