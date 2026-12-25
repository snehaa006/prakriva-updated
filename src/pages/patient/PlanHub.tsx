// My plan: today's meals, making a new plan, how the week went, and the kitchen.
//
// The hero names the day's meals. One is open under it at full width, with how it
// felt beside it, and a row of times to move between them. The tab lives in the URL, as does the
// open meal, so other pages can link straight to either.

import { useCallback, useMemo, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { CalendarDays, Check, Plus, Refrigerator, Sparkles, TrendingUp, X } from "@/components/ui/icons";
import { toast } from "sonner";

import { PantryPanel } from "@/components/patient/PantryPanel";
import { PlanHero } from "@/components/patient/plan/PlanHero";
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
import { shortTime } from "@/lib/dayCopy";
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

/** Which meal is open, picked by its time. The hero above already names them all. */
function MealSwitch({ meals, shownId, onPick }: { meals: TrackedMeal[]; shownId?: string; onPick: (id: string) => void }) {
  return (
    <ul aria-label="Today's meals" className="grid grid-cols-[repeat(var(--n),minmax(0,1fr))] gap-1.5 sm:gap-2" style={{ "--n": meals.length } as React.CSSProperties}>
      {meals.map((meal) => {
        const on = meal.id === shownId;
        const Icon = meal.status === "eaten" ? Check : meal.status === "skipped" ? X : slotFor(meal.type).icon;
        return (
          <li key={meal.id} className="min-w-0">
            <button
              type="button"
              aria-pressed={on}
              aria-label={`${meal.name}, ${meal.time}${meal.status === "pending" ? "" : `, ${meal.status}`}`}
              onClick={() => onPick(meal.id)}
              className={cn(
                "press flex w-full flex-col items-center gap-1.5 whitespace-nowrap rounded-3xl px-1 pb-2.5 pt-1.5 lg:h-14 lg:flex-row lg:gap-3 lg:rounded-full lg:py-1.5 lg:pl-1.5 lg:pr-5 lg:text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                on ? "bg-night text-night-foreground" : "bg-card [@media(hover:hover)]:hover:bg-secondary",
              )}
            >
              <span className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-full", meal.status === "eaten" ? "bg-primary text-primary-foreground" : on ? "bg-white/15" : "bg-tile-rose")}>
                <Icon className="h-5 w-5" />
              </span>
              <span className="hidden text-subhead font-semibold lg:inline">{slotFor(meal.type).label}</span>
              <span className={cn("text-caption1 tabular-nums lg:ml-auto lg:pl-2 lg:text-footnote", on ? "text-night-muted" : "text-foreground-secondary")}>{shortTime(meal.time)}</span>
            </button>
          </li>
        );
      })}
    </ul>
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

  const opened = useRef<HTMLDivElement>(null);
  const openMeal = (id: string) => {
    setParams({ meal: id }, { replace: true });
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    opened.current?.scrollIntoView?.({ behavior: still ? "auto" : "smooth", block: "start" });
  };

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
              <PlanHero
                meals={todaysMeals}
                stats={todayStats}
                plan={planLine}
                onOpen={openMeal}
              />
              {shown && (
                <div ref={opened} className="grid scroll-mt-20 gap-stack">
                  <MealSwitch meals={todaysMeals} shownId={shown.id} onPick={(meal) => setParams({ meal }, { replace: true })} />
                  <MealDetail
                    key={shown.id}
                    meal={shown}
                    patient={patient}
                    onStatus={(status) => updateMealStatus(shown.id, status)}
                    onRecipe={shown.recipeId ? () => recipe.open(shown.recipeId) : undefined}
                    recipeLoading={recipe.loading}
                  />
                </div>
              )}
              <Tile
                title="Your plans"
                note={todaysMeals.length === 0 ? "The one you follow has no meals for today. Pick another." : undefined}
                aside={
                  <Button size="sm" variant="secondary" onClick={() => setTab("create")}>
                    <Plus /> New plan
                  </Button>
                }
              >
                <ul className="divide-y divide-border">
                  {plans.map((plan) => {
                    const active = plan.id === activePlan?.id;
                    return (
                      <li key={plan.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 py-4 first:pt-1 last:pb-0">
                        <span className="min-w-0 flex-1 basis-52 text-headline">{describePlanSource(plan)}</span>
                        <span className="text-subhead text-foreground-secondary sm:basis-32">{plan.totalMeals} meals</span>
                        <span className="text-subhead text-foreground-secondary sm:basis-44">
                          Since {new Date(plan.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "long" })}
                        </span>
                        <Button
                          size="sm"
                          variant={active ? "ghost" : "secondary"}
                          aria-pressed={active}
                          className={cn("min-w-28", active && "pointer-events-none text-primary")}
                          onClick={() => {
                            if (active) return;
                            activatePlan(plan);
                            setParams({}, { replace: true });
                            toast.success("You're following this plan now.");
                          }}
                        >
                          {active && <Check />} {active ? "Following" : "Follow"}
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              </Tile>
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
