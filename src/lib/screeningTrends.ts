// Reading a run of maternal screenings over time, for Patient analysis.
//
// Free of React and Supabase, so the ranges and the wording can be tested.

import type { ConditionRisk, RiskLevel, ScreeningInput, StoredScreening } from "@/types/diseaseDetection";

export interface Measure {
  key: keyof ScreeningInput;
  label: string;
  unit: string;
  /** Written out next to the reading. */
  normal: string;
  /** Healthy range, for the shaded band. Open ends are left out. */
  low?: number;
  high?: number;
}

/** The numbers a screening can carry, in the order a clinician reads them. */
export const MEASURES: Measure[] = [
  { key: "hemoglobin", label: "Haemoglobin", unit: "g/dL", normal: "11 or more in pregnancy", low: 11 },
  { key: "bp_systolic", label: "Systolic pressure", unit: "mmHg", normal: "under 140", high: 139 },
  { key: "bp_diastolic", label: "Diastolic pressure", unit: "mmHg", normal: "under 90", high: 89 },
  { key: "bmi", label: "BMI", unit: "kg/m²", normal: "18.5 to 24.9", low: 18.5, high: 24.9 },
  { key: "hba1c", label: "HbA1c", unit: "%", normal: "under 5.7", high: 5.6 },
  { key: "ogtt_1hr", label: "Glucose, 1 hour", unit: "mg/dL", normal: "under 180", high: 179 },
  { key: "tsh", label: "TSH", unit: "mIU/L", normal: "0.1 to 4", low: 0.1, high: 4 },
  { key: "t3", label: "T3", unit: "", normal: "depends on the lab" },
  { key: "t4", label: "Free T4", unit: "ng/dL", normal: "depends on the lab" },
  { key: "urine_wbc", label: "Urine white cells", unit: "per field", normal: "under 5", high: 4.9 },
  { key: "phq9_score", label: "PHQ-9", unit: "of 27", normal: "under 5", high: 4 },
  { key: "edinburgh_score", label: "Edinburgh scale", unit: "of 30", normal: "under 10", high: 9 },
];

/** Oldest first, so a line reads from past to now. */
export const oldestFirst = (screenings: StoredScreening[]): StoredScreening[] =>
  [...screenings].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

/** Every recorded value of one measure, oldest first. Screenings without it are skipped. */
export const readings = (screenings: StoredScreening[], key: keyof ScreeningInput): { at: string; value: number }[] =>
  oldestFirst(screenings).flatMap((s) => {
    const value = s.inputs?.[key];
    return typeof value === "number" && Number.isFinite(value) ? [{ at: s.createdAt, value }] : [];
  });

/** Where a reading sits against its range. */
export const standing = (measure: Measure, value: number): "low" | "high" | "normal" | "unknown" => {
  if (measure.low === undefined && measure.high === undefined) return "unknown";
  if (measure.low !== undefined && value < measure.low) return "low";
  if (measure.high !== undefined && value > measure.high) return "high";
  return "normal";
};

/** One condition's score at each screening, oldest first. */
export const scoreHistory = (screenings: StoredScreening[], condition: string): number[] =>
  oldestFirst(screenings).flatMap((s) => {
    const found = s.result?.conditions?.find((c) => c.condition === condition);
    return found ? [Math.round(found.score)] : [];
  });

const ORDER: Record<RiskLevel, number> = { high: 0, moderate: 1, low: 2 };

/** Most urgent first, then highest score. */
export const byUrgency = (conditions: ConditionRisk[]): ConditionRisk[] =>
  [...conditions].sort((a, b) => ORDER[a.risk_level] - ORDER[b.risk_level] || b.score - a.score);

const list = (names: string[]) =>
  names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

/** The one sentence a clinician should read first. */
export const verdict = (conditions: ConditionRisk[]): string => {
  const high = conditions.filter((c) => c.risk_level === "high").map((c) => c.label);
  const moderate = conditions.filter((c) => c.risk_level === "moderate").map((c) => c.label);
  if (high.length > 0) return `${list(high)} ${high.length === 1 ? "needs" : "need"} prompt attention`;
  if (moderate.length > 0) return `${list(moderate)} ${moderate.length === 1 ? "needs" : "need"} a follow-up`;
  return "Nothing over the threshold";
};

/** "Down 19 since 26 Nov", or null with only one screening. */
export const changeSince = (scores: number[], firstAt?: string): string | null => {
  if (scores.length < 2) return null;
  const delta = scores[scores.length - 1] - scores[0];
  const since = firstAt ? ` since ${new Date(firstAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}` : "";
  return delta === 0 ? `No change${since}` : `${delta > 0 ? "Up" : "Down"} ${Math.abs(delta)}${since}`;
};

/** Completed weeks of pregnancy from a due date, or null when it can't be told. */
export const weeksPregnant = (dueDate: unknown, today = new Date()): number | null => {
  if (typeof dueDate !== "string" || !dueDate) return null;
  const due = new Date(dueDate);
  if (Number.isNaN(due.getTime())) return null;
  const weeks = 40 - Math.ceil((due.getTime() - today.getTime()) / (7 * 86_400_000));
  return weeks >= 1 && weeks <= 42 ? weeks : null;
};
