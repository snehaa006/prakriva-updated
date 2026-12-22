import { describe, expect, it } from "vitest";

import { byUrgency, changeSince, MEASURES, readings, scoreHistory, standing, verdict, weeksPregnant } from "@/lib/screeningTrends";
import type { ConditionRisk, StoredScreening } from "@/types/diseaseDetection";

const condition = (key: string, label: string, score: number, risk_level: ConditionRisk["risk_level"]): ConditionRisk =>
  ({ condition: key, label, score, risk_level, reasons: [], recommendations: [], detector: "test", details: {} }) as ConditionRisk;

const screening = (createdAt: string, inputs: Record<string, unknown>, conditions: ConditionRisk[]): StoredScreening =>
  ({
    id: createdAt,
    patientId: "p",
    doctorId: null,
    submittedBy: "patient",
    createdAt,
    inputs,
    result: { generated_at: createdAt, conditions, overall_risk_level: "low", highest_risk_condition: null, disclaimer: "" },
  }) as unknown as StoredScreening;

const history = [
  screening("2026-12-20T10:00:00Z", { hemoglobin: 10.1 }, [condition("anaemia", "Anaemia", 45, "moderate")]),
  screening("2026-11-26T10:00:00Z", { hemoglobin: 9.5, bmi: 22 }, [condition("anaemia", "Anaemia", 64, "moderate")]),
];

describe("screening trends", () => {
  it("reads a measure oldest first and skips screenings without it", () => {
    expect(readings(history, "hemoglobin").map((r) => r.value)).toEqual([9.5, 10.1]);
    expect(readings(history, "bmi")).toHaveLength(1);
  });

  it("places a reading against its range", () => {
    const hb = MEASURES.find((m) => m.key === "hemoglobin")!;
    const tsh = MEASURES.find((m) => m.key === "tsh")!;
    const t3 = MEASURES.find((m) => m.key === "t3")!;
    expect(standing(hb, 10.1)).toBe("low");
    expect(standing(hb, 11.2)).toBe("normal");
    expect(standing(tsh, 5)).toBe("high");
    expect(standing(t3, 1.2)).toBe("unknown");
  });

  it("follows one condition's score and says how it moved", () => {
    const scores = scoreHistory(history, "anaemia");
    expect(scores).toEqual([64, 45]);
    expect(changeSince(scores, "2026-11-26T10:00:00Z")).toBe("Down 19 since 26 Nov");
    expect(changeSince([40])).toBeNull();
  });

  it("leads with the most urgent finding", () => {
    const found = [condition("uti", "UTI", 70, "moderate"), condition("gdm", "Gestational diabetes", 20, "high"), condition("thyroid", "Thyroid", 5, "low")];
    expect(byUrgency(found).map((c) => c.condition)).toEqual(["gdm", "uti", "thyroid"]);
    expect(verdict(found)).toBe("Gestational diabetes needs prompt attention");
    expect(verdict([condition("a", "Anaemia", 45, "moderate"), condition("g", "Gestational diabetes", 40, "moderate")])).toBe(
      "Anaemia and Gestational diabetes need a follow-up",
    );
    expect(verdict([condition("t", "Thyroid", 5, "low")])).toBe("Nothing over the threshold");
  });

  it("counts weeks of pregnancy from the due date", () => {
    const today = new Date("2026-12-21T00:00:00Z");
    expect(weeksPregnant("2027-04-26", today)).toBe(22);
    expect(weeksPregnant("not a date", today)).toBeNull();
    expect(weeksPregnant(undefined, today)).toBeNull();
  });
});
