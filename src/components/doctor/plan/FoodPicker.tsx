import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Check, Plus } from "@/components/ui/icons";

import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useFoodContext, type Food } from "@/context/FoodContext";
import { clashWith, type BoardFood, type Slot } from "@/lib/mealBoard";
import { cn } from "@/lib/utils";

const SHOWN = 40;
type Dosha = "vata" | "pitta" | "kapha";

/** Does a food settle this dosha? The two food sources word it differently. */
const settles = (food: Food, dosha: Dosha) => {
  const effect = { vata: food.Dosha_Vata, pitta: food.Dosha_Pitta, kapha: food.Dosha_Kapha }[dosha]?.toLowerCase();
  return effect === "decreases" || effect === "pacifying";
};

export const toBoardFood = (food: Food): BoardFood => ({
  Food_Item: food.Food_Item,
  Calories: food.Calories,
  Protein: food.Protein,
  Carbs: food.Carbs,
  Fat: food.Fat,
  Region: food.Category,
  Recipe_id: /^\d+$/.test(food.id) ? food.id : "",
  Dosha_Vata: food.Dosha_Vata,
  Dosha_Pitta: food.Dosha_Pitta,
  Dosha_Kapha: food.Dosha_Kapha,
});

/** Search the food list and add to one meal. Stays open for the next one. */
export function FoodPicker({
  slot,
  avoid,
  dosha,
  vegetarian,
  onAdd,
  onClose,
}: {
  slot: Slot;
  /** Things this person can't have. Those foods are marked, not hidden. */
  avoid: string[];
  dosha: Dosha;
  vegetarian: boolean;
  onAdd: (food: BoardFood) => void;
  onClose: () => void;
}) {
  const { foods, selectedFoods } = useFoodContext();
  const [search, setSearch] = useState("");
  const [calming, setCalming] = useState(false);
  const [veg, setVeg] = useState(vegetarian);
  const [added, setAdded] = useState<string[]>([]);

  const words = search.trim().toLowerCase();
  const results = useMemo(() => {
    const seen = new Set<string>();
    const fits = (food: Food) => {
      const name = food.Food_Item.toLowerCase();
      if (words && !words.split(/\s+/).every((word) => name.includes(word))) return false;
      if (veg && food.Vegetarian !== "Yes") return false;
      if (calming && !settles(food, dosha)) return false;
      if (seen.has(name)) return false;
      seen.add(name);
      return true;
    };
    return {
      picked: selectedFoods.filter(fits),
      // Names that start with the search come first.
      rest: foods.filter(fits).sort((a, b) => Number(b.Food_Item.toLowerCase().startsWith(words)) - Number(a.Food_Item.toLowerCase().startsWith(words))),
    };
  }, [foods, selectedFoods, words, veg, calming, dosha]);

  const add = (food: BoardFood, key: string) => {
    onAdd(food);
    setAdded((current) => [...current, key]);
  };

  const row = (food: Food) => {
    const clash = clashWith(food.Food_Item, avoid);
    const times = added.filter((id) => id === food.id).length;
    return (
      <li key={food.id}>
        <button
          type="button"
          onClick={() => add(toBoardFood(food), food.id)}
          aria-label={`Add ${food.Food_Item}${clash ? `, contains ${clash}` : ""}`}
          className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        >
          <span className="min-w-0 flex-1">
            <span className="block text-subhead font-semibold">{food.Food_Item}</span>
            <span className="block text-footnote tabular-nums text-foreground-secondary">
              {Math.round(food.Calories)} kcal, {Math.round(food.Protein)} g protein
            </span>
            {clash && <span className="mt-1 inline-block rounded-full bg-tile-marigold px-2.5 py-0.5 text-caption1 font-semibold">Contains {clash}</span>}
          </span>
          <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full", times > 0 ? "bg-tile-leaf" : "bg-secondary")}>
            {times > 0 ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          </span>
        </button>
      </li>
    );
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="h-[min(88dvh,44rem)]">
        <DialogHeader>
          <DialogTitle>Add to {slot.toLowerCase()}</DialogTitle>
          <DialogDescription>Tap a food to add it. Add as many as you like.</DialogDescription>
        </DialogHeader>
        <Input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Khichdi, dal, dosa" aria-label="Search foods" />
        <div className="flex flex-wrap gap-1.5">
          <Chip on={veg} onClick={() => setVeg(!veg)}>
            Vegetarian
          </Chip>
          <Chip on={calming} onClick={() => setCalming(!calming)}>
            Settles {dosha}
          </Chip>
        </div>
        <div className="scroll-area -mx-3 min-h-0 flex-1 overflow-y-auto">
          {results.picked.length > 0 && (
            <>
              <h3 className="px-3 py-2 text-footnote text-foreground-secondary">Picked in Food explorer</h3>
              <ul>{results.picked.map(row)}</ul>
              <h3 className="px-3 pb-2 pt-4 text-footnote text-foreground-secondary">All foods</h3>
            </>
          )}
          <ul>{results.rest.slice(0, SHOWN).map(row)}</ul>
          {results.rest.length > SHOWN && <p className="px-3 py-3 text-footnote text-foreground-secondary">Search to narrow down {results.rest.length.toLocaleString("en-IN")} foods.</p>}
          {results.rest.length === 0 && results.picked.length === 0 && (
            <div className="px-3 py-6 text-subhead">
              <p>Nothing in the list matches{words ? ` “${search.trim()}”` : ""}.</p>
              {words && (
                <Button
                  variant="secondary"
                  className="mt-3"
                  onClick={() => {
                    add({ Food_Item: search.trim(), Calories: 0, Protein: 0, Carbs: 0, Fat: 0 }, "typed");
                    setSearch("");
                  }}
                >
                  Add it anyway, without nutrition
                </Button>
              )}
            </div>
          )}
        </div>
        <div className="flex items-center justify-between gap-3">
          <Button asChild variant="ghost" className="-ml-3">
            <Link to="/doctor/food-explorer">Open Food explorer</Link>
          </Button>
          <Button onClick={onClose}>Done</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
