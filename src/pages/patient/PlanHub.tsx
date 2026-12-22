// My plan: today's meals, making a new plan, how the week went, and the kitchen.
//
// Today's meals and an opened meal sit side by side, so logging a whole day is
// a matter of working down the list. The tab lives in the URL, as does the
// open meal, so other pages can link straight to either.

import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { CalendarDays, Check, ChevronRight, Plus, Refrigerator, Sparkles, TrendingUp, X } from "lucide-react";
import { toast } from "sonner";

import { ListDetail } from "@/components/layout/ListDetail";
import { PantryPanel } from "@/components/patient/PantryPanel";
import { MealVine } from "@/components/patient/plan/MealVine";
import { MealDetail } from "@/components/patient/plan/MealDetail";
import { PlanBuilder } from "@/components/patient/plan/PlanBuilder";
import { PlanProgress } from "@/components/patient/plan/PlanProgress";
import { useRecipeViewer } from "@/components/patient/RecipeViewer";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState, LoadingState } from "@/components/ui/state";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tile } from "@/components/ui/tile";
import { useApp } from "@/context/AppContext";
import { useDietPlan } from "@/context/DietPlanContext";
import { describePlanSource, slotFor, type TrackedMeal } from "@/lib/dietPlan";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "plans", label: "Meals", icon: CalendarDays },
  { id: "create", label: "New plan", icon: Sparkles },
  { id: "progress", label: "Progress", icon: TrendingUp },
  { id: "kitchen", label: "Kitchen", icon: Refrigerator },
] as const;
type HubTab = (typeof TABS)[number]["id"];

const isHubTab = (value: string | null): value is HubTab => TABS.some((tab) => tab.id === value);

const STATUS_WORD = { eaten: "Eaten", skipped: "Skipped", pending: "" } as const;

function MealButton({ meal, selected, onSelect }: { meal: TrackedMeal; selected: boolean; onSelect: () => void }) {
  const SlotIcon = slotFor(meal.type).icon;
  return (
    <li>
      <button
        onClick={onSelect}
        aria-pressed={selected}
        className={cn(
          "press flex w-full items-center gap-3.5 rounded-2xl p-3.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          selected ? "bg-secondary" : "[@media(hover:hover)]:hover:bg-muted"
        )}
      >
        <span
          className={cn(
            "flex h-12 w-12 shrink-0 items-center justify-center rounded-full",
            meal.status === "eaten" ? "bg-primary text-primary-foreground" : "bg-tile-rose"
          )}
        >
          {meal.status === "eaten" ? (
            <Check className="h-5 w-5" strokeWidth={2.5} />
          ) : meal.status === "skipped" ? (
            <X className="h-5 w-5" />
          ) : (
            <SlotIcon className="h-5 w-5" />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-caption1 text-foreground-secondary">
            {meal.time}
            {meal.status !== "pending" && `, ${STATUS_WORD[meal.status].toLowerCase()}`}
          </span>
          <span className="block text-headline">{meal.name}</span>
          <span className="block text-footnote tabular-nums text-foreground-secondary">{meal.calories} kcal</span>
        </span>
        <ChevronRight aria-hidden className="h-5 w-5 shrink-0 text-foreground-tertiary" />
      </button>
    </li>
  );
}

const PlanHub = () => {
  const { user } = useApp();
  const { plans, activePlan, loadingPlans, activatePlan, addPlan, todaysMeals, todayStats, updateMealStatus, trackingHistory } =
    useDietPlan();
  const recipe = useRecipeViewer();
  const patient = useMemo(() => (user?.id ? { id: user.id, name: user.name } : null), [user?.id, user?.name]);

  const [params, setParams] = useSearchParams();
  const tabParam = params.get("tab");
  const tab: HubTab = isHubTab(tabParam) ? tabParam : "plans";
  const setTab = useCallback((next: string) => setParams(next === "plans" ? {} : { tab: next }, { replace: true }), [setParams]);

  const chosenId = params.get("meal");
  const chosen = todaysMeals.find((meal) => meal.id === chosenId);
  // With no meal picked, a wide screen shows the next one due.
  const shown = chosen ?? todaysMeals.find((meal) => meal.status === "pending") ?? todaysMeals[0];

  const planLine = activePlan
    ? `${activePlan.source === "personalized-diet-chart" ? "Your doctor's plan" : "A plan you made"}, started ${new Date(
        activePlan.createdAt
      ).toLocaleDateString("en-IN", { day: "numeric", month: "long" })}`
    : "Pick a plan below to see today's meals";

  const meals = (
    <div className="grid gap-stack">
      <Tile
        title="Today's meals"
        aside={<span className="text-footnote font-semibold tabular-nums">{todayStats.pending} left</span>}
      >
        {todaysMeals.length === 0 ? (
          <EmptyState title="Nothing planned today" description="This plan has no meals for today. Pick another one below." />
        ) : (
          <ul className="-mx-3.5 -mb-2 space-y-1">
            {todaysMeals.map((meal) => (
              <MealButton
                key={meal.id}
                meal={meal}
                selected={meal.id === shown?.id}
                onSelect={() => setParams({ meal: meal.id }, { replace: true })}
              />
            ))}
          </ul>
        )}
      </Tile>

      <Tile
        tone="lilac"
        title="Your plans"
        aside={
          <Button size="sm" variant="ghost" className="-mr-2 -mt-1.5" onClick={() => setTab("create")}>
            <Plus /> New
          </Button>
        }
      >
        <ul className="space-y-2">
          {plans.map((plan) => {
            const active = plan.id === activePlan?.id;
            return (
              <li key={plan.id}>
                <button
                  aria-pressed={active}
                  onClick={() => {
                    if (active) return;
                    activatePlan(plan);
                    setParams({}, { replace: true });
                    toast.success("You're following this plan now.");
                  }}
                  className={cn(
                    "press flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active ? "bg-night text-night-foreground" : "bg-white/60 [@media(hover:hover)]:hover:bg-white/90"
                  )}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-subhead font-semibold">{describePlanSource(plan)}</span>
                    <span className="block text-footnote opacity-80">
                      {plan.totalMeals} meals, from{" "}
                      {new Date(plan.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                    </span>
                  </span>
                  <span className="shrink-0 text-footnote font-semibold">{active ? "Following" : "Follow"}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </Tile>
    </div>
  );

  return (
    <div className="page">
      <Tabs value={tab} onValueChange={setTab}>
        <PageHeader
          title="My plan"
          actions={
            <TabsList className="flex w-full md:inline-flex md:w-auto">
              {TABS.map(({ id, label, icon: Icon }) => (
                <TabsTrigger key={id} value={id} className="flex-1 px-2.5 sm:px-5">
                  <Icon aria-hidden className="hidden h-4 w-4 sm:block" /> {label}
                </TabsTrigger>
              ))}
            </TabsList>
          }
          className="md:items-center"
        />

        <TabsContent value="plans">
          {loadingPlans && plans.length === 0 ? (
            <LoadingState label="Getting your plan" />
          ) : plans.length === 0 ? (
            <Tile tone="rose">
              <EmptyState
                title="You don't have a plan yet"
                description="Make a day of meals yourself, or ask a doctor to put a plan together for you."
                action={<Button onClick={() => setTab("create")}>Make a plan</Button>}
              />
            </Tile>
          ) : (
            <div className="grid gap-stack">
              <MealVine
                meals={todaysMeals}
                stats={todayStats}
                plan={planLine}
                onOpen={(id) => setParams({ meal: id }, { replace: true })}
              />
              <ListDetail
                list={meals}
                open={Boolean(chosen)}
                onClose={() => setParams({}, { replace: true })}
                title={chosen?.name ?? "Meal"}
                detail={
                  shown ? (
                    <MealDetail
                      key={shown.id}
                      meal={shown}
                      patient={patient}
                      onStatus={(status) => updateMealStatus(shown.id, status)}
                      onRecipe={shown.recipeId ? () => recipe.open(shown.recipeId) : undefined}
                      recipeLoading={recipe.loading}
                    />
                  ) : (
                    <EmptyState title="No meal to show" description="Pick a plan with meals for today." />
                  )
                }
              />
            </div>
          )}
        </TabsContent>

        <TabsContent value="create">
          <PlanBuilder
            patient={patient}
            onSaved={(plan) => {
              addPlan(plan);
              setTab("plans");
            }}
          />
        </TabsContent>
        <TabsContent value="progress">
          <PlanProgress history={trackingHistory} today={todayStats} />
        </TabsContent>
        <TabsContent value="kitchen">
          <PantryPanel />
        </TabsContent>
      </Tabs>
      {recipe.element}
    </div>
  );
};

export default PlanHub;
