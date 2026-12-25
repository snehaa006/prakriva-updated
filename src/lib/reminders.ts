// Reminders: the patient's own, and the ones that follow from the plan and
// the diary. Pure, so the timing rules can be tested without a clock.

import type { Appointment } from "@/lib/appointments";
import { MODE_LABELS } from "@/lib/appointments";
import type { TrackedMeal } from "@/lib/dietPlan";

export type ReminderKind = "medicine" | "movement" | "water" | "other";

/** One the patient set. */
export interface Reminder {
  id: string;
  title: string;
  kind: ReminderKind;
  /** 24-hour "HH:mm". */
  time: string;
  /** `Date.getDay()` numbers, Sunday being 0. */
  days: number[];
  note: string;
  on: boolean;
}

/** Something that happens today, whoever asked for it. */
export interface DayItem {
  id: string;
  title: string;
  note: string;
  kind: ReminderKind | "meal" | "visit";
  /** Minutes after midnight. */
  at: number;
  done: boolean;
}

/** Monday first, the way the app shows a week. */
export const WEEK: { day: number; short: string; name: string }[] = [
  { day: 1, short: "M", name: "Monday" },
  { day: 2, short: "T", name: "Tuesday" },
  { day: 3, short: "W", name: "Wednesday" },
  { day: 4, short: "T", name: "Thursday" },
  { day: 5, short: "F", name: "Friday" },
  { day: 6, short: "S", name: "Saturday" },
  { day: 0, short: "S", name: "Sunday" },
];
export const EVERY_DAY = WEEK.map(({ day }) => day);

/** "8:00 AM" or "08:00" as minutes after midnight. Null when it isn't a time. */
export const minutesOf = (time: string): number | null => {
  const match = /^\s*(\d{1,2}):(\d{2})\s*(am|pm)?/i.exec(time ?? "");
  if (!match) return null;
  let hour = Number(match[1]);
  const half = match[3]?.toLowerCase();
  if (half) hour = (hour % 12) + (half === "pm" ? 12 : 0);
  return hour * 60 + Number(match[2]);
};

/** 990 as "4:30 PM". */
export const clock = (minutes: number): string => {
  const hour = Math.floor(minutes / 60);
  return `${hour % 12 || 12}:${String(minutes % 60).padStart(2, "0")} ${hour < 12 ? "AM" : "PM"}`;
};

export const nowInMinutes = (now: Date = new Date()): number => now.getHours() * 60 + now.getMinutes();

/** "Every day", "Weekdays", or "Monday and Friday". */
export const describeDays = (days: number[]): string => {
  const on = WEEK.filter(({ day }) => days.includes(day));
  if (on.length === 7) return "Every day";
  if (on.length === 5 && !days.includes(0) && !days.includes(6)) return "Weekdays";
  if (on.length === 2 && days.includes(0) && days.includes(6)) return "Weekends";
  if (on.length === 6) return `Every day but ${WEEK.find(({ day }) => !days.includes(day))?.name}`;
  const names = on.map(({ name }) => (on.length > 2 ? name.slice(0, 3) : name));
  return names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
};

/** Everything happening today, in order. */
export const itemsToday = ({
  reminders,
  meals,
  visit,
  now = new Date(),
}: {
  reminders: Reminder[];
  meals: TrackedMeal[];
  /** A visit today, if there is one. */
  visit?: (Appointment & { doctorName?: string }) | null;
  now?: Date;
}): DayItem[] => {
  const current = nowInMinutes(now);
  const items: DayItem[] = [];
  for (const reminder of reminders) {
    const at = minutesOf(reminder.time);
    if (!reminder.on || at === null || !reminder.days.includes(now.getDay())) continue;
    items.push({ id: reminder.id, title: reminder.title, note: reminder.note, kind: reminder.kind, at, done: at < current });
  }
  for (const meal of meals) {
    const at = minutesOf(meal.time);
    if (at === null) continue;
    items.push({ id: `meal-${meal.id}`, title: meal.name, note: `${meal.calories} kcal`, kind: "meal", at, done: meal.status !== "pending" });
  }
  if (visit) {
    const at = minutesOf(visit.time);
    if (at !== null) {
      items.push({
        id: `visit-${visit.id}`,
        title: visit.doctorName ? `Visit with ${visit.doctorName}` : "Doctor's visit",
        note: `${MODE_LABELS[visit.mode]}, ${visit.duration} min`,
        kind: "visit",
        at,
        done: at + visit.duration < current,
      });
    }
  }
  return items.sort((a, b) => a.at - b.at);
};

/**
 * How far along today's items the clock is, counted in items: 1.5 is halfway in
 * time between the second and the third. Half an item before the first, and past the last.
 */
export const dayProgress = (items: Pick<DayItem, "at">[], now: number): number => {
  if (items.length === 0 || now < items[0].at) return -0.5;
  const last = items.reduce((found, item, i) => (item.at <= now ? i : found), 0);
  if (last === items.length - 1) return last + 0.5;
  return last + (now - items[last].at) / (items[last + 1].at - items[last].at);
};

/** A nudge still counts for this long after its minute, in case the tab was asleep. */
const GRACE_MINUTES = 10;

/** Items whose time has just come and that haven't been announced yet. */
export const dueNow = (items: DayItem[], announced: ReadonlySet<string>, now: Date = new Date()): DayItem[] => {
  const current = nowInMinutes(now);
  return items.filter(
    (item) =>
      !announced.has(item.id) &&
      current >= item.at &&
      current - item.at <= GRACE_MINUTES &&
      // The patient's own reminders are "done" as soon as their minute passes.
      (!item.done || (item.kind !== "meal" && item.kind !== "visit")),
  );
};

/** "now", "in 20 minutes", "in 2 hours". */
export const untilText = (at: number, now: Date = new Date()): string => {
  const left = at - nowInMinutes(now);
  if (left <= 0) return "now";
  if (left < 60) return `in ${left} minute${left === 1 ? "" : "s"}`;
  const hours = Math.floor(left / 60);
  const rest = left % 60;
  return rest === 0 ? `in ${hours} hour${hours === 1 ? "" : "s"}` : `in ${hours} h ${rest} min`;
};
