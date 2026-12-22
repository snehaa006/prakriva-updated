// Building a plan from filters, and the ratings a patient leaves on a meal.
//
// The recipe API is patchy: a narrow search often comes back empty. So each
// meal is looked for with the strictest search first, and every fallback after
// it widens the net rather than failing.

import { supabase } from "@/lib/supabase";
import {
  DEFAULT_FILTERS,
  dayKey,
  recipeToMeal,
  type DietPlanDoc,
  type PlanFilters,
  type TrackedMeal,
} from "@/lib/dietPlan";
import {
  getRecipesByCalories,
  getRecipesByCuisine,
  getRecipesByDiet,
  getRecipesByIngredientsCategoriesTitle,
  type RecipeBasic,
} from "@/services/foodoscopeApi";

const TITLE_FOR: Record<string, string> = {
  breakfast: "breakfast",
  lunch: "rice,curry,dal,lunch",
  dinner: "dinner,soup,stew",
  snack: "snack,salad,smoothie",
};

const page = (upTo: number) => Math.floor(Math.random() * upTo) + 1;

/** The first search that returns anything. A search that throws counts as empty. */
async function firstNonEmpty(searches: (() => Promise<RecipeBasic[]>)[]): Promise<RecipeBasic[]> {
  for (const search of searches) {
    try {
      const found = await search();
      if (found.length > 0) return found;
    } catch {
      // Try the next, wider search.
    }
  }
  return [];
}

/** Applies a filter only while it still leaves something to choose from. */
const narrow = (recipes: RecipeBasic[], keep: (recipe: RecipeBasic) => boolean) => {
  const kept = recipes.filter(keep);
  return kept.length > 0 ? kept : recipes;
};

function matchFilters(recipes: RecipeBasic[], filters: PlanFilters): RecipeBasic[] {
  let left = recipes;
  if (filters.dietType) {
    left = narrow(left, (r) => (r as unknown as Record<string, unknown>)[filters.dietType] === "1");
  }
  left = narrow(left, (r) => {
    const calories = Number(r.Calories || r["Energy (kcal)"] || 0);
    return calories >= filters.minCalories * 0.5 && calories <= filters.maxCalories * 2;
  });
  if (filters.minProtein > 0 || filters.maxProtein < 40) {
    left = narrow(left, (r) => {
      const protein = Number(r["Protein (g)"] || 0);
      return protein >= filters.minProtein && protein <= filters.maxProtein;
    });
  }
  if (filters.cookTime !== "any") {
    const longest = filters.cookTime === "quick" ? 30 : 60;
    left = narrow(left, (r) => {
      const minutes = parseInt(r.cook_time || r.total_time?.toString() || "0");
      return minutes > 0 && minutes <= longest;
    });
  }
  return left;
}

/** One meal per slot asked for. Slots with no recipe at all are left out. */
export async function draftPlan(filters: PlanFilters): Promise<TrackedMeal[]> {
  const wanted = filters.mealTypes.length > 0 ? filters.mealTypes : DEFAULT_FILTERS.mealTypes;
  const meals: TrackedMeal[] = [];

  for (const [index, mealType] of wanted.entries()) {
    // The recipe API rate-limits, so the calls are spaced out.
    if (index > 0) await new Promise((resolve) => setTimeout(resolve, 1500));

    const recipes = await firstNonEmpty([
      () =>
        getRecipesByIngredientsCategoriesTitle({
          limit: 10,
          page: page(3),
          title: TITLE_FOR[mealType] ?? TITLE_FOR.snack,
          ...(filters.excludeIngredients ? { excludeIngredients: filters.excludeIngredients } : {}),
        }),
      async () => (filters.region ? (await getRecipesByCuisine(filters.region, page(3), 10)).data || [] : []),
      async () => (filters.dietType ? (await getRecipesByDiet(filters.dietType, 10, page(3))).data || [] : []),
      async () => (await getRecipesByCalories(filters.minCalories, filters.maxCalories, 10, page(5))).data || [],
    ]);
    if (recipes.length === 0) continue;

    const matches = matchFilters(recipes, filters);
    meals.push(recipeToMeal(matches[Math.floor(Math.random() * matches.length)], mealType as TrackedMeal["type"]));
  }
  return meals;
}

/** Stores a drafted day as a plan of the patient's own. */
export async function savePlan(
  patient: { id: string; name?: string },
  meals: TrackedMeal[],
  filters: PlanFilters,
): Promise<DietPlanDoc> {
  const slot = (type: TrackedMeal["type"]) =>
    meals
      .filter((meal) => meal.type === type)
      .map((meal) => ({
        Food_Item: meal.name,
        Calories: String(meal.calories),
        Protein: String(meal.protein),
        Carbs: String(meal.carbs),
        Fat: String(meal.fat),
        Region: meal.region,
        cook_time: meal.cookTime,
        Recipe_id: meal.recipeId,
      }));

  const plan = {
    patient_id: patient.id,
    patient_name: patient.name || "Patient",
    plan_duration: "Daily",
    plan_type: "self-created",
    source: "patient-self-service",
    active_filter: "Daily",
    total_meals: meals.length,
    filters: { ...filters },
    meals: {
      Daily: { Breakfast: slot("breakfast"), Lunch: slot("lunch"), Snack: slot("snack"), Dinner: slot("dinner") },
    },
  };
  const { data, error } = await supabase.from("diet_plans").insert(plan).select("id, created_at").single();
  if (error) throw error;

  return {
    id: data.id,
    patientName: plan.patient_name,
    planDuration: plan.plan_duration,
    planType: plan.plan_type,
    meals: plan.meals,
    createdAt: data.created_at,
    totalMeals: plan.total_meals,
    activeFilter: plan.active_filter,
    source: plan.source,
  };
}

export interface MealRating {
  digestion: number;
  mood: number;
  energy: number;
  notes: string;
}

/** How a meal felt. The doctor reads these next to the plan. */
export async function rateMeal(
  patient: { id: string; name?: string },
  meal: TrackedMeal,
  rating: MealRating,
): Promise<void> {
  const { error } = await supabase.from("meal_feedback").insert({
    patient_id: patient.id,
    patient_name: patient.name || "Patient",
    meal_id: meal.id,
    meal_name: meal.name,
    digestion_rating: rating.digestion,
    mood_rating: rating.mood,
    energy_rating: rating.energy,
    notes: rating.notes,
    date: dayKey(),
  });
  if (error) throw error;
}

/** Foods the patient said they can't have, to pre-fill the exclusions. */
export async function fetchAllergies(patientId: string): Promise<string[]> {
  const { data } = await supabase
    .from("patients")
    .select("allergies, assessment_data")
    .eq("id", patientId)
    .maybeSingle();
  const assessment = (data?.assessment_data ?? {}) as { allergies?: string[] };
  return assessment.allergies || data?.allergies || [];
}
