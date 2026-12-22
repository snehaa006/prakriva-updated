import { shortTime } from "@/lib/dayCopy";
import type { TrackedMeal } from "@/lib/dietPlan";
import { cn } from "@/lib/utils";

type State = "eaten" | "skipped" | "next" | "later";
const stateOf = (meal: TrackedMeal, nextId?: string): State =>
  meal.status === "eaten" ? "eaten" : meal.status === "skipped" ? "skipped" : meal.id === nextId ? "next" : "later";
const WORD: Record<State, string> = { eaten: "Eaten", skipped: "Skipped", next: "Next", later: "Later" };
const BAR: Record<State, string> = {
  eaten: "bg-night",
  skipped: "bg-[hsl(var(--foreground)/0.25)]",
  next: "bg-marigold",
  later: "bg-[hsl(var(--foreground)/0.1)]",
};
const DOT: Record<State, string> = {
  eaten: "bg-night",
  skipped: "border border-dashed border-[hsl(var(--foreground)/0.4)]",
  next: "bg-marigold",
  later: "border border-[hsl(var(--foreground)/0.25)]",
};

/**
 * The day's meals along the bottom of a hero: a list on a phone, a row of
 * columns from `sm`. With `onPress` each meal is a button, e.g. to tick it off.
 */
export function DayMeals({
  meals,
  nextId,
  onPress,
  pressLabel,
  className,
}: {
  meals: TrackedMeal[];
  nextId?: string;
  onPress?: (meal: TrackedMeal) => void;
  /** Said after the meal's name, e.g. "Press to mark it eaten." */
  pressLabel?: (meal: TrackedMeal) => string;
  className?: string;
}) {
  return (
    <ol
      className={cn(
        "divide-y divide-[hsl(var(--foreground)/0.08)] border-t border-[hsl(var(--foreground)/0.08)] sm:grid sm:grid-cols-[repeat(var(--n),minmax(0,1fr))] sm:gap-4 sm:divide-y-0 sm:border-t-0",
        className,
      )}
      style={{ "--n": meals.length } as React.CSSProperties}
    >
      {meals.map((meal) => {
        const state = stateOf(meal, nextId);
        const body = (
          <>
            <span aria-hidden className={cn("hidden h-[3px] rounded-full sm:block", BAR[state])} />
            <span aria-hidden className={cn("h-2.5 w-2.5 shrink-0 rounded-full sm:hidden", DOT[state])} />
            <span className="w-[4.5rem] shrink-0 text-caption1 text-foreground-secondary sm:mt-3 sm:block sm:w-auto">{shortTime(meal.time)}</span>
            <span
              className={cn(
                "min-w-0 flex-1 truncate text-subhead font-semibold sm:mt-0.5 sm:line-clamp-2 sm:whitespace-normal",
                state === "skipped" && "text-foreground-secondary line-through",
              )}
            >
              {meal.name}
            </span>
            <span className={cn("shrink-0 text-caption1 sm:mt-0.5 sm:block", state === "next" ? "font-semibold text-primary" : "text-foreground-secondary")}>
              {WORD[state]}
            </span>
          </>
        );
        const row = "flex w-full min-w-0 items-center gap-3 py-3 text-left sm:block sm:py-0";
        return (
          <li key={meal.id} className="min-w-0">
            {onPress ? (
              <button
                type="button"
                aria-pressed={meal.status === "eaten"}
                aria-label={`${meal.name}, ${shortTime(meal.time)}, ${WORD[state].toLowerCase()}. ${pressLabel?.(meal) ?? ""}`.trim()}
                onClick={() => onPress(meal)}
                className={cn(row, "rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-card")}
              >
                {body}
              </button>
            ) : (
              <div className={row}>{body}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
