// Make a day of meals: a few choices on the left, the day on the right.

import { useEffect, useState } from "react";
import { Loader2, RefreshCw, Save, Sparkles, X } from "@/components/ui/icons";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { EmptyState, LoadingState } from "@/components/ui/state";
import { Figure, Tile } from "@/components/ui/tile";
import {
  DEFAULT_FILTERS,
  DIET_TYPES,
  MEAL_SLOTS,
  REGIONS,
  slotFor,
  type DietPlanDoc,
  type PlanFilters,
  type TrackedMeal,
} from "@/lib/dietPlan";
import { isPreviewMode } from "@/lib/previewMode";
import { cn } from "@/lib/utils";
import { draftPlan, fetchAllergies, savePlan } from "@/services/planBuilderService";

const COOK_TIMES = [
  { value: "any", label: "Any" },
  { value: "quick", label: "Under 30 min" },
  { value: "medium", label: "Under an hour" },
];

const choice = (on: boolean) =>
  cn(
    "min-h-11 rounded-full px-4 text-footnote font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
    on ? "bg-night text-night-foreground" : "bg-secondary",
  );

export function PlanBuilder({
  patient,
  onSaved,
}: {
  patient: { id: string; name?: string } | null;
  onSaved: (plan: DietPlanDoc) => void;
}) {
  const [filters, setFilters] = useState<PlanFilters>(DEFAULT_FILTERS);
  const [draft, setDraft] = useState<TrackedMeal[]>([]);
  const [busy, setBusy] = useState<"drafting" | "saving" | null>(null);
  const [allergies, setAllergies] = useState<string[]>([]);
  const set = (patch: Partial<PlanFilters>) => setFilters((current) => ({ ...current, ...patch }));

  const patientId = patient?.id;
  useEffect(() => {
    if (!patientId || isPreviewMode()) return;
    let current = true;
    void fetchAllergies(patientId).then((found) => {
      if (!current || found.length === 0) return;
      setAllergies(found);
      // Allergies are left out from the start; nobody should have to ask.
      setFilters((f) => (f.excludeIngredients ? f : { ...f, excludeIngredients: found.join(", ") }));
    });
    return () => {
      current = false;
    };
  }, [patientId]);

  const make = async () => {
    setBusy("drafting");
    setDraft([]);
    try {
      const meals = await draftPlan(filters);
      setDraft(meals);
      if (meals.length === 0) toast.error("No recipes matched. Try a wider calorie range or any cuisine.");
    } finally {
      setBusy(null);
    }
  };

  const save = async () => {
    if (!patient) return;
    setBusy("saving");
    try {
      onSaved(await savePlan(patient, draft, filters));
      toast.success("Plan saved. You're following it from today.");
    } catch {
      toast.error("The plan didn't save. Check your connection and try again.");
    } finally {
      setBusy(null);
    }
  };

  const total = draft.reduce((sum, meal) => sum + meal.calories, 0);

  return (
    <div className="bento">
      <Tile title="What would you like?" className="col-span-full xl:col-span-5">
        <div className="space-y-6">
          <fieldset>
            <legend className="text-sm font-medium">Meals</legend>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {MEAL_SLOTS.map((slot) => {
                const on = filters.mealTypes.includes(slot.type);
                return (
                  <button
                    key={slot.type}
                    type="button"
                    aria-pressed={on}
                    className={choice(on)}
                    onClick={() =>
                      set({
                        mealTypes: MEAL_SLOTS.map((s) => s.type as string).filter((type) =>
                          type === slot.type ? !on : filters.mealTypes.includes(type),
                        ),
                      })
                    }
                  >
                    {slot.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="plan-region">Cuisine</Label>
              <Select value={filters.region || "any"} onValueChange={(v) => set({ region: v === "any" ? "" : v })}>
                <SelectTrigger id="plan-region">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Any cuisine</SelectItem>
                  {REGIONS.map((region) => (
                    <SelectItem key={region} value={region}>
                      {region}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="plan-diet">Diet</Label>
              <Select value={filters.dietType || "any"} onValueChange={(v) => set({ dietType: v === "any" ? "" : v })}>
                <SelectTrigger id="plan-diet">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DIET_TYPES.map((diet) => (
                    <SelectItem key={diet.value || "any"} value={diet.value || "any"}>
                      {diet.value ? diet.label : "Anything"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <p className="flex justify-between text-sm font-medium">
              Energy in each meal
              <span className="tabular-nums">
                {filters.minCalories} to {filters.maxCalories} kcal
              </span>
            </p>
            <Slider
              className="mt-4"
              aria-label="Energy in each meal"
              value={[filters.minCalories, filters.maxCalories]}
              onValueChange={([min, max]) => set({ minCalories: min, maxCalories: max })}
              min={50}
              max={1200}
              step={50}
            />
          </div>
          <div>
            <p className="flex justify-between text-sm font-medium">
              Protein in each meal
              <span className="tabular-nums">
                {filters.minProtein} to {filters.maxProtein} g
              </span>
            </p>
            <Slider
              className="mt-4"
              aria-label="Protein in each meal"
              value={[filters.minProtein, filters.maxProtein]}
              onValueChange={([min, max]) => set({ minProtein: min, maxProtein: max })}
              min={0}
              max={80}
              step={5}
            />
          </div>

          <fieldset>
            <legend className="text-sm font-medium">Time to cook</legend>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {COOK_TIMES.map((time) => (
                <button
                  key={time.value}
                  type="button"
                  aria-pressed={filters.cookTime === time.value}
                  className={choice(filters.cookTime === time.value)}
                  onClick={() => set({ cookTime: time.value })}
                >
                  {time.label}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="space-y-2">
            <Label htmlFor="plan-exclude">Leave out</Label>
            <Input
              id="plan-exclude"
              placeholder="Peanut, shellfish"
              value={filters.excludeIngredients}
              onChange={(event) => set({ excludeIngredients: event.target.value })}
            />
            <p className="text-caption1 text-foreground-secondary">
              {allergies.length > 0 ? "We've started with the allergies in your profile." : "Separate foods with commas."}
            </p>
          </div>

          <Button
            size="lg"
            className="w-full"
            onClick={make}
            disabled={busy !== null || filters.mealTypes.length === 0}
          >
            {busy === "drafting" ? <Loader2 className="animate-spin" /> : <Sparkles />}
            {draft.length > 0 ? "Make a different day" : "Make my day"}
          </Button>
        </div>
      </Tile>

      <div className="col-span-full flex flex-col gap-stack xl:col-span-7">
        {busy === "drafting" ? (
          <Tile tone="rose" className="flex-1 justify-center">
            <LoadingState label="Looking through 118,000 recipes" className="min-h-80" />
          </Tile>
        ) : draft.length === 0 ? (
          <Tile tone="rose" className="flex-1 justify-center">
            <EmptyState
              title="Your day will appear here"
              description="Choose a few things, then press Make my day. You can drop any meal before you save it."
             
            />
          </Tile>
        ) : (
          <>
            <Tile tone="marigold" title="Your day">
              <Figure value={total.toLocaleString("en-IN")} unit="kcal" caption={`Across ${draft.length} meals`} />
            </Tile>
            <Tile title="Meals">
              <ul className="divide-y divide-border">
                {draft.map((meal) => {
                  const SlotIcon = slotFor(meal.type).icon;
                  return (
                    <li key={meal.id} className="flex items-start gap-3.5 py-4 first:pt-0 last:pb-0">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-tile-rose">
                        <SlotIcon aria-hidden className="h-5 w-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-caption1 text-foreground-secondary">{slotFor(meal.type).label}</p>
                        <p className="text-headline">{meal.name}</p>
                        <p className="mt-0.5 text-footnote tabular-nums text-foreground-secondary">
                          {meal.calories} kcal, {meal.protein} g protein
                          {meal.region && `, ${meal.region}`}
                        </p>
                      </div>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={`Remove ${meal.name}`}
                        onClick={() => setDraft((current) => current.filter((m) => m.id !== meal.id))}
                      >
                        <X />
                      </Button>
                    </li>
                  );
                })}
              </ul>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button size="lg" onClick={save} disabled={busy !== null || !patient}>
                  {busy === "saving" ? <Loader2 className="animate-spin" /> : <Save />} Save and follow it
                </Button>
                <Button size="lg" variant="ghost" onClick={() => setDraft([])}>
                  <RefreshCw /> Start over
                </Button>
              </div>
            </Tile>
          </>
        )}
      </div>
    </div>
  );
}
