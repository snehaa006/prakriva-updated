// The doctor directory and where this patient stands with each doctor in it.

import { useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { useAuthUserId } from "@/hooks/useAuthUserId";
import { fetchNextVisit } from "@/services/appointmentService";
import {
  checkForRequestUpdates,
  createConsultationRequest,
  fetchDoctors,
  fetchPatientConsultationRequests,
  fetchPatientNotifications,
  markNotificationAsRead,
  withDoctorTitle,
  type ConsultationRequest,
  type CreateConsultationRequest,
} from "@/services/doctorService";

const ANSWERS = ["consultation_accepted", "consultation_rejected"];

/**
 * A doctor can't write to a patient's notifications (row-level security), so an
 * answer becomes a notification here, the next time the patient looks.
 */
const loadRequests = async (): Promise<ConsultationRequest[]> => {
  await checkForRequestUpdates();
  const [requests, notifications] = await Promise.all([fetchPatientConsultationRequests(), fetchPatientNotifications()]);
  for (const note of notifications.filter((n) => !n.read && ANSWERS.includes(n.type))) {
    toast(note.title, { description: note.message, duration: 8000 });
    void markNotificationAsRead(note.id);
  }
  return requests;
};

export function useConsult() {
  const patientId = useAuthUserId();
  const cache = useQueryClient();
  const enabled = !!patientId;

  const doctors = useQuery({ queryKey: ["doctor-directory"], queryFn: fetchDoctors, enabled });
  const requests = useQuery({
    queryKey: ["consult-requests", patientId],
    queryFn: loadRequests,
    enabled,
    refetchInterval: 30_000,
  });
  const visit = useQuery({
    queryKey: ["next-visit", patientId],
    queryFn: () => fetchNextVisit(patientId as string),
    enabled,
  });

  /** The latest request to each doctor, by doctor id. */
  const standing = useMemo(() => {
    const latest = new Map<string, ConsultationRequest>();
    for (const request of requests.data ?? []) if (!latest.has(request.doctorId)) latest.set(request.doctorId, request);
    return latest;
  }, [requests.data]);

  const ask = async (request: CreateConsultationRequest, doctorName: string): Promise<boolean> => {
    try {
      await createConsultationRequest(request);
      await cache.invalidateQueries({ queryKey: ["consult-requests", patientId] });
      toast.success("Request sent", { description: `${withDoctorTitle(doctorName)} will see it next time they sign in.` });
      return true;
    } catch (error) {
      toast.error("That didn't send", { description: error instanceof Error ? error.message : "Please try again." });
      return false;
    }
  };

  return {
    doctors: doctors.data ?? [],
    standing,
    visit: visit.data ?? null,
    isLoading: doctors.isPending || requests.isPending,
    error: doctors.error,
    retry: () => void doctors.refetch(),
    ask,
  };
}
