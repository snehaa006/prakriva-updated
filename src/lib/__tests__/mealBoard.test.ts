import { describe, expect, it } from "vitest";

import { planToTodaysMeals, type DietPlanDoc } from "@/lib/dietPlan";
import { addFood, boardFromChart, clashWith, dayTotals, emptyBoard, mealCount, modeOf, moveFood, readBoard, repeatDay, WEEK, type BoardFood } from "@/lib/mealBoard";
import type { GeneratedDietChart } from "@/services/dietChartService";

const food = (name: string, kcal = 100): BoardFood => ({ Food_Item: name, Calories: String(kcal), Protein: "5", Carbs: 10, Fat: 2 });

describe("readBoard", () => {
  it("opens a plan the builder saved", () => {
    const saved = addFood(emptyBoard(), "Weekly", "Tuesday", "Lunch", food("Khichdi"));
    const board = readBoard(JSON.parse(JSON.stringify(saved)));
    expect(board.Weekly.Tuesday.Lunch[0].Food_Item).toBe("Khichdi");
    expect(modeOf(board, "Weekly")).toBe("Weekly");
  });

  it("opens an older generated plan and a patient's own plan", () => {
    const old = readBoard({ days: [{ dayLabel: "Monday", meals: [{ mealType: "mid_morning", recipeName: "Tea", calories: 40 }] }] });
    expect(old.Weekly.Monday.Snack[0]).toMatchObject({ Food_Item: "Tea", Calories: 40 });
    const own = readBoard({ Daily: { Breakfast: [food("Poha")] } });
    expect(modeOf(own, "Daily")).toBe("Daily");
    expect(mealCount(own, "Daily")).toBe(1);
  });

  it("doesn't stack the second week of a fortnight onto the first", () => {
    const day = { dayLabel: "Monday", meals: [{ mealType: "lunch", recipeName: "Dal" }] };
    expect(readBoard({ days: [day, day] }).Weekly.Monday.Lunch).toHaveLength(1);
  });

  it("survives nothing at all", () => {
    expect(mealCount(readBoard(null), "Weekly")).toBe(0);
  });
});

describe("editing", () => {
  it("moves a food and drops the time it was set for", () => {
    const board = addFood(emptyBoard(), "Daily", "Monday", "Breakfast", { ...food("Idli"), time: "8:00 AM" });
    const moved = moveFood(board, "Daily", "Monday", { slot: "Breakfast", index: 0 }, { slot: "Dinner", index: 0 });
    expect(moved.Daily.Breakfast).toEqual([]);
    expect(moved.Daily.Dinner[0]).toMatchObject({ Food_Item: "Idli", time: undefined });
  });

  it("repeats a day without sharing it", () => {
    const board = repeatDay(addFood(emptyBoard(), "Weekly", "Monday", "Lunch", food("Dal", 250)), "Monday");
    expect(WEEK.every((day) => dayTotals(board.Weekly[day]).calories === 250)).toBe(true);
    expect(board.Weekly.Monday.Lunch).not.toBe(board.Weekly.Sunday.Lunch);
  });
});

describe("boardFromChart", () => {
  it("lays a generated chart on the week", () => {
    const chart = { days: [{ dayLabel: "Friday", meals: [{ mealType: "dinner", label: "Dinner", time: "7:30 PM", recipe: { Recipe_title: "Soup", Calories: "180" } }] }] };
    expect(boardFromChart(chart as unknown as GeneratedDietChart).Weekly.Friday.Dinner[0]).toMatchObject({ Food_Item: "Soup", Calories: "180" });
  });
});

describe("clashWith", () => {
  it("finds an allergen in a name, whole words only", () => {
    expect(clashWith("Roasted Peanuts Chaat", ["peanut"])).toBe("peanut");
    expect(clashWith("Eggplant curry", ["egg"])).toBeNull();
  });
});

describe("the patient's day", () => {
  it("follows the menu for that weekday, not one day's meals all week", () => {
    const today = WEEK[(new Date().getDay() + 6) % 7];
    const board = addFood({ ...emptyBoard(), Daily: { ...emptyBoard().Daily, Lunch: [food("Monday's lunch")] } }, "Weekly", today, "Lunch", food("Today's lunch"));
    const plan = { id: "p", meals: board, activeFilter: "Weekly" } as unknown as DietPlanDoc;
    expect(planToTodaysMeals(plan).map((m) => m.name)).toEqual(["Today's lunch"]);
    expect(planToTodaysMeals({ ...plan, activeFilter: "Daily" }).map((m) => m.name)).toEqual(["Monday's lunch"]);
  });
});
