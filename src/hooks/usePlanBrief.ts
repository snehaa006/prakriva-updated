// Everything a doctor should have in view while planning someone's meals.

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";

import type { DoctorPatient } from "@/hooks/useDoctorPatients";
import { toPatientProfile, tracksOf } from "@/lib/doctorPatient";
import {
  determinePrimaryDosha,
  DOSHA_FOOD_PREFERENCES,
  getNutritionalTargets,
  personalExclusions,
  type DietChartContext,
  type LifeStage,
} from "@/services/dietChartService";
import { fetchScreenings } from "@/services/diseaseDetectionService";
import { fetchPantryItems, type PantryItem } from "@/services/pantryService";
import { fetchPcosAnalysis } from "@/services/pcosAnalysisService";

export function usePlanBrief(patient: DoctorPatient) {
  const tracks = useMemo(() => tracksOf(patient), [patient]);
  const profile = useMemo(() => toPatientProfile(patient), [patient]);
  const pregnant = tracks.includes("pregnancy");
  const pcos = tracks.includes("pcos");

  const pantry = useQuery({ queryKey: ["plan-pantry", patient.id], queryFn: () => fetchPantryItems(patient.id), staleTime: 5 * 60_000 });
  const screenings = useQuery({ queryKey: ["plan-screenings", patient.id], queryFn: () => fetchScreenings(patient.id), staleTime: 5 * 60_000 });
  // There is no screening for PCOS: the diagnosis is made. What the patient
  // logs (cycles, weight, movement) is what tunes their plan instead.
  const logs = useQuery({
    queryKey: ["plan-pcos", patient.id, pregnant],
    queryFn: () => fetchPcosAnalysis(patient.id, { isPregnant: pregnant }),
    enabled: pcos,
    staleTime: 5 * 60_000,
  });

  return useMemo(() => {
    const items = pantry.data ?? [];
    const history = screenings.data ?? [];
    const entries = (where: PantryItem["availability"]) =>
      items.filter((i) => i.availability === where).map((i) => ({ name: i.foodName, quantity: i.quantity, category: i.category }));
    const dosha = determinePrimaryDosha(profile);
    const context: DietChartContext = {
      pantry: { atHome: entries("at_home"), toBuy: entries("to_buy") },
      screenings: history.map(({ createdAt, result }) => ({ createdAt, result })),
      adjustment: logs.data?.insight.adjustment,
    };
    return {
      tracks,
      profile,
      /** False until the questionnaire says enough to read a constitution. */
      knowsConstitution: Boolean(profile.bodyFrame && profile.skinType),
      dosha,
      doshaGuide: DOSHA_FOOD_PREFERENCES[dosha.primary] ?? DOSHA_FOOD_PREFERENCES.vata,
      targets: getNutritionalTargets(profile.lifeStage as LifeStage, profile.pregnancyTrimester, profile.isBreastfeeding, profile.menopauseStage),
      avoid: [...new Set(personalExclusions(profile))],
      atHome: items.filter((i) => i.availability === "at_home"),
      /** Anything above low risk in the newest screening. */
      flagged: (history[0]?.result?.conditions ?? []).filter((c) => c.risk_level !== "low"),
      pcos: pcos ? logs : null,
      context,
    };
  }, [pantry.data, screenings.data, logs, profile, tracks, pcos]);
}

export type PlanBrief = ReturnType<typeof usePlanBrief>;
