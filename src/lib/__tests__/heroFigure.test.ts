import { describe, expect, it } from "vitest";

import { easeOut, fillTop, roughBox, shareOf } from "@/lib/heroFigure";

describe("shareOf", () => {
  it("divides and clamps", () => {
    expect(shareOf(2, 5)).toBe(0.4);
    expect(shareOf(9, 8)).toBe(1);
    expect(shareOf(-1, 8)).toBe(0);
  });
  it("treats a missing or empty whole as nothing", () => {
    expect(shareOf(3, 0)).toBe(0);
    expect(shareOf(Number.NaN, 4)).toBe(0);
  });
});

describe("fillTop", () => {
  const box = { left: 0, width: 100, ascent: 140, descent: 4 };
  it("sits at the foot of the ink when empty and at the top when full", () => {
    expect(fillTop(box, 0)).toBe(4);
    expect(fillTop(box, 1)).toBe(-140);
  });
  it("climbs in proportion", () => {
    expect(fillTop(box, 0.5)).toBe(4 - 72);
  });
  it("clamps silly shares", () => {
    expect(fillTop(box, 2)).toBe(-140);
    expect(fillTop(box, Number.NaN)).toBe(4);
  });
});

describe("easeOut", () => {
  it("runs from 0 to 1, front-loaded", () => {
    expect(easeOut(0)).toBe(0);
    expect(easeOut(1)).toBe(1);
    expect(easeOut(0.5)).toBeGreaterThan(0.5);
    expect(easeOut(3)).toBe(1);
  });
});

describe("roughBox", () => {
  it("grows with the number of characters", () => {
    expect(roughBox("12", 200).width).toBeGreaterThan(roughBox("2", 200).width);
    expect(roughBox("2", 200).ascent).toBeCloseTo(144);
  });
});
