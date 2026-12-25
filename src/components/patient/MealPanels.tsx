// Today's meals as a row of panels, one for each. The next one stands open, and
// in colour, with everything there is to do about it; press another to open that
// instead. On a phone the panels stack, and start shut.

import { useEffect, useState } from "react";
import { ArrowRightLeft, BookOpen, Check, Loader2, SkipForward, Smile } from "@/components/ui/icons";

import { Button } from "@/components/ui/button";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { slotFor, type MealStatus, type TrackedMeal } from "@/lib/dietPlan";
import { cn } from "@/lib/utils";
import type { RecipeBasic } from "@/services/foodoscopeApi";

export interface MealPanelsProps {
  meals: TrackedMeal[];
  /** The next meal due. It starts open. */
  nextId?: string;
  aside?: React.ReactNode;
  onStatus: (mealId: string, status: MealStatus) => void;
  onSwap: (meal: TrackedMeal) => void;
  onRate: () => void;
  onRecipe: (meal: TrackedMeal) => void;
  recipeLoading?: boolean;
  /** Present while a meal's swap list is open. */
  swap?: {
    mealId: string;
    loading: boolean;
    options: RecipeBasic[];
    onPick: (meal: TrackedMeal, option: RecipeBasic) => void;
    onCancel: () => void;
  };
  className?: string;
}

const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export function MealPanels({ meals, nextId, aside, onStatus, onSwap, onRate, onRecipe, recipeLoading, swap, className }: MealPanelsProps) {
  // A phone starts with them all shut: the hero above it already has the next one open.
  const roomy = useMediaQuery("(min-width: 640px)");
  const [openId, setOpenId] = useState(roomy ? nextId ?? meals[0]?.id : undefined);
  // Once a meal is dealt with, the next one opens.
  useEffect(() => {
    if (roomy && nextId) setOpenId(nextId);
  }, [roomy, nextId]);

  return (
    <section aria-labelledby="todays-meals" className={className}>
      <header className="flex min-h-control items-center justify-between gap-4 px-1 pb-3 pt-2">
        <h2 id="todays-meals" className="text-title2">Today's meals</h2>
        {aside}
      </header>
      <ul className="flex flex-col gap-2.5 lg:min-h-[25rem] lg:flex-row lg:gap-3">
        {meals.map((meal) => {
          const SlotIcon = slotFor(meal.type).icon;
          const eaten = meal.status === "eaten";
          const skipped = meal.status === "skipped";
          const open = meal.id === openId;
          const swapping = swap?.mealId === meal.id ? swap : undefined;
          const mark = (
            <span className={cn("grid h-12 w-12 shrink-0 place-items-center rounded-full", eaten ? "bg-night text-night-foreground" : open ? "bg-card" : "bg-secondary")}>
              {eaten ? <Check className="h-5 w-5" /> : <SlotIcon className="h-6 w-6" />}
            </span>
          );
          return (
            <li
              key={meal.id}
              className={cn(
                "min-w-0 basis-0 rounded-3xl text-foreground transition-[flex-grow,background-color] duration-sweep ease-ios motion-reduce:transition-none",
                open ? "bg-wash-rose lg:grow-[3.4]" : "bg-card lg:grow",
              )}
            >
              {open ? (
                <div className="flex h-full flex-col p-5 motion-safe:animate-fade-in sm:p-7">
                  <div className="flex items-center gap-3.5">
                    {mark}
                    <p className="text-subhead">
                      {sentence(meal.type)} at {meal.time}
                      {(eaten || skipped) && <strong>, {meal.status}</strong>}
                    </p>
                  </div>
                  <h3 className="mt-6 max-w-[20ch] text-balance text-[clamp(1.6rem,2.1vw,2.5rem)] font-bold leading-[1.06] tracking-[-0.035em]">{meal.name}</h3>
                  {(meal.doshaBalance || meal.quantity || meal.preparation) && (
                    <p className="mt-2.5 max-w-prose text-footnote">
                      {[meal.quantity && `Quantity: ${meal.quantity}`, meal.doshaBalance, meal.preparation].filter(Boolean).join(". ")}
                    </p>
                  )}
                  <dl className="mt-auto grid max-w-[34rem] grid-cols-4 gap-4 pt-8">
                    {[
                      ["kcal", meal.calories],
                      ["protein", `${meal.protein}g`],
                      ["carbs", `${meal.carbs}g`],
                      ["fat", `${meal.fat}g`],
                    ].map(([label, value]) => (
                      <div key={label} className="flex min-w-0 flex-col-reverse border-t-2 border-foreground/10 pt-3">
                        <dt className="text-caption1">{label}</dt>
                        <dd className="text-title3 tabular-nums">{value}</dd>
                      </div>
                    ))}
                  </dl>
                  <div className="mt-4 flex flex-wrap items-center gap-1.5">
                    <Button
                      className="mr-1.5 bg-night text-night-foreground hover:bg-night-raised"
                      aria-pressed={eaten}
                      onClick={() => onStatus(meal.id, eaten ? "pending" : "eaten")}
                    >
                      {eaten ? "Eaten, undo" : <><Check /> Mark as eaten</>}
                    </Button>
                    <Button variant="ghost" className="px-3.5 text-foreground hover:bg-card/60" aria-pressed={skipped} onClick={() => onStatus(meal.id, skipped ? "pending" : "skipped")}>
                      <SkipForward /> {skipped ? "Undo skip" : "Skip"}
                    </Button>
                    <Button variant="ghost" className="px-3.5 text-foreground hover:bg-card/60" aria-expanded={Boolean(swapping)} onClick={() => onSwap(meal)}>
                      <ArrowRightLeft /> Swap
                    </Button>
                    {meal.recipeId && (
                      <Button variant="ghost" className="px-3.5 text-foreground hover:bg-card/60" disabled={recipeLoading} onClick={() => onRecipe(meal)}>
                        <BookOpen /> Recipe
                      </Button>
                    )}
                    <Button variant="ghost" className="px-3.5 text-foreground hover:bg-card/60" onClick={onRate}>
                      <Smile /> Rate it
                    </Button>
                  </div>
                  {swapping && (
                    <div className="mt-4 rounded-2xl bg-card p-4">
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-headline">Swap it for</p>
                        <Button size="sm" variant="ghost" className="text-foreground hover:bg-secondary" onClick={swapping.onCancel}>
                          Keep this meal
                        </Button>
                      </div>
                      {swapping.loading ? (
                        <p className="flex items-center gap-2 py-3 text-footnote">
                          <Loader2 className="h-4 w-4 animate-spin" /> Finding alternatives
                        </p>
                      ) : swapping.options.length === 0 ? (
                        <p className="py-2 text-footnote">No alternatives came back. Try again in a moment.</p>
                      ) : (
                        <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                          {swapping.options.map((option) => (
                            <li key={option.Recipe_id}>
                              <button
                                type="button"
                                onClick={() => swapping.onPick(meal, option)}
                                className="press h-full w-full rounded-xl bg-secondary px-4 py-3 text-left hover:bg-tile-rose focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-night"
                              >
                                <span className="block text-footnote font-semibold">{option.Recipe_title}</span>
                                <span className="block text-caption1">
                                  {Math.round(Number(option.Calories || 0))} kcal{option.Region ? `, ${option.Region}` : ""}
                                </span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  aria-expanded={false}
                  onClick={() => setOpenId(meal.id)}
                  className="flex h-full w-full items-center gap-4 rounded-3xl p-4 text-left transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:flex-col lg:items-start lg:p-6"
                >
                  {mark}
                  <span className="min-w-0 lg:mt-auto">
                    <span className="block text-footnote">{meal.time}{skipped && ", skipped"}{eaten && ", eaten"}</span>
                    <span className={cn("mt-0.5 block text-headline lg:mt-1.5 lg:text-title3", skipped && "line-through decoration-1")}>{meal.name}</span>
                    <span className="mt-1.5 hidden text-footnote tabular-nums lg:block">{meal.calories} kcal</span>
                  </span>
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
