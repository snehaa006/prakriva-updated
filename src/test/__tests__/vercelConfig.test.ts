import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

// Vercel refuses the whole deployment if a header rule has the wrong shape.
it("keeps every header rule in vercel.json in the shape Vercel accepts", () => {
  const { headers } = JSON.parse(readFileSync("vercel.json", "utf8"));
  for (const rule of headers) {
    expect(Object.keys(rule).sort()).toEqual(["headers", "source"]);
    for (const header of rule.headers) expect(header).toEqual({ key: expect.any(String), value: expect.any(String) });
  }
  expect(new Set(headers.map((rule: { source: string }) => rule.source)).size).toBe(headers.length);
});
