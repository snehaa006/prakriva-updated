// The readings around a patient's day: how she slept, when she is seen next,
// what her last health check said. Each part is loaded on its own, so one
// table being unavailable costs one tile and not the page.

import type { LifestyleDayLog } from "@/lib/lifestyleLog";
import { isPreviewMode } from "@/lib/previewMode";
import { fetchNextVisit, type PatientVisit } from "@/services/appointmentService";
import { fetchScreenings } from "@/services/diseaseDetectionService";
import { loadLifestyleLogs } from "@/services/lifestyleLogService";
import type { StoredScreening } from "@/types/diseaseDetection";

export interface PatientOverview {
  logs: LifestyleDayLog[];
  nextVisit: PatientVisit | null;
  lastCheck: StoredScreening | null;
}

export const loadPatientOverview = async (patientId: string): Promise<PatientOverview> => {
  if (isPreviewMode()) return { logs: [], nextVisit: null, lastCheck: null };
  const [logs, nextVisit, checks] = await Promise.allSettled([
    loadLifestyleLogs(patientId),
    fetchNextVisit(patientId),
    fetchScreenings(patientId, 1),
  ]);
  return {
    logs: logs.status === "fulfilled" ? logs.value.logs : [],
    nextVisit: nextVisit.status === "fulfilled" ? nextVisit.value : null,
    lastCheck: checks.status === "fulfilled" ? (checks.value[0] ?? null) : null,
  };
};
