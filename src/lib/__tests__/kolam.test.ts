import { describe, expect, it } from "vitest";

import { cubics, diamond, loopPath, oneLine, overCrossings, strip, trace } from "@/lib/kolam";

describe("kolam", () => {
  it("visits every corner of every dot in one closed line", () => {
    for (const radius of [2, 3])
      for (let seed = 1; seed <= 7; seed++) {
        const dots = diamond(radius);
        const line = oneLine(dots, seed);
        expect(line).toHaveLength(dots.length * 4);
        expect(new Set(line.map((a) => `${a.x},${a.y}`)).size).toBe(dots.length);
      }
  });

  it("draws the same kolam for the same seed", () => {
    expect(loopPath(oneLine(diamond(3), 4))).toBe(loopPath(oneLine(diamond(3), 4)));
  });

  it("passes over itself once at every crossing", () => {
    const path = cubics(loopPath(oneLine(diamond(2), 1)));
    const ends = Array.from({ length: (path.length - 2) / 6 }, (_, i) => `${path[i * 6 + 6]},${path[i * 6 + 7]}`);
    const over = overCrossings(path).map((i) => ends[i]);
    const crossings = new Set(ends.filter((end, i) => ends.indexOf(end) !== i));
    expect([...over].sort()).toEqual([...crossings].sort());
  });

  it("covers a strip however many lines it takes", () => {
    const dots = strip(6, 3);
    expect(trace(dots, new Set()).flat()).toHaveLength(dots.length * 4);
  });
});
