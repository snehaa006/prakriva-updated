// "Today": the one screen a patient opens every day.
//
// It answers, in this order: how is my day going, what do I eat next, and how
// am I doing otherwise. The hero holds the first two; every other tile is one
// reading that opens the page it came from.
//
// Detailed logging (how a meal was prepared, how digestion felt) lives under
// My plan. Both read the same state, so a meal ticked here is ticked there.

import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { CapsuleChart, Ruler, WeekMeals } from "@/components/charts";
import { DayDial } from "@/components/patient/DayDial";
import { TodayHero } from "@/components/patient/TodayHero";
import { MealPanels } from "@/components/patient/MealPanels";
import { useRecipeViewer } from "@/components/patient/RecipeViewer";
import { ShopSuggestions } from "@/components/shop/ShopSuggestions";
import { Button } from "@/components/ui/button";
import { EmptyState, LoadingState } from "@/components/ui/state";
import { Quiet, Statement } from "@/components/ui/statement";
import { Tile } from "@/components/ui/tile";
import { useApp } from "@/context/AppContext";
import { useDietPlan } from "@/context/DietPlanContext";
import { useCachedPageData } from "@/hooks/useCachedPageData";
import { dayInSentence, describeDay, formatTime } from "@/lib/appointments";
import { dayKey, recipeToMeal, type TrackedMeal } from "@/lib/dietPlan";
import { describeLifeStage, lifeStageInfo, resolveLifeStage } from "@/lib/lifeStage";
import { emptyDayLog, formatHours, lastNDates, weekdayInitial, weeklyAverages } from "@/lib/lifestyleLog";
import { isPreviewMode } from "@/lib/previewMode";
import { PREVIEW_PROFILE } from "@/lib/previewMockData";
import { supabase } from "@/lib/supabase";
import { gestationalWeekFromDueDate } from "@/services/diseaseDetectionService";
import {
  getRecipesByIngredientsCategoriesTitle,
  type RecipeBasic,
} from "@/services/foodoscopeApi";
import { loadPatientOverview } from "@/services/patientOverviewService";
import { CONDITION_LABELS } from "@/types/diseaseDetection";

interface PatientProfile {
  name: string;
  lifeStage: string;
  pregnancyTrimester?: string;
  dueDate?: string;
  allergies?: string[];
}

const fetchTodayProfile = async (
  patientId: string,
  fallbackName?: string
): Promise<PatientProfile | null> => {
  if (isPreviewMode()) return PREVIEW_PROFILE as PatientProfile;

  const { data, error } = await supabase
    .from("patients")
    .select("name, allergies, assessment_data")
    .eq("id", patientId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  const assessment = (data.assessment_data as Record<string, any>) || {};
  return {
    name: data.name || fallbackName || "Patient",
    lifeStage: assessment.lifeStage || "not_applicable",
    pregnancyTrimester: assessment.pregnancyTrimester,
    dueDate: assessment.dueDate,
    allergies: assessment.allergies || data.allergies || [],
  };
};

/** Protein, carbs and fat: eaten over planned. */
function Macro({ label, eaten, planned }: { label: string; eaten: number; planned: number }) {
  const share = planned > 0 ? Math.min(1, eaten / planned) : 0;
  return (
    <div className="min-w-0">
      <div className="h-[3px] overflow-hidden rounded-full bg-foreground/10">
        <div
          className="h-full rounded-full bg-foreground transition-[width] duration-sweep ease-ios"
          style={{ width: `${share * 100}%` }}
        />
      </div>
      <p className="mt-1.5 text-caption1">{label}</p>
      <p className="text-footnote font-bold tabular-nums">
        {Math.round(eaten)}
        <span className="font-medium opacity-80"> / {Math.round(planned)}g</span>
      </p>
    </div>
  );
}

const Today = () => {
  const navigate = useNavigate();
  const { user } = useApp();
  const {
    plans,
    activePlan,
    loadingPlans,
    todaysMeals,
    todayStats,
    trackingHistory,
    updateMealStatus,
    replaceMeal,
  } = useDietPlan();

  const recipe = useRecipeViewer();

  // Swap
  const [swappingMealId, setSwappingMealId] = useState<string | null>(null);
  const [swapOptions, setSwapOptions] = useState<RecipeBasic[]>([]);
  const [loadingSwap, setLoadingSwap] = useState(false);

  const { data: profile, isFirstLoad: loadingProfile } = useCachedPageData(
    ["patient-today-profile", user?.id ?? null],
    () => fetchTodayProfile(user!.id, user?.name),
    { enabled: !!user?.id }
  );

  const { data: overview } = useCachedPageData(
    ["patient-overview", user?.id ?? null],
    () => loadPatientOverview(user!.id),
    { enabled: !!user?.id, staleTime: 60 * 1000 }
  );

  const handleSwap = useCallback(async (meal: TrackedMeal) => {
    setSwappingMealId(meal.id);
    setSwapOptions([]);
    setLoadingSwap(true);
    try {
      const params: any = { limit: 6, page: Math.floor(Math.random() * 5) + 1 };
      if (meal.type === "breakfast") params.title = "breakfast";
      else if (meal.type === "lunch") params.title = "lunch,rice,curry";
      else if (meal.type === "dinner") params.title = "dinner,soup";
      else params.title = "snack,salad";

      const found = await getRecipesByIngredientsCategoriesTitle(params);
      const options = (found ?? []).filter((r) => r.Recipe_id !== meal.recipeId);
      setSwapOptions(options.slice(0, 5));
      if (options.length === 0) toast.info("No alternative recipes found right now.");
    } catch {
      toast.error("Could not load swap options");
    } finally {
      setLoadingSwap(false);
    }
  }, []);

  const confirmSwap = useCallback(
    (meal: TrackedMeal, replacement: RecipeBasic) => {
      replaceMeal(meal.id, recipeToMeal(replacement, meal.type));
      setSwappingMealId(null);
      setSwapOptions([]);
      toast.success(`Swapped to "${replacement.Recipe_title}"`);
    },
    [replaceMeal]
  );

  if (loadingProfile || loadingPlans) return <LoadingState label="Getting your day ready" />;

  const hasMeals = todaysMeals.length > 0;
  const firstName = (profile?.name || user?.name || "there").split(" ")[0];
  const eatenMeals = todaysMeals.filter((meal) => meal.status === "eaten");
  const nextMeal = todaysMeals.find((meal) => meal.status === "pending");
  const sum = (meals: TrackedMeal[], key: "calories" | "protein" | "carbs" | "fat") =>
    meals.reduce((total, meal) => total + (Number(meal[key]) || 0), 0);
  const eatenKcal = Math.round(sum(eatenMeals, "calories"));
  const plannedKcal = Math.round(sum(todaysMeals, "calories"));

  const logs = overview?.logs ?? [];
  const logFor = (date: string) => logs.find((log) => log.date === date);
  const dates = lastNDates(7);
  const { avgSleepHours } = weeklyAverages(logs);
  const todayLog = logFor(dates[6]) ?? emptyDayLog(dates[6]);

  const lifeStage = profile?.lifeStage || "not_applicable";
  const stage = resolveLifeStage(lifeStage);
  const stageInfo = lifeStageInfo(lifeStage);
  const stageText = describeLifeStage(lifeStage, profile?.pregnancyTrimester);
  const week = stage === "pregnancy" ? gestationalWeekFromDueDate(profile?.dueDate) : null;
  const visit = overview?.nextVisit;
  const check = overview?.lastCheck;

  const weekMeals = dates.map((date, i) => {
    const label = weekdayInitial(date);
    if (i === 6) return { label, done: todayStats.eaten, planned: todayStats.total };
    const day = trackingHistory[date] ?? trackingHistory[dayKey(new Date(`${date}T12:00:00`))];
    return { label, done: day?.eaten ?? 0, planned: day?.total ?? 0 };
  });

  const weekEaten = weekMeals.reduce((n, d) => n + d.done, 0);
  const weekPlanned = weekMeals.reduce((n, d) => n + d.planned, 0);

  return (
    <div className="page">
      <div className="bento">
        <TodayHero
          firstName={firstName}
          context={`${new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}. ${week ? `Week ${week}` : stageText}`}
          meals={todaysMeals}
          stats={todayStats}
          onStatus={updateMealStatus}
          planAction={{
            label: hasMeals ? "Look at my plan" : plans.length > 0 ? "Choose a plan" : "Build a plan",
            onClick: () => navigate(plans.length > 0 ? "/patient/plans" : "/patient/plans?tab=create"),
          }}
        />

        <Tile title="Your day" className="col-span-full xl:col-span-8">
          <div className="grid flex-1 items-center gap-x-10 gap-y-7 md:grid-cols-[minmax(0,21rem)_minmax(0,1fr)] 2xl:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
            <DayDial meals={todaysMeals} next={nextMeal} visit={visit?.date === dates[6] ? formatTime(visit.time) : undefined} />
            <div className="flex h-full flex-col justify-center gap-8">
              <Statement>
                {hasMeals ? (
                  <>
                    <Quiet>You've had</Quiet> {eatenKcal.toLocaleString("en-IN")} <Quiet>of the day's</Quiet> {plannedKcal.toLocaleString("en-IN")} kcal.{" "}
                  </>
                ) : (
                  <Quiet>Your meals fill this in once you follow a plan. </Quiet>
                )}
                {visit ? (
                  <>
                    <Quiet>You see</Quiet> {visit.doctorName} <Quiet>{dayInSentence(visit.date)} at</Quiet> {formatTime(visit.time)}.
                  </>
                ) : (
                  <Quiet>No visit is booked.</Quiet>
                )}
              </Statement>
              <div className="grid grid-cols-3 gap-4 sm:gap-6">
                <Macro label="Protein" eaten={sum(eatenMeals, "protein")} planned={sum(todaysMeals, "protein")} />
                <Macro label="Carbs" eaten={sum(eatenMeals, "carbs")} planned={sum(todaysMeals, "carbs")} />
                <Macro label="Fat" eaten={sum(eatenMeals, "fat")} planned={sum(todaysMeals, "fat")} />
              </div>
            </div>
          </div>
        </Tile>

        <div className="col-span-full grid gap-stack md:grid-cols-2 xl:col-span-4 xl:grid-cols-1">
          {week ? (
            <Tile tone="lilac" title="Pregnancy" to="/patient/health-check" className="sm:min-h-64">
              <div className="mt-auto">
                <p className="text-figure tabular-nums">Week {week}</p>
                <p className="mt-2 text-subhead">{Math.max(0, 40 - week)} weeks to your due date</p>
                <Ruler total={40} done={Math.min(40, week)} parts={["First", "Second", "Third"]} className="mt-6" />
              </div>
            </Tile>
          ) : (
            <Tile tone="lilac" title="Water" to="/patient/lifestyle-tracker" className="sm:min-h-64">
              <p className="mt-auto text-figure tabular-nums">{todayLog.waterGlasses}</p>
              <p className="text-subhead">of {todayLog.waterGoal} glasses today</p>
            </Tile>
          )}
          <Tile tone="night" title="Sleep" to="/patient/lifestyle-tracker" className="sm:min-h-64">
            <CapsuleChart
              label="Hours slept, last seven nights. The line marks eight hours."
              max={10}
              target={8}
              data={dates.map((date) => {
                const hours = logFor(date)?.sleepHours ?? null;
                return { label: weekdayInitial(date), value: hours, text: hours === null ? undefined : formatHours(hours) };
              })}
            />
            <p className="text-footnote text-night-muted">{avgSleepHours !== null ? `${formatHours(avgSleepHours)} a night this week. The line is eight.` : "The line is eight hours."}</p>
          </Tile>
        </div>

        {/* Every meal in full, with the occasional actions. */}
        {hasMeals ? (
          <MealPanels
            // On a phone the meals come straight after the hero.
            className="col-span-full max-sm:-order-1"
            meals={todaysMeals}
            nextId={nextMeal?.id}
            aside={
              activePlan && (
                <Button variant="outline" size="sm" onClick={() => navigate("/patient/plans")}>
                  {activePlan.source === "personalized-diet-chart" ? "Your doctor's plan" : "Your own plan"}
                </Button>
              )
            }
            onStatus={updateMealStatus}
            onSwap={handleSwap}
            onRate={() => navigate("/patient/plans")}
            onRecipe={(meal) => meal.recipeId && recipe.open(meal.recipeId)}
            recipeLoading={recipe.loading}
            swap={
              swappingMealId
                ? {
                    mealId: swappingMealId,
                    loading: loadingSwap,
                    options: swapOptions,
                    onPick: confirmSwap,
                    onCancel: () => {
                      setSwappingMealId(null);
                      setSwapOptions([]);
                    },
                  }
                : undefined
            }
          />
        ) : (
          <Tile title="Today's meals" className="col-span-full">
            <EmptyState
              title={plans.length > 0 ? "No plan chosen yet" : "You don't have a plan yet"}
              description={
                plans.length > 0
                  ? "Pick one of your plans and its meals will appear here each day."
                  : "Build one from a few preferences, or ask a doctor to write one for you."
              }
              action={
                <Button variant="outline" onClick={() => navigate("/patient/consult-doctor")}>
                  Find a doctor
                </Button>
              }
            />
          </Tile>
        )}

        {stage === "pregnancy" && (
          <Tile photo="/photos/garden.webp" title="Health check" to="/patient/health-check" className="col-span-full min-h-56 md:col-span-3 xl:col-span-4">
            <div className="mt-auto">
              <p className="text-title1 text-balance">
                {!check
                  ? "Two minutes, six risks"
                  : check.result.highest_risk_condition && check.result.overall_risk_level !== "low"
                    ? `Keep an eye on ${CONDITION_LABELS[check.result.highest_risk_condition].toLowerCase()}`
                    : "Everything looked low risk"}
              </p>
              <p className="mt-1.5 text-subhead text-white/90">
                {check ? `Last checked ${describeDay(check.createdAt.slice(0, 10))}` : "You haven't done one yet"}
              </p>
            </div>
          </Tile>
        )}
        <Tile title="Your week" className={stage === "pregnancy" ? "col-span-full md:col-span-3 xl:col-span-8" : "col-span-full"}>
          <div className="grid flex-1 gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
            <Statement className="self-end">
              {weekEaten} <Quiet>of</Quiet> {weekPlanned} meals <Quiet>eaten in the last seven days.</Quiet>
            </Statement>
            <WeekMeals days={weekMeals} />
          </div>
        </Tile>
        <Tile title="Good to know" className="col-span-full">
          {!!profile?.allergies?.length && (
            <Statement>
              <Quiet>You're allergic to</Quiet> {profile.allergies.join(", ").toLowerCase()}. <Quiet>Swap any meal that has it.</Quiet>
            </Statement>
          )}
          <ul className="mt-auto grid gap-x-8 gap-y-5 pt-4 sm:grid-cols-2 xl:grid-cols-4">
            {stageInfo.tips.map((tip) => (
              <li key={tip} className="border-t-2 border-foreground/10 pt-3.5 text-headline text-pretty">
                {tip}
              </li>
            ))}
          </ul>
        </Tile>
        {/* Shopping sits last: this page is for the day, and the shop is a side door off it. */}
        <ShopSuggestions className="col-span-full" />
      </div>

      {recipe.element}
    </div>
  );
};

export default Today;
