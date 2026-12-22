import { describe, expect, it } from "vitest";

import { greeting, nextMealLine, shortTime } from "@/lib/dayCopy";

describe("greeting", () => {
  it("follows the hour", () => {
    expect(greeting(8)).toBe("Good morning");
    expect(greeting(13)).toBe("Good afternoon");
    expect(greeting(20)).toBe("Good evening");
  });
});

describe("shortTime", () => {
  it("lowers the meridiem", () => {
    expect(shortTime("8:00 AM")).toBe("8:00 am");
    expect(shortTime("12:30 pm")).toBe("12:30 pm");
    expect(shortTime("7:30 P.M.")).toBe("7:30 pm");
  });
  it("leaves a 24-hour time alone", () => {
    expect(shortTime("19:30")).toBe("19:30");
  });
});

describe("nextMealLine", () => {
  it("says why each meal matters", () => {
    expect(nextMealLine("lunch")).toMatch(/biggest meal/);
    expect(nextMealLine("dinner")).toMatch(/early/);
  });
});
