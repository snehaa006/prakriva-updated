// "Today": the one screen a patient opens every day.
//
// It answers, in this order: how is my day going, what do I eat next, and how
// am I doing otherwise. The garden window and the night tile hold the first
// two; every other tile is one reading that opens the page it came from.
//
// Detailed logging (how a meal was prepared, how digestion felt) lives under
// My plan. Both read the same state, so a meal ticked here is ticked there.

import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check } from "lucide-react";
import { toast } from "sonner";

import { ArcGauge, BloomWeek, CapsuleChart } from "@/components/charts";
import { DayWindow } from "@/components/patient/DayWindow";
import { MealRow } from "@/components/patient/MealRow";
import { useRecipeViewer } from "@/components/patient/RecipeViewer";
import { ShopSuggestions } from "@/components/shop/ShopSuggestions";
import { Button } from "@/components/ui/button";
import { EmptyState, LoadingState } from "@/components/ui/state";
import { Figure, Tile } from "@/components/ui/tile";
import { useApp } from "@/context/AppContext";
import { useDietPlan } from "@/context/DietPlanContext";
import { useCachedPageData } from "@/hooks/useCachedPageData";
import { describeDay, formatTime, MODE_LABELS } from "@/lib/appointments";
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
      <div className="h-2 overflow-hidden rounded-full bg-[var(--track)]">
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

const ON_NIGHT = "bg-white text-night hover:bg-rose-100";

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

  const weekBlooms = dates.map((date, i) => {
    const label = weekdayInitial(date);
    if (i === 6) return { label, done: todayStats.eaten, planned: todayStats.total };
    const day = trackingHistory[date] ?? trackingHistory[dayKey(new Date(`${date}T12:00:00`))];
    return { label, done: day?.eaten ?? 0, planned: day?.total ?? 0 };
  });

  return (
    <div className="page">
      <div className="bento">
        <DayWindow
          firstName={firstName}
          stage={week ? `Week ${week}` : stageText}
          meals={todaysMeals}
          stats={todayStats}
          onStatus={updateMealStatus}
          className="col-span-full xl:col-span-6 xl:row-span-2"
        />

        {/* The one thing to do now. */}
        {nextMeal ? (
          <Tile tone="night" title={`Up next, ${nextMeal.time}`} className="col-span-full min-h-52 xl:col-span-6">
            <div className="mt-auto">
              <p className="text-title1 text-balance">{nextMeal.name}</p>
              <p className="mt-2 text-footnote text-night-muted">
                {nextMeal.calories} kcal, {nextMeal.protein}g protein
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <Button className={ON_NIGHT} onClick={() => updateMealStatus(nextMeal.id, "eaten")}>
                  <Check /> Mark as eaten
                </Button>
                <Button
                  variant="ghost"
                  className="text-white hover:bg-white/10 hover:text-white"
                  onClick={() => updateMealStatus(nextMeal.id, "skipped")}
                >
                  Skip
                </Button>
              </div>
            </div>
          </Tile>
        ) : (
          <Tile tone="night" title={hasMeals ? "That's the day" : "Start here"} className="col-span-full min-h-52 xl:col-span-6">
            <div className="mt-auto">
              <p className="max-w-[24ch] text-title1 text-balance">
                {hasMeals ? "All your meals are logged. See you tomorrow." : "Choose what you'll eat this week."}
              </p>
              <Button
                className={`mt-5 ${ON_NIGHT}`}
                onClick={() => navigate(plans.length > 0 ? "/patient/plans" : "/patient/plans?tab=create")}
              >
                {hasMeals ? "Look at my plan" : plans.length > 0 ? "Choose a plan" : "Build a plan"}
              </Button>
            </div>
          </Tile>
        )}

        <Tile tone="marigold" title="Energy" className="md:col-span-3">
          <ArcGauge
            value={plannedKcal > 0 ? eatenKcal / plannedKcal : 0}
            label={`${eatenKcal} of ${plannedKcal} calories eaten`}
            className="mt-auto max-w-[13rem]"
          >
            <p className="text-title2 tabular-nums sm:text-figure-sm">{eatenKcal.toLocaleString("en-IN")}</p>
            <p className="mt-1 text-caption1">of {plannedKcal.toLocaleString("en-IN")} kcal</p>
          </ArcGauge>
          <div className="hidden grid-cols-3 gap-3 sm:grid">
            <Macro label="Protein" eaten={sum(eatenMeals, "protein")} planned={sum(todaysMeals, "protein")} />
            <Macro label="Carbs" eaten={sum(eatenMeals, "carbs")} planned={sum(todaysMeals, "carbs")} />
            <Macro label="Fat" eaten={sum(eatenMeals, "fat")} planned={sum(todaysMeals, "fat")} />
          </div>
        </Tile>

        {week ? (
          <Tile
            tone="lilac"
            title="Pregnancy"
            note={`${Math.max(0, 40 - week)} weeks to your due date`}
            to="/patient/health-check"
            className="md:col-span-3"
          >
            <Figure value={week} unit="weeks" />
            {/* Forty weeks, one dot each. */}
            <div aria-hidden className="grid grid-cols-8 gap-1.5 sm:grid-cols-10">
              {Array.from({ length: 40 }, (_, i) => (
                <span key={i} className={`aspect-square rounded-full ${i < week ? "bg-plum-600" : "bg-[var(--track)]"}`} />
              ))}
            </div>
          </Tile>
        ) : (
          <Tile
            tone="lilac"
            title="Water"
            to="/patient/lifestyle-tracker"
            className="md:col-span-3"
          >
            <Figure value={todayLog.waterGlasses} unit={`of ${todayLog.waterGoal} glasses`} />
            <div aria-hidden className="grid grid-cols-4 gap-2">
              {Array.from({ length: Math.min(12, todayLog.waterGoal) }, (_, i) => (
                <span key={i} className={`h-8 rounded-full ${i < todayLog.waterGlasses ? "bg-plum-600" : "bg-[var(--track)]"}`} />
              ))}
            </div>
          </Tile>
        )}

        <Tile title="Your week" note="One flower a day, one petal a meal" className="col-span-full xl:col-span-5">
          <BloomWeek days={weekBlooms} />
        </Tile>

        <Tile
          title="Sleep"
          to="/patient/lifestyle-tracker"
          aside={
            avgSleepHours !== null && (
              <span className="text-footnote font-semibold">{formatHours(avgSleepHours)} a night</span>
            )
          }
          className="col-span-full sm:col-span-1 md:col-span-3 xl:col-span-4"
        >
          <CapsuleChart
            label="Hours slept, last seven nights"
            max={10}
            className="text-plum-600"
            data={dates.map((date) => {
              const hours = logFor(date)?.sleepHours ?? null;
              return { label: weekdayInitial(date), value: hours, text: hours === null ? undefined : formatHours(hours) };
            })}
          />
        </Tile>

        <Tile
          tone="leaf"
          title="Next visit"
          to="/patient/consult-doctor"
          className="col-span-full min-h-44 sm:col-span-1 md:col-span-3"
        >
          <div className="mt-auto">
            <p className="text-title2 text-balance">{visit ? visit.doctorName : "Nothing booked"}</p>
            <p className="mt-1 text-footnote">
              {visit
                ? `${describeDay(visit.date)} at ${formatTime(visit.time)}, ${MODE_LABELS[visit.mode].toLowerCase()}`
                : "Find a doctor who knows your stage"}
            </p>
          </div>
        </Tile>

        {/* Every meal in full, with the occasional actions. */}
        <Tile
          title="Today's meals"
          aside={
            activePlan && (
              <Button variant="outline" size="sm" onClick={() => navigate("/patient/plans")}>
                {activePlan.source === "personalized-diet-chart" ? "Your doctor's plan" : "Your own plan"}
              </Button>
            )
          }
          className="col-span-full xl:col-span-8"
        >
          {!hasMeals ? (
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
          ) : (
            <ul className="-mx-2 -mb-2 grid gap-1.5">
              {todaysMeals.map((meal) => (
                <MealRow
                  key={meal.id}
                  meal={meal}
                  isNext={meal.id === nextMeal?.id}
                  onStatus={(status) => updateMealStatus(meal.id, status)}
                  onSwap={() => handleSwap(meal)}
                  onRate={() => navigate("/patient/plans")}
                  onRecipe={meal.recipeId ? () => recipe.open(meal.recipeId) : undefined}
                  recipeLoading={recipe.loading}
                  swap={
                    swappingMealId === meal.id
                      ? {
                          loading: loadingSwap,
                          options: swapOptions,
                          onPick: (option) => confirmSwap(meal, option),
                          onCancel: () => {
                            setSwappingMealId(null);
                            setSwapOptions([]);
                          },
                        }
                      : undefined
                  }
                />
              ))}
            </ul>
          )}
        </Tile>

        <div className="col-span-full grid content-start gap-stack md:grid-cols-2 xl:col-span-4 xl:grid-cols-1">
          {stage === "pregnancy" && (
            <Tile photo="/photos/garden.webp" title="Health check" to="/patient/health-check" className="min-h-44">
              <div className="mt-auto">
                <p className="text-title2 text-balance">
                  {!check
                    ? "Two minutes, six risks"
                    : check.result.highest_risk_condition && check.result.overall_risk_level !== "low"
                      ? `Keep an eye on ${CONDITION_LABELS[check.result.highest_risk_condition].toLowerCase()}`
                      : "Everything looked low risk"}
                </p>
                <p className="mt-1 text-footnote text-white/90">
                  {check
                    ? `Last checked ${describeDay(check.createdAt.slice(0, 10))}`
                    : "You haven't done one yet"}
                </p>
              </div>
            </Tile>
          )}
          <Tile tone="rose" title="Good to know">
            {!!profile?.allergies?.length && (
              <p className="rounded-xl bg-white/75 px-4 py-3 text-footnote">
                You're allergic to {profile.allergies.join(", ").toLowerCase()}. Swap any meal that has it.
              </p>
            )}
            <ul className="space-y-2.5 text-footnote">
              {stageInfo.tips.map((tip) => (
                <li key={tip} className="flex gap-2.5">
                  <span aria-hidden className="mt-[0.5em] h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                  {tip}
                </li>
              ))}
            </ul>
          </Tile>
          {/* Shopping sits last: this page is for her day, and the shop is a
              side door off it. */}
          <ShopSuggestions />
        </div>
      </div>

      {recipe.element}
    </div>
  );
};

export default Today;
