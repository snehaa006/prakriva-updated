// One meal, opened: what's in it, whether it was eaten, and how it felt.

import { useState } from "react";
import { BookOpen, Check, Loader2, RotateCcw, SkipForward } from "@/components/ui/icons";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Tile } from "@/components/ui/tile";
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
    <fieldset className="border-t border-foreground/10 pt-4">
      <legend className="sr-only">{label}</legend>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p aria-hidden className="text-headline">
          {label}
          <span className="block text-footnote font-normal text-foreground-secondary">{value === 0 ? `${low} to ${high.toLowerCase()}` : value <= 2 ? low : value === 3 ? "In between" : high}</span>
        </p>
        <div className="flex gap-1.5">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={value === n}
              aria-label={`${label}: ${n} of 5`}
              onClick={() => onChange(n)}
              className={cn(
                "press h-11 w-11 rounded-full text-footnote font-bold tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                n <= value ? "bg-primary text-primary-foreground" : "bg-secondary",
              )}
            >
              {n}
            </button>
          ))}
        </div>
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
    <article className="bento">
      <Tile as="div" className="col-span-full gap-7 xl:col-span-7">
      <header>
        <p className="text-footnote text-foreground-secondary">
          {meal.type.charAt(0).toUpperCase() + meal.type.slice(1)} at {meal.time}
        </p>
        <h2 className="mt-1.5 text-balance text-[clamp(1.75rem,1.2rem+1.6vw,2.9rem)] font-semibold leading-[1.05] tracking-[-0.04em]">{meal.name}</h2>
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

      {/* What's in it, each block as wide as its share. */}
      <dl className="flex min-h-36 flex-1 gap-1.5">
        {[
          { label: "Carbs", grams: meal.carbs, fill: "bg-wash-marigold" },
          { label: "Protein", grams: meal.protein, fill: "bg-wash-rose" },
          { label: "Fat", grams: meal.fat, fill: "bg-wash-lilac" },
        ].map(({ label, grams, fill }) => (
          <div key={label} className={cn("flex min-w-[5.25rem] flex-col justify-end rounded-2xl p-4", fill)} style={{ flex: `${Math.max(grams, 1)} 1 0%` }}>
            <dt className="text-footnote">{label}</dt>
            <dd className="text-title1 tabular-nums">
              {grams}
              <span className="ml-1 text-subhead tracking-normal">g</span>
            </dd>
          </div>
        ))}
      </dl>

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

      </Tile>

      <Tile as="section" className="col-span-full gap-5 xl:col-span-5">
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
      </Tile>
    </article>
  );
}
