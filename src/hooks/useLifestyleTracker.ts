// State for the Lifestyle page: today's entry, the history around it, and the
// sample month that can be shown instead.
//
// Logging is local first. Every change lands in the cache straight away and is
// mirrored to Supabase a moment later, so a streak survives a refresh or an
// offline day.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { useAuthUserId } from "@/hooks/useAuthUserId";
import { useCachedPageData } from "@/hooks/useCachedPageData";
import { buildDemoLogs, buildDemoMealTracking } from "@/lib/demoLifestyleData";
import { isDemoDataOn, isDemoModeAvailable, isDemoRequestedByUrl, setDemoDataOn } from "@/lib/demoMode";
import {
  evaluateDay,
  summarise,
  type CalorieTarget,
  type DietAdherenceDay,
  type MealTrackingDay,
} from "@/lib/dietAdherence";
import { recommendExercises } from "@/lib/exerciseRecommendations";
import {
  DEFAULT_WATER_GOAL,
  activeDates,
  currentStreak,
  emptyDayLog,
  hydratedDates,
  isHydrationGoalMet,
  lastNDates,
  longestStreak,
  todayIso,
  totalActivityMinutes,
  weeklyAverages,
  type LifestyleDayLog,
  type SleepQuality,
} from "@/lib/lifestyleLog";
import { saveLifestyleDay } from "@/services/lifestyleLogService";
import { loadLifestyleTracker } from "@/services/lifestyleTrackerService";

export function useLifestyleTracker() {
  const today = todayIso();

  const patientId = useAuthUserId();

  // Cached: coming back to the tracker re-renders yesterday's streak instantly
  // instead of spinning while the same four sources are read again. Keyed on
  // the date too, so a tab left open overnight reloads for the new day.
  const { data, isFirstLoad } = useCachedPageData(
    ["lifestyle-tracker", patientId, today],
    () => loadLifestyleTracker(patientId as string),
    { enabled: !!patientId }
  );

  const conditions = useMemo(() => data?.conditions ?? [], [data]);
  const isPregnant = data?.isPregnant ?? false;
  const calorieTarget = useMemo<CalorieTarget>(
    () => data?.calorieTarget ?? { min: 1800, max: 2200, label: "General Adult" },
    [data]
  );
  const mealTracking = useMemo(() => data?.mealTracking ?? [], [data]);

  const [logs, setLogs] = useState<LifestyleDayLog[]>([]);
  const [isSynced, setIsSynced] = useState(true);

  // Demo data is generated on the fly from a persisted flag — never written to
  // Supabase, and never into the lifestyle-log cache either, so it cannot be
  // mistaken for (or overwrite) the patient's own history. See lib/demoMode.ts.
  const demoAvailable = useMemo(() => isDemoModeAvailable(), []);
  const [isDemoData, setIsDemoData] = useState(false);
  const [demoMealTracking, setDemoMealTracking] = useState<MealTrackingDay[] | null>(null);
  /** Real logs, parked while demo data is showing so Clear can restore them. */
  const realLogs = useRef<LifestyleDayLog[]>([]);

  // Supabase mirroring is debounced so holding "+" on a water glass doesn't
  // fire an upsert per click; the localStorage cache is written synchronously
  // inside saveLifestyleDay, so nothing is lost if the tab closes first.
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    },
    []
  );

  /**
   * Pick up demo mode from the persisted flag (or `?demo=1`).
   *
   * Runs again once the patient id resolves, and only ever switches demo *on* —
   * turning it off is Clear's job alone, so a late-arriving id can't yank a
   * demo out from under someone mid-walkthrough.
   */
  useEffect(() => {
    if (isDemoRequestedByUrl()) {
      setDemoDataOn(patientId, true);
      setIsDemoData(true);
    } else if (isDemoDataOn(patientId)) {
      setIsDemoData(true);
    }
  }, [patientId]);

  /**
   * Put the loaded logs on screen — but only when they are newer than what is
   * already there.
   *
   * Logging is local-first and debounced, so a background refresh that landed
   * mid-edit could otherwise paint a stale server copy over minutes that
   * were just entered. Demo mode owns `logs` outright while it is on, so it is left
   * alone here too.
   */
  const seededLogs = useRef<LifestyleDayLog[] | null>(null);
  useEffect(() => {
    if (!data || seededLogs.current === data.logs) return;
    seededLogs.current = data.logs;

    realLogs.current = data.logs;
    setIsSynced(data.synced);
    if (!isDemoData) setLogs(data.logs);
  }, [data, isDemoData]);

  const todayLog = useMemo(
    () => logs.find((l) => l.date === today) ?? emptyDayLog(today),
    [logs, today]
  );

  /** Apply a change to today's entry, then cache + mirror it. */
  const updateToday = useCallback(
    (mutate: (log: LifestyleDayLog) => LifestyleDayLog) => {
      setLogs((previous) => {
        const existing = previous.find((l) => l.date === today) ?? emptyDayLog(today);
        const updated = mutate(existing);
        const next = [...previous.filter((l) => l.date !== today), updated].sort((a, b) =>
          a.date.localeCompare(b.date)
        );

        // While demo data is showing, edits stay in memory: they are changes to
        // a fabricated month, so persisting them anywhere would be writing
        // fiction into real history.
        if (patientId && !isDemoData) {
          if (saveTimer.current) clearTimeout(saveTimer.current);
          saveTimer.current = setTimeout(() => {
            void saveLifestyleDay(patientId, updated).then((persisted) =>
              setIsSynced(persisted)
            );
          }, 600);
        }

        return next;
      });
    },
    [patientId, today, isDemoData]
  );

  const recommendation = useMemo(
    () => recommendExercises({ conditions, isPregnant }),
    [conditions, isPregnant]
  );

  // Exercise ids as a stable string, so the regeneration effect below fires
  // when the recommended plan actually changes rather than on every render.
  const exerciseIdsKey = recommendation.exercises.map((e) => e.id).join(",");

  /**
   * Generate (or regenerate) the demo month whenever demo mode is on.
   *
   * Anchored to `today` and to the current recommended exercises, so it is
   * always internally consistent: reopen the page a week later and the streaks
   * still run up to today instead of trailing off into a stale gap.
   */
  useEffect(() => {
    if (!isDemoData) return;
    setLogs(buildDemoLogs(exerciseIdsKey ? exerciseIdsKey.split(",") : [], today));
    setDemoMealTracking(buildDemoMealTracking(today, calorieTarget.min));
  }, [isDemoData, exerciseIdsKey, today, calorieTarget.min]);

  const loadDemoData = useCallback(() => {
    // No `patientId` guard: the toggle is clickable before auth resolves, and
    // the flag helpers handle a null id by parking it under a pending key.
    setDemoDataOn(patientId, true);
    setIsDemoData(true); // the effect above fills in the month
  }, [patientId]);

  const clearDemoData = useCallback(() => {
    setDemoDataOn(patientId, false);
    // Also clear the pre-auth key, so Clear sticks regardless of which one the
    // demo was switched on under.
    setDemoDataOn(null, false);
    setIsDemoData(false);
    setDemoMealTracking(null);
    // Demo data never touched the cache or the server, so the real logs are
    // exactly as they were — just put them back on screen.
    setLogs(realLogs.current);
  }, [patientId]);

  const activityStreak = useMemo(() => currentStreak(activeDates(logs), today), [logs, today]);
  const bestActivityStreak = useMemo(() => longestStreak(activeDates(logs)), [logs]);
  const hydrationStreak = useMemo(
    () => currentStreak(hydratedDates(logs), today),
    [logs, today]
  );

  const averages = useMemo(() => weeklyAverages(logs, today), [logs, today]);
  const week = useMemo(() => lastNDates(7, today), [today]);
  const fortnight = useMemo(() => lastNDates(14, today), [today]);

  const logByDate = useMemo(() => new Map(logs.map((l) => [l.date, l])), [logs]);

  const adherence: DietAdherenceDay[] = useMemo(() => {
    const source = demoMealTracking ?? mealTracking;
    const byDate = new Map(source.map((m) => [m.date, m]));
    return week.map((date) => evaluateDay(date, byDate.get(date), calorieTarget));
  }, [week, mealTracking, demoMealTracking, calorieTarget]);

  const adherenceSummary = useMemo(() => summarise(adherence), [adherence]);
  const todayAdherence = adherence[adherence.length - 1];

  const todayActivityMinutes = totalActivityMinutes(todayLog);
  const waterGoal = todayLog.waterGoal || DEFAULT_WATER_GOAL;
  const hydrationMet = isHydrationGoalMet(todayLog);

  const adjustExercise = (exerciseId: string, delta: number) =>
    updateToday((log) => {
      const next = Math.max(0, (log.activityMinutes[exerciseId] ?? 0) + delta);
      const minutes = { ...log.activityMinutes };
      if (next === 0) delete minutes[exerciseId];
      else minutes[exerciseId] = next;
      return { ...log, activityMinutes: minutes };
    });

  const setSleep = (hours: number) =>
    updateToday((log) => ({ ...log, sleepHours: Number(hours.toFixed(1)) }));

  const setQuality = (quality: SleepQuality) =>
    updateToday((log) => ({ ...log, sleepQuality: quality }));

  const setWaterGoal = (goal: number) =>
    updateToday((log) => ({ ...log, waterGoal: Math.max(1, Math.min(20, goal)) }));

  const setWater = (glasses: number) =>
    updateToday((log) => ({ ...log, waterGlasses: Math.max(0, Math.min(20, glasses)) }));

  return {
    isFirstLoad,
    isSynced,
    week,
    fortnight,
    logByDate,
    averages,
    today: {
      log: todayLog,
      minutes: todayActivityMinutes,
      waterGoal,
      hydrationMet,
      adherence: todayAdherence,
    },
    streaks: { activity: activityStreak, bestActivity: bestActivityStreak, hydration: hydrationStreak },
    adherence,
    adherenceSummary,
    calorieTarget,
    recommendation,
    adjustExercise,
    setWater,
    setWaterGoal,
    setSleep,
    setQuality,
    demo: { available: demoAvailable, on: isDemoData, load: loadDemoData, clear: clearDemoData },
  };
}
