import { describe, expect, it } from "vitest";

import type { TrackedMeal } from "@/lib/dietPlan";
import { clock, dayProgress, describeDays, dueNow, EVERY_DAY, itemsToday, minutesOf, untilText, type Reminder } from "@/lib/reminders";

// A Monday, 10:05 in the morning.
const NOW = new Date(2026, 11, 21, 10, 5);

const reminder = (patch: Partial<Reminder> = {}): Reminder => ({
  id: "r1",
  title: "Iron tablet",
  kind: "medicine",
  time: "10:00",
  days: EVERY_DAY,
  note: "",
  on: true,
  ...patch,
});

const meal = (patch: Partial<TrackedMeal> = {}): TrackedMeal => ({
  id: "plan_1",
  name: "Khichdi",
  type: "lunch",
  time: "12:30 PM",
  calories: 480,
  protein: 18,
  carbs: 66,
  fat: 14,
  status: "pending",
  ...patch,
});

describe("times", () => {
  it("reads both clocks, including the hours around twelve", () => {
    expect(minutesOf("08:30")).toBe(510);
    expect(minutesOf("12:30 PM")).toBe(750);
    expect(minutesOf("12:15 AM")).toBe(15);
    expect(minutesOf("soon")).toBeNull();
  });

  it("writes them back the way the app shows time", () => {
    expect(clock(0)).toBe("12:00 AM");
    expect(clock(750)).toBe("12:30 PM");
  });

  it("says how long is left", () => {
    expect(untilText(605, NOW)).toBe("now");
    expect(untilText(606, NOW)).toBe("in 1 minute");
    expect(untilText(725, NOW)).toBe("in 2 hours");
  });
});

describe("describeDays", () => {
  it("names the common patterns", () => {
    expect(describeDays(EVERY_DAY)).toBe("Every day");
    expect(describeDays([1, 2, 3, 4, 5])).toBe("Weekdays");
    expect(describeDays([5, 1])).toBe("Monday and Friday");
    expect(describeDays([5, 1, 3])).toBe("Mon, Wed and Fri");
  });
});

describe("itemsToday", () => {
  it("puts reminders and meals in one ordered day", () => {
    const items = itemsToday({ reminders: [reminder({ time: "22:00" })], meals: [meal()], now: NOW });
    expect(items.map((item) => item.title)).toEqual(["Khichdi", "Iron tablet"]);
  });

  it("leaves out reminders that are off or for another day", () => {
    const items = itemsToday({ reminders: [reminder({ on: false }), reminder({ days: [2] })], meals: [], now: NOW });
    expect(items).toEqual([]);
  });
});

describe("dueNow", () => {
  const items = (patch?: Partial<Reminder>) => itemsToday({ reminders: [reminder(patch)], meals: [], now: NOW });

  it("announces a reminder once its minute comes, a little late at most", () => {
    expect(dueNow(items(), new Set(), NOW)).toHaveLength(1);
    expect(dueNow(items({ time: "09:30" }), new Set(), NOW)).toHaveLength(0);
    expect(dueNow(items({ time: "10:06" }), new Set(), NOW)).toHaveLength(0);
  });

  it("never announces the same one twice", () => {
    expect(dueNow(items(), new Set(["r1"]), NOW)).toHaveLength(0);
  });

  it("stays quiet about a meal already eaten", () => {
    const eaten = itemsToday({ reminders: [], meals: [meal({ time: "10:00 AM", status: "eaten" })], now: NOW });
    expect(dueNow(eaten, new Set(), NOW)).toHaveLength(0);
  });
});

describe("dayProgress", () => {
  const items = [{ at: 480 }, { at: 600 }, { at: 600 }, { at: 720 }];
  it("runs from before the first item to past the last", () => {
    expect(dayProgress([], 500)).toBe(-0.5);
    expect(dayProgress(items, 400)).toBe(-0.5);
    expect(dayProgress(items, 480)).toBe(0);
    expect(dayProgress(items, 540)).toBe(0.5);
    expect(dayProgress(items, 600)).toBe(2);
    expect(dayProgress(items, 660)).toBe(2.5);
    expect(dayProgress(items, 1000)).toBe(3.5);
  });
});
