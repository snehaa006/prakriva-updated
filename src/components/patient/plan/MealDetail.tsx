// One meal, opened: what's in it, whether it was eaten, and how it felt.

import { useState } from "react";
import { BookOpen, Check, Loader2, RotateCcw, SkipForward } from "lucide-react";
import { toast } from "sonner";

import { ShareBar } from "@/components/charts";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { MealStatus, TrackedMeal } from "@/lib/dietPlan";
import { cn } from "@/lib/utils";
import { rateMeal, type MealRating } from "@/services/planBuilderService";

const QUESTIONS: { key: "digestion" | "mood" | "energy"; label: string; low: string; high: string }[] = [
  { key: "digestion", label: "Digestion", low: "Uneasy", high: "Comfortable" },
  { key: "mood", label: "Mood", low: "Low", high: "Bright" },
  { key: "energy", label: "Energy", low: "Tired", high: "Lively" },
];

/** A one-to-five answer as five tappable circles, filled up to the choice. */
function Scale({
  label,
  low,
  high,
  value,
  onChange,
}: {
  label: string;
  low: string;
  high: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <fieldset>
      <legend className="text-subhead font-semibold">{label}</legend>
      <div className="mt-2 flex items-center gap-3">
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={value === n}
              aria-label={`${label}: ${n} of 5`}
              onClick={() => onChange(n)}
              className={cn(
                "press h-11 w-11 rounded-full text-footnote font-bold tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                n <= value ? "bg-primary text-primary-foreground" : "bg-card",
              )}
            >
              {n}
            </button>
          ))}
        </div>
        <span className="text-caption1 text-foreground-secondary">
          {value === 0 ? `${low} to ${high.toLowerCase()}` : value <= 2 ? low : value === 3 ? "In between" : high}
        </span>
      </div>
    </fieldset>
  );
}

const EMPTY: MealRating = { digestion: 0, mood: 0, energy: 0, notes: "" };

export interface MealDetailProps {
  meal: TrackedMeal;
  patient: { id: string; name?: string } | null;
  onStatus: (status: MealStatus) => void;
  onRecipe?: () => void;
  recipeLoading?: boolean;
}

/** Give it `key={meal.id}`, so one meal's ratings never carry to the next. */
export function MealDetail({ meal, patient, onStatus, onRecipe, recipeLoading }: MealDetailProps) {
  const [rating, setRating] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const answered = rating.digestion > 0 && rating.mood > 0 && rating.energy > 0;

  const save = async () => {
    if (!patient) return;
    setSaving(true);
    try {
      await rateMeal(patient, meal, rating);
      setSaved(true);
      toast.success("Rating saved. Your doctor will see it next to your plan.");
    } catch {
      toast.error("Your rating didn't save. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  const facts = [
    ["How much", meal.quantity],
    ["How to make it", meal.preparation],
    ["Why it's in your plan", meal.benefits ?? meal.doshaBalance],
  ].filter((fact): fact is [string, string] => Boolean(fact[1]));

  return (
    <article className="flex flex-col gap-6">
      <header className="pr-10 xl:pr-0">
        <p className="text-footnote text-foreground-secondary">
          {meal.type.charAt(0).toUpperCase() + meal.type.slice(1)} at {meal.time}
        </p>
        <h2 className="mt-1 text-title1">{meal.name}</h2>
        <p className="mt-1 text-subhead text-foreground-secondary">
          {meal.calories} kcal
          {meal.cookTime && Number(meal.cookTime) > 0 ? `, ${meal.cookTime} minutes to make` : ""}
        </p>
      </header>

      <div className="flex flex-wrap gap-2">
        {meal.status === "pending" ? (
          <>
            <Button size="lg" className="flex-1 sm:flex-none" onClick={() => onStatus("eaten")}>
              <Check /> Mark as eaten
            </Button>
            <Button size="lg" variant="secondary" onClick={() => onStatus("skipped")}>
              <SkipForward /> Skip
            </Button>
          </>
        ) : (
          <Button size="lg" variant="secondary" onClick={() => onStatus("pending")}>
            <RotateCcw /> {meal.status === "eaten" ? "Eaten, undo" : "Skipped, undo"}
          </Button>
        )}
        {onRecipe && (
          <Button size="lg" variant="ghost" onClick={onRecipe} disabled={recipeLoading}>
            <BookOpen /> Full recipe
          </Button>
        )}
      </div>

      <ShareBar
        className="mt-0"
        parts={[
          { label: "Carbs", value: meal.carbs, text: `${meal.carbs} g`, className: "bg-marigold" },
          { label: "Protein", value: meal.protein, text: `${meal.protein} g`, className: "bg-primary" },
          { label: "Fat", value: meal.fat, text: `${meal.fat} g`, className: "bg-tile-lilac" },
        ]}
      />

      {facts.length > 0 && (
        <dl className="space-y-4">
          {facts.map(([term, text]) => (
            <div key={term}>
              <dt className="text-footnote text-foreground-secondary">{term}</dt>
              <dd className="mt-0.5 max-w-prose text-body">{text}</dd>
            </div>
          ))}
        </dl>
      )}

      <section className="space-y-5 rounded-2xl bg-tile-rose p-5">
        {saved ? (
          <div>
            <h3 className="text-headline">Thanks, that's noted</h3>
            <p className="mt-1 text-footnote">Your doctor uses these to adjust your plan.</p>
            <Button variant="link" className="mt-2 h-auto p-0 text-foreground underline" onClick={() => { setSaved(false); setRating(EMPTY); }}>
              Rate it again
            </Button>
          </div>
        ) : (
          <>
            <div>
              <h3 className="text-headline">How did it feel?</h3>
              <p className="mt-0.5 text-footnote">Your doctor sees your answers next to your plan.</p>
            </div>
            {QUESTIONS.map((q) => (
              <Scale
                key={q.key}
                label={q.label}
                low={q.low}
                high={q.high}
                value={rating[q.key]}
                onChange={(value) => setRating((current) => ({ ...current, [q.key]: value }))}
              />
            ))}
            <Textarea
              rows={2}
              aria-label="Anything else about this meal"
              placeholder="Anything else? Heavy, too spicy, still hungry"
              value={rating.notes}
              onChange={(event) => setRating((current) => ({ ...current, notes: event.target.value }))}
            />
            <Button onClick={save} disabled={!answered || saving || !patient} className="w-full sm:w-auto">
              {saving && <Loader2 className="animate-spin" />}
              {answered ? "Save rating" : "Answer all three to save"}
            </Button>
          </>
        )}
      </section>
    </article>
  );
}
