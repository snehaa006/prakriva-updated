import { Check } from "lucide-react";

import { PageHero } from "@/components/ui/page-hero";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { shareOf } from "@/lib/heroFigure";
import { dayCount, dayTotals, menuFor, SLOTS, WEEK, type Board, type BoardMode, type DayMeals, type WeekDay } from "@/lib/mealBoard";
import { cn } from "@/lib/utils";

/** A day's four meals as a stack, breakfast at the top; a planned one is filled. */
function SlotStack({ menu }: { menu: DayMeals }) {
  return (
    <span aria-hidden className="flex h-16 w-full max-w-[2.75rem] flex-col gap-[3px] sm:h-20">
      {SLOTS.map((slot) => (
        <span key={slot} className={cn("flex-1 rounded-[5px] transition-colors duration-quick", menu[slot].length > 0 ? "bg-night" : "bg-[hsl(var(--foreground)/0.1)]")} />
      ))}
    </span>
  );
}
const spoken = (menu: DayMeals) => {
  const filled = SLOTS.filter((slot) => menu[slot].length > 0);
  return filled.length === 0 ? "nothing planned" : `${filled.join(", ").toLowerCase()} planned, ${dayTotals(menu).calories} kcal`;
};

/**
 * The top of a plan: how many of its meals are planned, and the week as seven
 * stacks of four (breakfast at the top, then lunch, snack and dinner). A
 * filled block is a planned meal, a pale one still to plan, and pressing a day
 * opens it.
 */
export function WeekWindow({
  name,
  line,
  board,
  mode,
  day,
  onDay,
  onMode,
  children,
  className,
}: {
  name: string;
  /** Under the name. Defaults to how many meals are still open. */
  line?: string;
  board: Board;
  mode: BoardMode;
  day: WeekDay;
  onDay: (day: WeekDay) => void;
  /** Leave out where the plan is only being read. */
  onMode?: (mode: BoardMode) => void;
  /** Top right, when there is no mode to switch. */
  children?: React.ReactNode;
  className?: string;
}) {
  const open = (mode === "Daily" ? [board.Daily] : WEEK.map((d) => board.Weekly[d])).reduce(
    (sum, menu) => sum + SLOTS.filter((slot) => menu[slot].length === 0).length,
    0,
  );
  const progress =
    open > 0
      ? `${open} of ${mode === "Daily" ? 4 : 28} meals still open.`
      : mode === "Daily"
        ? "The same full day, all week."
        : "Every meal of the week is planned.";
  const total = mode === "Daily" ? 4 : 28;
  const shown = mode === "Daily" ? board.Daily : menuFor(board, mode, day);
  return (
    <PageHero
      className={className}
      context={line ?? "Their plan"}
      title={name}
      titleAs="h2"
      photo="meadow"
      figure={{
        value: String(total - open),
        share: shareOf(total - open, total),
        label: `${total - open} of ${total} meals planned`,
        unit: (
          <>
            of {total} meals
            <br />
            planned
          </>
        ),
      }}
      statement={line ? progress : mode === "Daily" ? `One day of meals, repeated all week. ${progress}` : `Each day planned on its own. ${progress}`}
      breakdown={
        mode === "Daily" ? (
          <ul aria-label={spoken(board.Daily)} className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            {SLOTS.map((slot) => {
              const planned = board.Daily[slot].length > 0;
              return (
                <li
                  key={slot}
                  className={cn(
                    "flex min-h-10 items-center gap-2 rounded-full px-3.5 text-footnote font-semibold",
                    planned ? "bg-night text-white" : "border border-dashed border-[hsl(var(--foreground)/0.35)] text-foreground-secondary",
                  )}
                >
                  {planned && <Check aria-hidden className="h-4 w-4" strokeWidth={3} />}
                  {slot}
                  <span className="sr-only">{planned ? ", planned" : ", still to plan"}</span>
                </li>
              );
            })}
          </ul>
        ) : (
          <ol className="-mx-1 grid grid-cols-4 gap-y-2 sm:grid-cols-7">
            {WEEK.map((d) => {
              const menu = menuFor(board, mode, d);
              const chosen = d === day;
              return (
                <li key={d}>
                  <button
                    type="button"
                    onClick={() => onDay(d)}
                    aria-pressed={chosen}
                    aria-label={`${d}: ${spoken(menu)}`}
                    className={cn(
                      "flex w-full flex-col items-center gap-2 rounded-2xl px-1 pb-2.5 pt-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      chosen ? "bg-secondary" : "[@media(hover:hover)]:hover:bg-muted",
                    )}
                  >
                    <SlotStack menu={menu} />
                    <span className={cn("text-footnote", chosen && "font-bold")}>{d.slice(0, 3)}</span>
                    <span className="-mt-1.5 text-caption1 tabular-nums text-foreground-secondary">
                      {dayCount(menu) > 0 ? dayTotals(menu).calories.toLocaleString("en-IN") : "Empty"}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        )
      }
      window={{
        kicker: mode === "Daily" ? "Every day" : `On ${day}`,
        title: dayCount(shown) > 0 ? `${dayTotals(shown).calories.toLocaleString("en-IN")} kcal` : "Nothing planned yet",
        body: dayCount(shown) > 0 ? `${spoken(shown)[0].toUpperCase()}${spoken(shown).slice(1).replace(/, \d[\d,]* kcal$/, "")}.` : undefined,
        actions: onMode ? (
          <Tabs value={mode} onValueChange={(next) => onMode(next as BoardMode)}>
            <TabsList className="bg-white/20 [&>[data-state=inactive]]:text-white">
              <TabsTrigger value="Daily">Same every day</TabsTrigger>
              <TabsTrigger value="Weekly">Day by day</TabsTrigger>
            </TabsList>
          </Tabs>
        ) : (
          children
        ),
      }}
    />
  );
}
