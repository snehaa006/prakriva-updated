import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Plus, Search } from "@/components/ui/icons";
import { toast } from "sonner";

import { PlatePicture } from "@/components/patient/pairing/PlatePicture";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Input } from "@/components/ui/input";
import { ON_PHOTO, PageHeader, PagePhoto } from "@/components/ui/page-header";
import { Tile } from "@/components/ui/tile";
import { EVERYDAY_FOODS, MAX_FOODS, plateFoodFromRecipe, readPlate, type Finding, type PlateFood } from "@/lib/foodPairing";
import { cn } from "@/lib/utils";
import { getRecipeByTitle, searchRecipeById } from "@/services/foodoscopeApi";

const EXAMPLE = ["Rajma", "Orange", "Milk"];

const andList = (names: string[]) =>
  names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

const verdictOf = (foods: PlateFood[], findings: Finding[]) => {
  const clashes = findings.filter((f) => f.kind === "clashes");
  const helps = findings.length - clashes.length;
  if (foods.length === 0) return { title: "What goes well together?", line: "Put a meal on the plate and see which foods help each other and which are better apart." };
  if (foods.length === 1) return { title: `What goes with ${foods[0].name.toLowerCase()}?`, line: "Add something else to see how the two get on." };
  if (clashes.length === 0)
    return helps > 0
      ? { title: "These go well together", line: "Each one makes the others more useful to you." }
      : { title: "Nothing to worry about", line: "These don't help or get in each other's way." };
  return helps > clashes.length
    ? { title: "Good, with one thing to change", line: "Most of this plate works. Look at the dotted line." }
    : { title: "Better apart", line: `Try ${andList(clashes[0].foods.map((name) => name.toLowerCase()))} at different times.` };
};

const FindingRow = ({ finding }: { finding: Finding }) => (
  <li className="space-y-1 border-t border-foreground/10 pt-4 first:border-0 first:pt-0">
    <h3 className="text-headline">{finding.title}</h3>
    <p className="text-subhead">{finding.why}</p>
    {finding.instead && <p className="text-subhead font-semibold">{finding.instead}</p>}
    <p className="text-footnote opacity-80">
      {andList(finding.foods)}. {finding.source === "ayurveda" ? "From Ayurveda." : "From nutrition science."}
    </p>
  </li>
);

const FoodCompatibility = () => {
  const [plate, setPlate] = useState<PlateFood[]>([]);
  const [query, setQuery] = useState("");
  const [term, setTerm] = useState("");
  const [adding, setAdding] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setTerm(query.trim()), 600);
    return () => clearTimeout(timer);
  }, [query]);

  const recipes = useQuery({
    queryKey: ["pairing-recipes", term.toLowerCase()],
    queryFn: () => getRecipeByTitle(term),
    enabled: term.length >= 3,
    staleTime: Infinity,
    retry: false,
  });

  const findings = useMemo(() => readPlate(plate), [plate]);
  const clashes = findings.filter((f) => f.kind === "clashes");
  const helps = findings.filter((f) => f.kind === "helps");
  const verdict = verdictOf(plate, findings);
  const everyday = EVERYDAY_FOODS.filter((food) => food.name.toLowerCase().includes(query.trim().toLowerCase()));
  const full = plate.length >= MAX_FOODS;

  const add = (food: PlateFood) => {
    if (plate.some((f) => f.id === food.id)) return setPlate(plate.filter((f) => f.id !== food.id));
    if (full) return void toast(`A plate holds ${MAX_FOODS}`, { description: "Take something off first." });
    setPlate([...plate, food]);
  };

  const addRecipe = async (id: string) => {
    if (full) return void toast(`A plate holds ${MAX_FOODS}`, { description: "Take something off first." });
    setAdding(id);
    try {
      const food = plateFoodFromRecipe(await searchRecipeById(id));
      setPlate((current) => (current.some((f) => f.id === food.id) ? current : [...current, food]));
      setQuery("");
    } catch {
      toast.error("That dish didn't load", { description: "Try it again, or pick an everyday food instead." });
    } finally {
      setAdding(null);
    }
  };

  return (
    <div className="page">
      <PageHeader title="Food pairing" description="Check a meal before you eat it." />

      <section className="relative isolate grid items-center gap-8 overflow-hidden rounded-3xl bg-night p-5 text-white sm:p-7 lg:grid-cols-[1fr_23rem] lg:p-8">
        <PagePhoto photo="meadow" />
        <div aria-live="polite" className="lg:self-end">
          <h2 className="max-w-[14ch] font-airy text-display-sm lg:text-display-lg">{verdict.title}</h2>
          <p className="mt-3 max-w-md text-subhead text-white/90">{verdict.line}</p>
          <div className="mt-6 flex flex-wrap gap-2">
            {plate.length === 0 ? (
              <Button className={ON_PHOTO.solid} onClick={() => setPlate(EVERYDAY_FOODS.filter((f) => EXAMPLE.includes(f.name)))}>
                Show me an example
              </Button>
            ) : (
              <Button variant="outline" className={ON_PHOTO.ghost} onClick={() => setPlate([])}>
                Clear the plate
              </Button>
            )}
          </div>
        </div>
        <PlatePicture foods={plate} findings={findings} onRemove={(id) => setPlate(plate.filter((f) => f.id !== id))} />
      </section>

      <div className="bento">
        <Tile title="Add a food" note="Up to five on one plate" className={cn("col-span-2 md:col-span-6", findings.length > 0 ? "xl:col-span-5" : "xl:col-span-12")}>
          <div className="relative">
            <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-secondary" />
            <Input type="search" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search foods and dishes" placeholder="Search a food or a dish" className="rounded-full pl-11" />
          </div>
          {everyday.length > 0 && (
            <div role="group" aria-label="Everyday foods" className="flex flex-wrap gap-1.5">
              {everyday.map((food) => (
                <Chip key={food.id} on={plate.some((f) => f.id === food.id)} onClick={() => add(food)}>
                  {food.name}
                </Chip>
              ))}
            </div>
          )}
          {term.length >= 3 && (
            <div className="space-y-2">
              <h3 className="text-footnote font-semibold">Dishes</h3>
              {recipes.isFetching ? (
                <p role="status" className="flex items-center gap-2 text-footnote text-foreground-secondary">
                  <Loader2 aria-hidden className="h-4 w-4 animate-spin" /> Looking for {term}
                </p>
              ) : recipes.isError ? (
                <p className="text-footnote text-foreground-secondary">
                  Dishes can't be searched right now. Everyday foods still work.{" "}
                  <button type="button" className="font-semibold underline underline-offset-4" onClick={() => void recipes.refetch()}>
                    Try again
                  </button>
                </p>
              ) : (recipes.data ?? []).length === 0 ? (
                <p className="text-footnote text-foreground-secondary">No dish is called that. Try one word of its name.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {(recipes.data ?? []).slice(0, 6).map((recipe) => (
                    <li key={recipe.Recipe_id}>
                      <button
                        type="button"
                        disabled={adding !== null}
                        onClick={() => void addRecipe(recipe.Recipe_id)}
                        className="flex min-h-12 w-full items-center justify-between gap-3 py-2 text-left text-subhead font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {recipe.Recipe_title}
                        {adding === recipe.Recipe_id ? <Loader2 aria-hidden className="h-4 w-4 animate-spin" /> : <Plus aria-hidden className="h-4 w-4 shrink-0" />}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </Tile>

        {findings.length > 0 && (
          <div className="col-span-2 flex flex-col gap-stack md:col-span-6 xl:col-span-7">
            {clashes.length > 0 && (
              <Tile tone="marigold" title="Better apart">
                <ul className="space-y-4">{clashes.map((f) => <FindingRow key={f.id} finding={f} />)}</ul>
              </Tile>
            )}
            {helps.length > 0 && (
              <Tile tone="leaf" title="Working together" className="flex-1">
                <ul className="space-y-4">{helps.map((f) => <FindingRow key={f.id} finding={f} />)}</ul>
              </Tile>
            )}
          </div>
        )}
      </div>
      <p className="px-1 text-footnote text-foreground-secondary">A guide, not a rule. If your doctor has told you something different, go with your doctor.</p>
    </div>
  );
};

export default FoodCompatibility;
