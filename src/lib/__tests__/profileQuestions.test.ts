import { describe, expect, it } from "vitest";

import { ageFrom, answersFor, inWords, PROFILE_SECTIONS, problemWith, toggle } from "@/lib/profileQuestions";

const section = (id: string) => PROFILE_SECTIONS.find((s) => s.id === id)!;
const question = (key: string) => PROFILE_SECTIONS.flatMap((s) => s.questions).find((q) => q.key === key)!;

describe("toggle", () => {
  it("never leaves None ticked beside something else", () => {
    expect(toggle(["none"], "dairy")).toEqual(["dairy"]);
    expect(toggle(["dairy", "soy"], "none")).toEqual(["none"]);
    expect(toggle(["dairy"], "dairy")).toEqual([]);
  });
});

describe("answersFor", () => {
  it("recognises older capitalised answers", () => {
    expect(answersFor(section("food").questions, { allergies: ["Peanuts"], allergiesOther: "Sesame" })).toMatchObject({
      allergies: ["peanuts"],
      allergiesOther: "Sesame",
    });
  });

  it("only returns what the section asks, so saving it can't touch anything else", () => {
    expect(answersFor(section("notes").questions, { additionalNotes: "x", dueDate: "2027-01-01" })).toEqual({ additionalNotes: "x" });
  });
});

describe("inWords", () => {
  it("reads choices and free text as one line", () => {
    expect(inWords(question("allergies"), { allergies: ["peanuts", "eggs"], allergiesOther: "Sesame" })).toBe("Peanuts, eggs, sesame");
    expect(inWords(question("heightCm"), { heightCm: 160 })).toBe("160 cm");
    expect(inWords(question("bodyFrame"), {})).toBeNull();
  });
});

describe("problemWith", () => {
  const about = section("about").questions;
  const good = { name: "Asha", dob: "1997-04-12", gender: "female" };

  it("asks for what is required", () => {
    expect(problemWith(about, { ...good, name: " " }, "2026-12-20")).toBe("Full name is needed.");
    expect(problemWith(about, good, "2026-12-20")).toBeNull();
  });

  it("refuses impossible dates and heights", () => {
    expect(problemWith(about, { ...good, dob: "2030-01-01" }, "2026-12-20")).toMatch(/future/);
    expect(problemWith(about, { ...good, heightCm: "16" }, "2026-12-20")).toMatch(/between 100 and 220/);
  });
});

describe("ageFrom", () => {
  it("waits for the birthday", () => {
    expect(ageFrom("1997-12-21", new Date(2026, 11, 20))).toBe(28);
    expect(ageFrom("1997-12-20", new Date(2026, 11, 20))).toBe(29);
    expect(ageFrom("")).toBeNull();
  });
});
