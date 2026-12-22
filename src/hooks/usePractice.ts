// The signed-in doctor's requests, patients and appointments, shared through
// React Query so answering a request on one page updates every other.

import { useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { useAuthUserId } from "@/hooks/useAuthUserId";
import { useCachedPageData } from "@/hooks/useCachedPageData";
import { lastNDates } from "@/lib/lifestyleLog";
import { fetchDoctorAppointments } from "@/services/appointmentService";
import {
  acceptedPatients,
  fetchPracticeMeals,
  fetchPracticeRequests,
  requestsKey,
} from "@/services/practiceService";

export function usePracticeRequests() {
  const doctorId = useAuthUserId();
  const { data, error, isFirstLoad, refresh } = useCachedPageData(
    requestsKey(doctorId),
    () => fetchPracticeRequests(doctorId as string),
    // New requests arrive from patients at any time.
    { enabled: !!doctorId, refreshMs: 30_000 },
  );
  const requests = useMemo(() => data ?? [], [data]);
  const patients = useMemo(() => acceptedPatients(requests), [requests]);
  return { doctorId, requests, patients, error, isFirstLoad, refresh };
}

const appointmentsKey = (doctorId: string | null | undefined) => ["doctor-appointments", doctorId ?? null];

export function useAppointments() {
  const doctorId = useAuthUserId();
  const client = useQueryClient();
  const { data, error, isFirstLoad } = useCachedPageData(
    appointmentsKey(doctorId),
    () => fetchDoctorAppointments(doctorId as string),
    { enabled: !!doctorId, refreshMs: 60_000 },
  );
  return {
    doctorId,
    appointments: data ?? [],
    error,
    isFirstLoad,
    refresh: () => client.invalidateQueries({ queryKey: appointmentsKey(doctorId) }),
  };
}

/** The last seven days of meals for these patients, keyed by patient id. */
export function usePracticeMeals(patientIds: string[]) {
  const ids = [...patientIds].sort();
  const { data } = useCachedPageData(
    ["doctor-practice-meals", ids.join(",")],
    () => fetchPracticeMeals(ids, lastNDates(7)[0]),
    { enabled: ids.length > 0, staleTime: 60_000 },
  );
  return data ?? {};
}
