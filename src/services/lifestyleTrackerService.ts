// Everything the Lifestyle page reads when it opens.

import { lastNDates, todayIso, type LifestyleDayLog } from "@/lib/lifestyleLog";
import { conditionsFromScreening, type ConditionInput } from "@/lib/exerciseRecommendations";
import type { CalorieTarget, MealTrackingDay } from "@/lib/dietAdherence";
import { supabase } from "@/lib/supabase";
import { getNutritionalTargets, type LifeStage } from "@/services/dietChartService";
import { fetchScreenings, isPregnantPatient, type AssessmentData } from "@/services/diseaseDetectionService";
import { loadLifestyleLogs } from "@/services/lifestyleLogService";
import { fetchMealTracking } from "@/services/mealAdherenceService";

/** Everything the tracker reads on open, loaded as one cacheable snapshot. */
export interface TrackerSnapshot {
  logs: LifestyleDayLog[];
  /** False when the logs came from the local cache alone. */
  synced: boolean;
  conditions: ConditionInput[];
  isPregnant: boolean;
  calorieTarget: CalorieTarget;
  mealTracking: MealTrackingDay[];
}

/**
 * Read the tracker's four sources in one pass.
 *
 * Each part fails on its own: a screening service that is down costs the
 * tailored exercises, not the page, and the logs themselves are local-first so
 * they survive Supabase being unreachable entirely.
 */
export const loadLifestyleTracker = async (patientId: string): Promise<TrackerSnapshot> => {
  const snapshot: TrackerSnapshot = {
    logs: [],
    synced: true,
    conditions: [],
    isPregnant: false,
    calorieTarget: { min: 1800, max: 2200, label: "General Adult" },
    mealTracking: [],
  };

  // Cached logs render immediately; the Supabase merge lands underneath.
  try {
    const { logs, synced } = await loadLifestyleLogs(patientId);
    snapshot.logs = logs;
    snapshot.synced = synced;
  } catch (error) {
    console.error("Error loading lifestyle logs:", error);
  }

  // Conditions come from two places: what the patient reported in their profile, and
  // what the maternal screening flagged. Both feed the exercise picks.
  try {
    const { data: patient } = await supabase
      .from("patients")
      .select("assessment_data")
      .eq("id", patientId)
      .maybeSingle();

    const assessment = (patient?.assessment_data as AssessmentData) ?? null;
    const record = (assessment ?? {}) as Record<string, unknown>;

    const reported: ConditionInput[] = [
      ...(Array.isArray(record.currentConditions) ? record.currentConditions : []),
      ...(typeof record.currentConditionsOther === "string"
        ? [record.currentConditionsOther]
        : []),
    ]
      .filter((c): c is string => typeof c === "string" && c.trim() !== "")
      .map((condition) => ({ condition }));

    snapshot.isPregnant = isPregnantPatient(assessment);
    snapshot.calorieTarget = getNutritionalTargets(
      (record.lifeStage as LifeStage) ?? "not_applicable",
      record.pregnancyTrimester as string | undefined,
      record.isBreastfeeding as string | undefined,
      record.menopauseStage as string | undefined
    ).calories;

    // Only moderate/high screening findings shape the plan — a low-risk score
    // is a reassurance, not a condition to train around.
    let screened: ConditionInput[] = [];
    try {
      const screenings = await fetchScreenings(patientId);
      screened = conditionsFromScreening(screenings[0]?.result.conditions);
    } catch (error) {
      console.error("Error loading screening results:", error);
    }

    snapshot.conditions = [...screened, ...reported];
  } catch (error) {
    console.error("Error loading patient profile:", error);
  }

  // Diet adherence is read from the meals ticked off on Today and My plan.
  try {
    snapshot.mealTracking = await fetchMealTracking(
      patientId,
      lastNDates(7, todayIso())[0]
    );
  } catch (error) {
    console.error("Error loading meal tracking:", error);
  }

  return snapshot;
};
