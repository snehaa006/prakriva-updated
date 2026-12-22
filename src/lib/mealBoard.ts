// A diet plan as a board: meals by day and by time of day.
//
// `diet_plans.meals` holds one of three shapes, depending on what wrote it:
// `{ Daily }` (a patient's own plan), `{ Daily, Weekly }` (the plan builder) and
// `{ days: [] }` (older generated plans). This reads all of them into one board,
// so the builder, the charts page and the patient's day can't disagree.

import type { GeneratedDietChart } from "@/services/dietChartService";

export const SLOTS = ["Breakfast", "Lunch", "Snack", "Dinner"] as const;
export type Slot = (typeof SLOTS)[number];
export const WEEK = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;
export type WeekDay = (typeof WEEK)[number];

/** Same meals every day, or a different menu for each day of the week. */
export type BoardMode = "Daily" | "Weekly";

export interface BoardFood {
  Food_Item: string;
  Calories: string | number;
  Protein: string | number;
  Carbs: string | number;
  Fat: string | number;
  Recipe_id?: string;
  time?: string;
  [extra: string]: unknown;
}
export type DayMeals = Record<Slot, BoardFood[]>;
export interface Board {
  Daily: DayMeals;
  Weekly: Record<string, DayMeals>;
}

export const emptyDay = (): DayMeals => ({ Breakfast: [], Lunch: [], Snack: [], Dinner: [] });
export const emptyBoard = (): Board => ({
  Daily: emptyDay(),
  Weekly: Object.fromEntries(WEEK.map((day) => [day, emptyDay()])),
});

const slotOf = (mealType: string): Slot => {
  const type = mealType.toLowerCase();
  if (type.includes("breakfast")) return "Breakfast";
  if (type.includes("lunch")) return "Lunch";
  if (type.includes("dinner")) return "Dinner";
  return "Snack";
};

const readDay = (stored: unknown): DayMeals => {
  const day = emptyDay();
  for (const [name, foods] of Object.entries((stored ?? {}) as Record<string, unknown>)) {
    if (Array.isArray(foods)) day[slotOf(name)].push(...(foods as BoardFood[]));
  }
  return day;
};

/** Reads whatever is in `diet_plans.meals`. */
export const readBoard = (meals: unknown): Board => {
  const stored = (meals ?? {}) as { Daily?: unknown; Weekly?: Record<string, unknown>; days?: StoredDay[] };
  const board = emptyBoard();
  if (Array.isArray(stored.days)) {
    stored.days.forEach((day, index) => {
      const name = WEEK.find((d) => day.dayLabel?.toLowerCase().includes(d.toLowerCase())) ?? WEEK[index % 7];
      // Two weeks of a fortnight share a weekday; the first one stands.
      if (dayCount(board.Weekly[name]) > 0) return;
      for (const meal of day.meals ?? []) {
        board.Weekly[name][slotOf(meal.mealType ?? "")].push({
          ...meal,
          Food_Item: meal.recipeName || "Unnamed recipe",
          Calories: meal.calories || meal.actualCalories || 0,
          Protein: meal.protein ?? 0,
          Carbs: meal.carbs ?? 0,
          Fat: meal.fat ?? 0,
          Recipe_id: meal.recipeId ?? "",
          Region: meal.region ?? "",
          cook_time: meal.cookTime ?? "",
        });
      }
    });
    return board;
  }
  board.Daily = readDay(stored.Daily);
  for (const day of WEEK) board.Weekly[day] = readDay(stored.Weekly?.[day]);
  return board;
};

interface StoredDay {
  dayLabel?: string;
  meals?: {
    mealType?: string;
    recipeName?: string;
    calories?: number;
    actualCalories?: number;
    protein?: number;
    carbs?: number;
    fat?: number;
    recipeId?: string;
    region?: string;
    cookTime?: string;
    time?: string;
  }[];
}

/** A freshly generated chart, laid out on the week. */
export const boardFromChart = (chart: Pick<GeneratedDietChart, "days">): Board => {
  const board = emptyBoard();
  for (const day of chart.days) {
    const name = WEEK.find((d) => d === day.dayLabel);
    if (!name) continue;
    for (const { recipe, ...meal } of day.meals) {
      board.Weekly[name][slotOf(meal.mealType)].push({
        Food_Item: recipe.Recipe_title || "Unnamed recipe",
        Calories: recipe.Calories ?? meal.actualCalories ?? 0,
        Protein: recipe["Protein (g)"] ?? 0,
        Carbs: recipe["Carbohydrate, by difference (g)"] ?? 0,
        Fat: recipe["Total lipid (fat) (g)"] ?? 0,
        Region: recipe.Region || "",
        cook_time: recipe.cook_time || "",
        Recipe_id: recipe.Recipe_id || recipe._id || "",
        mealType: meal.mealType,
        label: meal.label,
        time: meal.time,
      });
    }
  }
  return board;
};

export const dayCount = (day: DayMeals): number => SLOTS.reduce((sum, slot) => sum + day[slot].length, 0);

/** Which way a stored plan should be read. Trusts the meals over the flag. */
export const modeOf = (board: Board, flag?: string | null): BoardMode => {
  const weekly = WEEK.some((day) => dayCount(board.Weekly[day]) > 0);
  if (!weekly) return "Daily";
  return flag === "Daily" && dayCount(board.Daily) > 0 ? "Daily" : "Weekly";
};

/** The menu for one weekday. */
export const menuFor = (board: Board, mode: BoardMode, day: WeekDay): DayMeals => (mode === "Daily" ? board.Daily : board.Weekly[day]);

export const mealCount = (board: Board, mode: BoardMode): number =>
  mode === "Daily" ? dayCount(board.Daily) : WEEK.reduce((sum, day) => sum + dayCount(board.Weekly[day]), 0);

const amount = (value: unknown): number => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};
export interface Totals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}
export const totals = (foods: BoardFood[]): Totals => ({
  calories: Math.round(foods.reduce((s, f) => s + amount(f.Calories), 0)),
  protein: Math.round(foods.reduce((s, f) => s + amount(f.Protein), 0)),
  carbs: Math.round(foods.reduce((s, f) => s + amount(f.Carbs), 0)),
  fat: Math.round(foods.reduce((s, f) => s + amount(f.Fat), 0)),
});
export const dayTotals = (day: DayMeals): Totals => totals(SLOTS.flatMap((slot) => day[slot]));

const withDay = (board: Board, mode: BoardMode, day: WeekDay, menu: DayMeals): Board =>
  mode === "Daily" ? { ...board, Daily: menu } : { ...board, Weekly: { ...board.Weekly, [day]: menu } };

export const addFood = (board: Board, mode: BoardMode, day: WeekDay, slot: Slot, food: BoardFood): Board => {
  const menu = menuFor(board, mode, day);
  return withDay(board, mode, day, { ...menu, [slot]: [...menu[slot], food] });
};
export const removeFood = (board: Board, mode: BoardMode, day: WeekDay, slot: Slot, index: number): Board => {
  const menu = menuFor(board, mode, day);
  return withDay(board, mode, day, { ...menu, [slot]: menu[slot].filter((_, i) => i !== index) });
};
/** Moves a food within the day, keeping its details. */
export const moveFood = (board: Board, mode: BoardMode, day: WeekDay, from: { slot: Slot; index: number }, to: { slot: Slot; index: number }): Board => {
  const menu = menuFor(board, mode, day);
  const food = menu[from.slot][from.index];
  if (!food) return board;
  const lifted = { ...menu, [from.slot]: menu[from.slot].filter((_, i) => i !== from.index) };
  const target = [...lifted[to.slot]];
  // A set time belongs to the slot it was planned for.
  target.splice(to.index, 0, from.slot === to.slot ? food : { ...food, time: undefined, mealType: undefined, label: undefined });
  return withDay(board, mode, day, { ...lifted, [to.slot]: target });
};
/** Puts one day's menu on every day of the week. */
export const repeatDay = (board: Board, day: WeekDay): Board => ({
  ...board,
  Weekly: Object.fromEntries(WEEK.map((d) => [d, structuredClone(board.Weekly[day])])),
});

/** The first thing on `avoid` that a food's name mentions, or null. */
export const clashWith = (name: string, avoid: string[]): string | null => {
  const words = name.toLowerCase();
  return avoid.find((item) => item.length > 2 && new RegExp(`\\b${item.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(s|es)?\\b`).test(words)) ?? null;
};
