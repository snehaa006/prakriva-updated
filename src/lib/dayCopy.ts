// The words around a day of meals: the greeting, the times, and why the next
// meal matters.

import type { MealType } from "@/lib/dietPlan";

export const greeting = (hour = new Date().getHours()): string =>
  hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

/** "8:00 AM" reads as "8:00 am". */
export const shortTime = (time: string): string =>
  time.replace(/\s*([AaPp])\.?\s*[Mm]\.?$/, (_, m: string) => ` ${m.toLowerCase()}m`);

/** Why the next meal matters, in a sentence. */
export const nextMealLine = (type: MealType): string =>
  ({
    breakfast: "Breakfast is next. Something warm and light gets digestion going.",
    lunch: "Lunch is next. Make it the biggest meal of the day, while digestion is at its strongest.",
    snack: "A snack is next. Keep it small, so the next meal still feels welcome.",
    dinner: "Dinner is next. Keep it early and light, so it settles before sleep.",
  })[type];
