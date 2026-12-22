// Cycle and weight history for the PCOD/PCOS track: loading, the readings taken
// from it, and saving. The diet plan, the exercise suggestions and the doctor's
// review are all derived from the same log.

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { useAuthUserId } from "@/hooks/useAuthUserId";
import {
  analyseCycles,
  cycleLengths,
  sortEntries,
  symptomFrequency,
  type MissedMonth,
  type PeriodEntry,
} from "@/lib/cycleTracking";
import { todayIso } from "@/lib/lifestyleLog";
import { analyseWeights, type WeightEntry } from "@/lib/weightLog";
import {
  deleteMissedMonth,
  deletePeriod,
  loadCycleHistory,
  newEntryId,
  saveMissedMonth,
  savePeriod,
} from "@/services/cycleLogService";
import { fetchAssessment, heightCmFromAssessment, isPregnantPatient } from "@/services/diseaseDetectionService";
import { loadWeights, saveWeight } from "@/services/weightLogService";

export type PeriodDraft = Omit<PeriodEntry, "id">;

export function useCycleTracker() {
  const patientId = useAuthUserId();
  const today = todayIso();

  const [periods, setPeriods] = useState<PeriodEntry[]>([]);
  const [missedMonths, setMissedMonths] = useState<MissedMonth[]>([]);
  const [weights, setWeights] = useState<WeightEntry[]>([]);
  const [heightCm, setHeightCm] = useState<number | null>(null);
  // In pregnancy the log still stands, but nothing recent in it is a finding:
  // periods stop, so the gap is the pregnancy. See `analyseCycles`.
  const [isPregnant, setIsPregnant] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSynced, setIsSynced] = useState(true);

  useEffect(() => {
    if (!patientId) return;
    let cancelled = false;
    Promise.all([loadCycleHistory(patientId), loadWeights(patientId), fetchAssessment(patientId)])
      .then(([history, weightHistory, assessment]) => {
        if (cancelled) return;
        setPeriods(history.periods);
        setMissedMonths(history.missedMonths);
        setWeights(weightHistory.weights);
        setIsSynced(history.synced && weightHistory.synced);
        setHeightCm(heightCmFromAssessment(assessment));
        setIsPregnant(isPregnantPatient(assessment));
      })
      .catch((error) => console.error("Error loading cycle history:", error))
      .finally(() => !cancelled && setIsLoading(false));
    return () => {
      cancelled = true;
    };
  }, [patientId]);

  const analysis = useMemo(
    () => analyseCycles(periods, missedMonths, { today, isPregnant }),
    [periods, missedMonths, today, isPregnant],
  );
  const weight = useMemo(() => analyseWeights(weights, heightCm, { today }), [weights, heightCm, today]);
  const symptoms = useMemo(() => symptomFrequency(periods), [periods]);
  const cycles = useMemo(() => {
    const starts = sortEntries(periods).slice(1);
    const lengths = cycleLengths(periods);
    // `cycleLengths` drops same-day repeats, so line the two up from the end.
    return lengths.map((length, i) => ({ length, start: starts[starts.length - lengths.length + i].startDate }));
  }, [periods]);

  const synced = (ok: boolean) => setIsSynced((before) => before && ok);

  const logPeriod = async (draft: PeriodDraft) => {
    if (!patientId) return;
    // The same start date corrects that entry rather than adding a second one.
    const existing = periods.find((p) => p.startDate === draft.startDate);
    const saved = await savePeriod(patientId, { ...draft, id: existing?.id ?? newEntryId() });
    setPeriods(saved.periods);
    synced(saved.synced);
    toast.success(existing ? "Period updated" : "Period logged");
  };

  const removePeriod = async (id: string) => {
    if (!patientId) return;
    setPeriods(await deletePeriod(patientId, id));
    toast.success("Period removed");
  };

  const logMissedMonth = async (missed: MissedMonth) => {
    if (!patientId) return;
    const saved = await saveMissedMonth(patientId, missed);
    setMissedMonths(saved.missedMonths);
    synced(saved.synced);
    toast.success("Month recorded");
  };

  const removeMissedMonth = async (month: string) => {
    if (!patientId) return;
    setMissedMonths(await deleteMissedMonth(patientId, month));
    toast.success("Month removed");
  };

  const logWeight = async (entry: WeightEntry) => {
    if (!patientId) return;
    const saved = await saveWeight(patientId, entry);
    setWeights(saved.weights);
    synced(saved.synced);
    toast.success("Weight logged");
  };

  return {
    today,
    isLoading,
    isSynced,
    isPregnant,
    periods,
    missedMonths,
    weights,
    analysis,
    weight,
    symptoms,
    cycles,
    logPeriod,
    removePeriod,
    logMissedMonth,
    removeMissedMonth,
    logWeight,
  };
}
