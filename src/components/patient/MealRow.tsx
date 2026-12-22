import { ArrowRightLeft, BookOpen, Check, Loader2, SkipForward, Smile } from "lucide-react";

import { Button } from "@/components/ui/button";
import { slotFor, type MealStatus, type TrackedMeal } from "@/lib/dietPlan";
import { cn } from "@/lib/utils";
import type { RecipeBasic } from "@/services/foodoscopeApi";

export interface MealRowProps {
  meal: TrackedMeal;
  onStatus: (status: MealStatus) => void;
  onSwap: () => void;
  onRate: () => void;
  onRecipe?: () => void;
  recipeLoading?: boolean;
  /** The next meal due. Only this row gets the solid button. */
  isNext?: boolean;
  /** Present while this row's swap list is open. */
  swap?: {
    loading: boolean;
    options: RecipeBasic[];
    onPick: (option: RecipeBasic) => void;
    onCancel: () => void;
  };
}

/**
 * One of today's meals. The one thing done every time, marking it eaten, is a
 * full-size button; everything occasional sits under the meal as plain words.
 */
export function MealRow({ meal, onStatus, onSwap, onRate, onRecipe, recipeLoading, isNext, swap }: MealRowProps) {
  const SlotIcon = slotFor(meal.type).icon;
  const eaten = meal.status === "eaten";
  const skipped = meal.status === "skipped";

  const macros = [
    `${meal.calories} kcal`,
    `${meal.protein}g protein`,
    `${meal.carbs}g carbs`,
    `${meal.fat}g fat`,
  ];

  return (
    <li className={cn("rounded-2xl p-3 transition-colors sm:p-4", isNext && "bg-secondary")}>
      <div className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-4 sm:grid-cols-[auto_1fr_auto]">
        <span
          className={cn(
            "flex h-11 w-11 items-center justify-center rounded-full",
            eaten ? "bg-primary text-primary-foreground" : "bg-tile-rose text-foreground",
          )}
        >
          {eaten ? <Check className="h-5 w-5" strokeWidth={2.5} /> : <SlotIcon className="h-5 w-5" />}
        </span>

        <div className="min-w-0">
          <p className="text-caption1 text-foreground-secondary">
            {meal.type.charAt(0).toUpperCase() + meal.type.slice(1)} at {meal.time}
          </p>
          <h3 className={cn("text-headline text-foreground", skipped && "text-foreground-tertiary line-through decoration-1")}>
            {meal.name}
          </h3>
          <ul className="mt-1 flex flex-wrap gap-x-3.5 text-caption1 tabular-nums text-foreground-secondary">
            {macros.map((macro) => (
              <li key={macro}>{macro}</li>
            ))}
          </ul>
          {(meal.doshaBalance || meal.quantity || meal.preparation) && (
            <p className="mt-1.5 max-w-prose text-caption1 text-foreground-secondary">
              {[meal.quantity && `Quantity: ${meal.quantity}`, meal.doshaBalance, meal.preparation]
                .filter(Boolean)
                .join(". ")}
            </p>
          )}
        </div>

        <Button
          variant={eaten ? "ghost" : isNext ? "default" : "outline"}
          className="col-span-2 sm:col-span-1 sm:w-36"
          aria-pressed={eaten}
          onClick={() => onStatus(eaten ? "pending" : "eaten")}
        >
          {eaten ? "Eaten, undo" : "Mark as eaten"}
        </Button>
      </div>

      <div className="-mb-1 -ml-2.5 mt-1.5 flex flex-wrap sm:ml-[3.125rem]">
        <Button
          size="sm"
          variant="ghost"
          className="px-2.5 font-medium"
          aria-pressed={skipped}
          onClick={() => onStatus(skipped ? "pending" : "skipped")}
        >
          <SkipForward /> {skipped ? "Undo skip" : "Skip"}
        </Button>
        <Button size="sm" variant="ghost" className="px-2.5 font-medium" onClick={onSwap} aria-expanded={Boolean(swap)}>
          <ArrowRightLeft /> Swap
        </Button>
        {onRecipe && (
          <Button size="sm" variant="ghost" className="px-2.5 font-medium" onClick={onRecipe} disabled={recipeLoading}>
            <BookOpen /> Recipe
          </Button>
        )}
        <Button size="sm" variant="ghost" className="px-2.5 font-medium" onClick={onRate}>
          <Smile /> Rate it
        </Button>
      </div>

      {swap && (
        <div className="mt-4 rounded-xl bg-muted p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-footnote font-semibold text-foreground">Swap it for</p>
            <Button size="sm" variant="ghost" onClick={swap.onCancel}>
              Keep this meal
            </Button>
          </div>
          {swap.loading ? (
            <p className="flex items-center gap-2 py-3 text-footnote text-foreground-secondary">
              <Loader2 className="h-4 w-4 animate-spin" /> Finding alternatives
            </p>
          ) : swap.options.length === 0 ? (
            <p className="py-2 text-footnote text-foreground-secondary">
              No alternatives came back. Try again in a moment.
            </p>
          ) : (
            <ul className="mt-2 grid gap-2 sm:grid-cols-2">
              {swap.options.map((option) => (
                <li key={option.Recipe_id}>
                  <button
                    onClick={() => swap.onPick(option)}
                    className="press h-full w-full rounded-lg border border-border bg-card px-3.5 py-3 text-left hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="block text-footnote font-semibold text-foreground">{option.Recipe_title}</span>
                    <span className="block text-caption1 text-foreground-secondary">
                      {Math.round(Number(option.Calories || 0))} kcal{option.Region ? `, ${option.Region}` : ""}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </li>
  );
}
