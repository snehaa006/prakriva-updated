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

/** Minutes past midnight for "8:00 AM", "8 am" or "20:30". Null when it isn't a time. */
export const minutesOf = (time: string): number | null => {
  const m = /^\s*(\d{1,2})(?::(\d{2}))?(?::\d{2})?\s*([ap])?/i.exec(time);
  if (!m) return null;
  const half = m[3]?.toLowerCase();
  const hour = half ? (Number(m[1]) % 12) + (half === "p" ? 12 : 0) : Number(m[1]);
  return hour < 24 ? hour * 60 + Number(m[2] ?? 0) : null;
};

/** "2h 10m", "2h" or "45m". */
export const untilText = (minutes: number): string =>
  [minutes >= 60 && `${Math.floor(minutes / 60)}h`, (minutes % 60 > 0 || minutes < 60) && `${minutes % 60}m`].filter(Boolean).join(" ");
