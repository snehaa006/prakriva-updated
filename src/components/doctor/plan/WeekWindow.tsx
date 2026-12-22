import { Bloom } from "@/components/illustrations/Bloom";
import { PagePhoto } from "@/components/ui/page-header";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { dayCount, dayTotals, menuFor, SLOTS, WEEK, type Board, type BoardMode, type DayMeals, type WeekDay } from "@/lib/mealBoard";
import { cn } from "@/lib/utils";

const petals = (menu: DayMeals) => SLOTS.map((slot) => (menu[slot].length > 0 ? ("done" as const) : ("open" as const)));
const spoken = (menu: DayMeals) => {
  const filled = SLOTS.filter((slot) => menu[slot].length > 0);
  return filled.length === 0 ? "nothing planned" : `${filled.join(", ").toLowerCase()} planned, ${dayTotals(menu).calories} kcal`;
};

/**
 * The week as seven flowers, four petals each: breakfast at the top, then
 * lunch, snack and dinner clockwise. An empty petal is a meal still to plan,
 * and pressing a flower opens that day.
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
  return (
    <section className={cn("relative isolate flex min-w-0 flex-col gap-6 overflow-hidden rounded-3xl bg-night p-5 text-white sm:p-7", className)}>
      <PagePhoto photo="meadow" />
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 className="font-airy text-display-sm">{name}</h2>
          <p className="mt-1 text-subhead text-white/90">{line ?? progress}</p>
        </div>
        {onMode ? (
          <Tabs value={mode} onValueChange={(next) => onMode(next as BoardMode)} className="shrink-0">
            <TabsList className="bg-white/20 [&>[data-state=inactive]]:text-white">
              <TabsTrigger value="Daily">Same every day</TabsTrigger>
              <TabsTrigger value="Weekly">Day by day</TabsTrigger>
            </TabsList>
          </Tabs>
        ) : (
          children
        )}
      </div>
      {mode === "Daily" ? (
        <div className="flex flex-1 items-center justify-center gap-6 pt-2">
          <Bloom petals={petals(board.Daily)} on="photo" className="h-40 w-40 sm:h-48 sm:w-48" role="img" aria-label={spoken(board.Daily)} />
          <p className="text-subhead text-white/90">
            <span className="block text-large-title tabular-nums text-white">{dayTotals(board.Daily).calories.toLocaleString("en-IN")}</span>
            kcal a day
          </p>
        </div>
      ) : (
        <ol className="mt-auto grid grid-cols-4 gap-y-3 sm:grid-cols-7">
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
                    "flex w-full flex-col items-center gap-2 rounded-2xl px-1 pb-2.5 pt-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white",
                    chosen ? "bg-white/25" : "hover:bg-white/10",
                  )}
                >
                  <Bloom petals={petals(menu)} on="photo" className="h-auto w-full max-w-[4.25rem]" aria-hidden />
                  <span className={cn("text-footnote", chosen && "font-bold")}>{d.slice(0, 3)}</span>
                  <span className="-mt-1.5 text-caption1 tabular-nums text-white/85">
                    {dayCount(menu) > 0 ? dayTotals(menu).calories.toLocaleString("en-IN") : "Empty"}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
