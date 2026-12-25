// "My Kitchen" — the patient records what food they already have at home and
// what they plan to buy. Their doctor reads this from the Food Explorer, so
// plans can be built around what is actually available.
//
// It is a tab inside My plan rather than a page of its own, because the kitchen
// list is the input to a plan.

import React, { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tile } from "@/components/ui/tile";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  ShoppingCart,
  Plus,
  Trash2,
  Search,
  Loader2,
  Check,
  ChevronsUpDown,
} from "@/components/ui/icons";
import { cn } from "@/lib/utils";
import { useIngredientCatalog } from "@/hooks/useIngredientCatalog";
import {
  catalogSearchValue,
  type CatalogIngredient,
} from "@/services/ingredientCatalogService";
import { toast } from "sonner";
import { useApp } from "@/context/AppContext";
import {
  addPantryItem,
  deletePantryItem,
  fetchPantryItems,
  updatePantryItem,
  type PantryAvailability,
  type PantryItem,
} from "@/services/pantryService";
import { readCache, writeCache } from "@/lib/localCache";

const Count = ({ n }: { n: number }) => <span className="text-title3 tabular-nums">{n}</span>;

const pantryCacheKey = (patientId: string) => `pantry:${patientId}`;
export const pantryQueryKey = (patientId: string) => ["pantry", patientId];

const AVAILABILITY_LABEL: Record<PantryAvailability, string> = {
  at_home: "At home",
  to_buy: "To buy",
};

const PantryItemRow = ({
  item,
  onToggle,
  onDelete,
  busy,
}: {
  item: PantryItem;
  onToggle: (item: PantryItem) => void;
  onDelete: (item: PantryItem) => void;
  busy: boolean;
}) => {
  const atHome = item.availability === "at_home";
  return (
    <li className="flex items-center gap-2 rounded-2xl bg-white/60 py-2 pl-4 pr-1.5">
      <div className="min-w-0 flex-1">
        <p className="text-subhead font-semibold first-letter:uppercase">{item.foodName}</p>
        {(item.quantity || item.notes) && (
          <p className="text-footnote opacity-80">{[item.quantity, item.notes].filter(Boolean).join(", ")}</p>
        )}
      </div>
      <Button size="sm" variant="ghost" className="shrink-0" disabled={busy} onClick={() => onToggle(item)}>
        {busy ? <Loader2 className="animate-spin" /> : atHome ? <ShoppingCart /> : <Check />}
        {atHome ? "Ran out" : "Bought"}
      </Button>
      <Button size="icon" variant="ghost" disabled={busy} aria-label={`Remove ${item.foodName}`} onClick={() => onDelete(item)}>
        <Trash2 />
      </Button>
    </li>
  );
};

export const PantryPanel: React.FC = () => {
  const { user } = useApp();
  const queryClient = useQueryClient();
  const patientId = user?.id ?? "";

  const [ingredient, setIngredient] = useState<CatalogIngredient | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [foodQuery, setFoodQuery] = useState("");
  const [quantity, setQuantity] = useState("");
  const [availability, setAvailability] = useState<PantryAvailability>("at_home");
  const [notes, setNotes] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<PantryItem | null>(null);
  const [search, setSearch] = useState("");

  const {
    data: items = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: pantryQueryKey(patientId),
    queryFn: async () => {
      const rows = await fetchPantryItems(patientId);
      // Mirror to localStorage so a refresh paints instantly instead of blank.
      writeCache(pantryCacheKey(patientId), rows);
      return rows;
    },
    enabled: !!patientId,
    // The pantry only changes when this patient edits it, so serve it from
    // cache and keep the last known list through a page refresh.
    staleTime: 5 * 60 * 1000,
    initialData: () =>
      patientId ? readCache<PantryItem[]>(pantryCacheKey(patientId)) ?? undefined : undefined,
    // Treat the cached copy as already stale so it paints instantly but is
    // still refreshed from Supabase on mount.
    initialDataUpdatedAt: 0,
  });

  const setItems = (next: PantryItem[]) => {
    queryClient.setQueryData(pantryQueryKey(patientId), next);
    writeCache(pantryCacheKey(patientId), next);
  };

  // The ingredient vocabulary comes from the recipe API, so anything a patient
  // can pick is something the doctor's recipe search can actually match.
  const { ingredients: catalog, source: catalogSource, isLoadingCatalog } =
    useIngredientCatalog();

  // cmdk's own filter would render every one of ~1000 entries; rank and cap
  // them instead. The catalogue arrives sorted by how many recipes use each
  // ingredient, so an empty query already shows the common foods first.
  const matches = useMemo(() => {
    const term = foodQuery.trim().toLowerCase();
    if (!term) return catalog.slice(0, 60);

    const scored: { entry: CatalogIngredient; score: number }[] = [];
    for (const entry of catalog) {
      const label = entry.label.toLowerCase();
      let score = 0;
      if (label.startsWith(term)) score = 3;
      else if (label.includes(term)) score = 2;
      else if (catalogSearchValue(entry).toLowerCase().includes(term)) score = 1;
      if (score > 0) scored.push({ entry, score });
    }

    return scored
      .sort(
        (a, b) =>
          b.score - a.score ||
          b.entry.frequency - a.entry.frequency ||
          a.entry.label.localeCompare(b.entry.label)
      )
      .slice(0, 60)
      .map((match) => match.entry);
  }, [catalog, foodQuery]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return items;
    return items.filter((item) => item.foodName.toLowerCase().includes(term));
  }, [items, search]);

  const atHome = filtered.filter((item) => item.availability === "at_home");
  const toBuy = filtered.filter((item) => item.availability === "to_buy");

  const handleAdd = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!patientId) return;

    if (!ingredient) {
      toast.error("Pick a food from the list first.");
      return;
    }
    const name = ingredient.label;

    const duplicate = items.find(
      (item) =>
        item.foodName.toLowerCase() === name.toLowerCase() &&
        item.availability === availability
    );
    if (duplicate) {
      toast.info(`${name} is already on your ${AVAILABILITY_LABEL[availability].toLowerCase()} list.`);
      return;
    }

    setIsAdding(true);
    try {
      const created = await addPantryItem(patientId, {
        foodName: name,
        searchTerm: ingredient.searchTerm,
        category: ingredient.category,
        quantity,
        availability,
        notes,
      });
      setItems([created, ...items]);
      setIngredient(null);
      setFoodQuery("");
      setQuantity("");
      setNotes("");
      toast.success(`${created.foodName} added to your ${AVAILABILITY_LABEL[created.availability].toLowerCase()} list.`);
    } catch (err) {
      console.error("Error adding pantry item:", err);
      toast.error(err instanceof Error ? err.message : "Could not add the item.");
    } finally {
      setIsAdding(false);
    }
  };

  const handleToggle = async (item: PantryItem) => {
    const next: PantryAvailability =
      item.availability === "at_home" ? "to_buy" : "at_home";
    setBusyItemId(item.id);
    try {
      const updated = await updatePantryItem(item.id, { availability: next });
      setItems(items.map((row) => (row.id === item.id ? updated : row)));
      toast.success(`Moved to ${AVAILABILITY_LABEL[next].toLowerCase()}.`);
    } catch (err) {
      console.error("Error updating pantry item:", err);
      toast.error(err instanceof Error ? err.message : "Could not move the item.");
    } finally {
      setBusyItemId(null);
    }
  };

  const handleDelete = async (item: PantryItem) => {
    setBusyItemId(item.id);
    try {
      await deletePantryItem(item.id);
      setItems(items.filter((row) => row.id !== item.id));
      toast.success(`${item.foodName} removed.`);
    } catch (err) {
      console.error("Error deleting pantry item:", err);
      toast.error(err instanceof Error ? err.message : "Could not remove the item.");
    } finally {
      setBusyItemId(null);
      setPendingDelete(null);
    }
  };

  const renderList = (list: PantryItem[], empty: string) => {
    if (isLoading && items.length === 0) {
      return (
        <div className="space-y-2">
          {[0, 1, 2].map((n) => (
            <Skeleton key={n} className="h-14 w-full rounded-2xl" />
          ))}
        </div>
      );
    }
    if (list.length === 0) {
      return <p className="rounded-2xl bg-white/40 px-4 py-6 text-center text-footnote">{search ? "No match here." : empty}</p>;
    }
    return (
      <ul className="space-y-2">
        {list.map((item) => (
          <PantryItemRow
            key={item.id}
            item={item}
            busy={busyItemId === item.id}
            onToggle={handleToggle}
            onDelete={setPendingDelete}
          />
        ))}
      </ul>
    );
  };

  return (
    <div className="bento items-start">
      {error && (
        <p role="alert" className="col-span-full rounded-2xl bg-destructive/10 px-4 py-3 text-footnote text-destructive">
          Your kitchen list didn't load. Check your connection and refresh.
        </p>
      )}

      <Tile
        title="Add a food"
        note="Your doctor plans around what you have at home."
        className="col-span-full"
        aside={
          catalogSource === "fallback" && !isLoadingCatalog ? (
            <span className="text-footnote text-foreground-secondary">Short food list, offline</span>
          ) : undefined
        }
      >
          <form onSubmit={handleAdd} className="grid grid-cols-2 gap-4 md:grid-cols-12">
            <div className="col-span-2 md:col-span-6">
              <Label>Food</Label>
              <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    role="combobox"
                    aria-expanded={pickerOpen}
                    className="mt-1 w-full justify-between font-normal"
                  >
                    {ingredient ? (
                      <span className="truncate">{ingredient.label}</span>
                    ) : (
                      <span className="text-muted-foreground">
                        Search all foods
                      </span>
                    )}
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  className="w-[--radix-popover-trigger-width] p-0"
                  align="start"
                >
                  <Command shouldFilter={false}>
                    <CommandInput
                      value={foodQuery}
                      onValueChange={setFoodQuery}
                      placeholder="Rice, methi, paneer"
                    />
                    <CommandList>
                      <CommandEmpty>
                        {isLoadingCatalog
                          ? "Loading the food list…"
                          : "No food by that name. Try a single ingredient, like rice."}
                      </CommandEmpty>
                      <CommandGroup
                        heading={foodQuery.trim() ? "Matches" : "Most used foods"}
                      >
                        {matches.map((option) => (
                          <CommandItem
                            key={option.searchTerm}
                            value={option.searchTerm}
                            onSelect={() => {
                              setIngredient(option);
                              setPickerOpen(false);
                            }}
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4",
                                ingredient?.searchTerm === option.searchTerm
                                  ? "opacity-100"
                                  : "opacity-0"
                              )}
                            />
                            <span className="flex-1 truncate">{option.label}</span>
                            <span className="ml-2 shrink-0 text-caption1 text-muted-foreground">
                              {option.category}
                            </span>
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>

            <div className="md:col-span-3">
              <Label htmlFor="pantry-quantity">Quantity</Label>
              <Input
                id="pantry-quantity"
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
                placeholder="2 kg"
                className="mt-1"
              />
            </div>

            <div className="md:col-span-3">
              <Label htmlFor="pantry-availability">List</Label>
              <Select
                value={availability}
                onValueChange={(value) => setAvailability(value as PantryAvailability)}
              >
                <SelectTrigger id="pantry-availability" className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="at_home">At home</SelectItem>
                  <SelectItem value="to_buy">To buy</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="col-span-2 md:col-span-9">
              <Label htmlFor="pantry-notes">Notes (optional)</Label>
              <Input
                id="pantry-notes"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Organic, expires next month"
                className="mt-1"
              />
            </div>

            <div className="col-span-2 flex items-end md:col-span-3">
              <Button
                type="submit"
                disabled={isAdding || !patientId || !ingredient}
                className="w-full"
              >
                {isAdding ? (
                  <Loader2 className="animate-spin" />
                ) : (
                  <Plus />
                )}
                Add food
              </Button>
            </div>
          </form>
      </Tile>

      <div className="col-span-full flex flex-wrap items-center justify-between gap-3 px-1 pt-2">
        <h2 className="text-title2">Your foods</h2>
        <div className="relative w-full sm:w-72">
          <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-tertiary" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Find a food in your lists"
            placeholder="Find a food"
            className="bg-card pl-10"
          />
        </div>
      </div>
      <Tile tone="leaf" title="At home" aside={<Count n={atHome.length} />} className="col-span-full md:col-span-3 xl:col-span-6">
        {renderList(atHome, "Nothing here yet. Add the foods you keep at home.")}
      </Tile>
      <Tile tone="marigold" title="To buy" aside={<Count n={toBuy.length} />} className="col-span-full md:col-span-3 xl:col-span-6">
        {renderList(toBuy, "Nothing to buy.")}
      </Tile>

      <AlertDialog
        open={!!pendingDelete}
        onOpenChange={(open) => !open && setPendingDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {pendingDelete?.foodName}?</AlertDialogTitle>
            <AlertDialogDescription>
              This takes it off your kitchen list. You can add it back any time.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => pendingDelete && handleDelete(pendingDelete)}
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default PantryPanel;
