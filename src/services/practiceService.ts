// A doctor's practice: who has asked to be seen, who is being looked after,
// and how those people are getting on with their plans.
//
// The dashboard, Requests and Patients each used to read these tables in their
// own way, and answering a request from the dashboard never told the patient.
// There is one way to do each thing now.

import type { HealthTracks } from "@/lib/healthTrack";
import { resolveHealthTracks } from "@/lib/healthTrack";
import { supabase } from "@/lib/supabase";
import { withDoctorTitle } from "@/services/doctorService";

/** The questionnaire answers a doctor reads. Free-form `jsonb`, so all optional. */
export interface PatientAssessment {
  dob?: string;
  gender?: string;
  location?: string;
  dailyRoutine?: string;
  physicalActivity?: string;
  sleepDuration?: string | number;
  waterIntake?: string | number;
  dietaryPreferences?: string;
  cravings?: string[];
  digestionIssues?: string[];
  currentConditions?: string[];
  familyHistory?: string[];
  medications?: string;
  energyLevels?: number;
  stressLevels?: number;
  bodyFrame?: string;
  skinType?: string;
  hairType?: string;
  appetitePattern?: string;
  personalityTraits?: string[];
  weatherPreference?: string;
  healthGoals?: string[];
  additionalNotes?: string;
  primaryDosha?: string;
  lifeStage?: string;
  pregnancyTrimester?: string;
  dueDate?: string;
  heightCm?: string | number;
  weightKg?: string | number;
}

export interface PatientRecordData {
  name: string;
  age?: number;
  gender?: string;
  phoneNumber?: string;
  address?: string;
  medicalHistory?: string[];
  allergies?: string[];
  currentMedications?: string[];
  bloodGroup?: string;
  emergencyContact?: string;
  assessmentData?: PatientAssessment;
}

export type RequestStatus = "pending" | "accepted" | "rejected" | "completed";

export interface PracticeRequest {
  id: string;
  patientId: string;
  /** The P001-style code, for display only. Every table keys on `patientId`. */
  patientCode?: string;
  patientName: string;
  patientEmail: string;
  patientPhone?: string;
  requestType: string;
  urgency: string;
  preferredMode?: string;
  message?: string;
  status: RequestStatus;
  requestedAt: string;
  respondedAt?: string;
  responseMessage?: string;
  doctorId: string;
  doctorName: string;
  tracks: HealthTracks;
  record: PatientRecordData;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
const toRequest = (row: any): PracticeRequest => {
  const snapshot: PatientRecordData = row.full_patient_profile ?? {};
  const current = row.patients ?? null;
  // Her record as it is now beats the copy taken when she asked.
  const assessment: PatientAssessment | undefined =
    current?.assessment_data ?? snapshot.assessmentData ?? undefined;
  const name = current?.name || row.patient_name || snapshot.name || "Unknown patient";

  return {
    id: row.id,
    patientId: row.patient_id ?? "",
    patientCode: current?.patient_code ?? undefined,
    patientName: name,
    patientEmail: row.patient_email ?? "",
    patientPhone: row.patient_phone ?? snapshot.phoneNumber ?? undefined,
    requestType: row.request_type ?? "consultation",
    urgency: row.urgency ?? "medium",
    preferredMode: row.preferred_consultation_mode ?? undefined,
    message: row.message ?? undefined,
    status: row.status ?? "pending",
    requestedAt: row.requested_at ?? new Date().toISOString(),
    respondedAt: row.status_updated_at ?? undefined,
    responseMessage: row.response_message ?? undefined,
    doctorId: row.doctor_id ?? "",
    doctorName: row.doctor_name ?? "",
    tracks: resolveHealthTracks({
      column: current?.health_tracks,
      assessmentTracks: (assessment as { healthTracks?: unknown } | undefined)?.healthTracks,
      lifeStage: assessment?.lifeStage,
      conditions: assessment?.currentConditions,
    }),
    record: {
      ...snapshot,
      name,
      gender: assessment?.gender ?? snapshot.gender,
      address: assessment?.location ?? snapshot.address,
      assessmentData: assessment,
    },
  };
};
/* eslint-enable @typescript-eslint/no-explicit-any */

/** Cache key shared by every page that shows requests, so they agree. */
export const requestsKey = (doctorId: string | null | undefined) => [
  "doctor-consultation-requests",
  doctorId ?? null,
];

/** Every request addressed to this doctor, newest first. */
export const fetchPracticeRequests = async (doctorId: string): Promise<PracticeRequest[]> => {
  const query = (patientColumns: string) =>
    supabase
      .from("consultation_requests")
      .select(`*, patients ( ${patientColumns} )`)
      .eq("doctor_id", doctorId)
      .order("requested_at", { ascending: false });

  let { data, error } = await query("patient_code, name, assessment_data, health_tracks");
  // `health_tracks` came with a later migration. Without it the tracks still
  // resolve from the assessment.
  if (error && ["42703", "PGRST204", "PGRST100"].includes(error.code ?? "")) {
    ({ data, error } = await query("patient_code, name, assessment_data"));
  }
  if (error) throw new Error(error.message);
  return (data ?? []).map(toRequest);
};

/** The people this doctor has accepted: one entry each, by name. */
export const acceptedPatients = (requests: PracticeRequest[]): PracticeRequest[] => {
  const seen = new Map<string, PracticeRequest>();
  for (const request of requests) {
    if (request.status !== "accepted" && request.status !== "completed") continue;
    if (!seen.has(request.patientId)) seen.set(request.patientId, request);
  }
  return [...seen.values()].sort((a, b) => a.patientName.localeCompare(b.patientName));
};

/** Answer a request and let the patient know. */
export const respondToRequest = async (
  request: PracticeRequest,
  answer: "accept" | "decline",
  note = "",
): Promise<void> => {
  const message = note.trim();
  const { error } = await supabase
    .from("consultation_requests")
    .update({
      status: answer === "accept" ? "accepted" : "rejected",
      response_message: message || null,
      status_updated_at: new Date().toISOString(),
      patient_notified: false,
    })
    .eq("id", request.id);
  if (error) throw new Error(error.message);

  const doctor = withDoctorTitle(request.doctorName);
  const { error: notifyError } = await supabase.from("notifications").insert({
    user_id: request.patientId,
    type: answer === "accept" ? "consultation_accepted" : "consultation_rejected",
    title: answer === "accept" ? "Your request was accepted" : "About your request",
    message:
      answer === "accept"
        ? `${doctor} has accepted your consultation request.${message ? ` ${message}` : ""}`
        : `${doctor} can't take your request right now.${message ? ` ${message}` : ""}`,
    doctor_id: request.doctorId,
    doctor_name: request.doctorName,
    request_id: request.id,
    read: false,
  });
  // The answer itself is saved; she will see it on her next visit either way.
  if (notifyError) console.warn("Could not notify the patient:", notifyError.message);
};

export interface MealDay {
  date: string;
  eaten: number;
  total: number;
}

/** Meals eaten out of planned, per patient, on or after `from`. */
export const fetchPracticeMeals = async (
  patientIds: string[],
  from: string,
): Promise<Record<string, MealDay[]>> => {
  if (patientIds.length === 0) return {};
  const { data, error } = await supabase
    .from("meal_tracking")
    .select("patient_id, date, eaten_count, total_meals")
    .in("patient_id", patientIds)
    .gte("date", from);
  if (error) throw new Error(error.message);

  const byPatient: Record<string, MealDay[]> = {};
  for (const row of data ?? []) {
    (byPatient[row.patient_id] ??= []).push({
      date: String(row.date).slice(0, 10),
      eaten: row.eaten_count ?? 0,
      total: row.total_meals ?? 0,
    });
  }
  return byPatient;
};

/** Share of planned meals eaten over the days that have a plan, or null. */
export const adherence = (days: MealDay[] | undefined): number | null => {
  const planned = (days ?? []).reduce((sum, d) => sum + d.total, 0);
  if (planned === 0) return null;
  return (days ?? []).reduce((sum, d) => sum + d.eaten, 0) / planned;
};

export interface PracticeNotice {
  id: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export const fetchNotices = async (userId: string): Promise<PracticeNotice[]> => {
  const { data, error } = await supabase
    .from("notifications")
    .select("id, message, read, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => ({
    id: row.id,
    message: row.message,
    read: Boolean(row.read),
    createdAt: row.created_at,
  }));
};

export const markNoticesRead = async (userId: string, ids: string[]): Promise<void> => {
  if (ids.length === 0) return;
  const { error } = await supabase
    .from("notifications")
    .update({ read: true, read_at: new Date().toISOString() })
    .eq("user_id", userId)
    .in("id", ids);
  if (error) throw new Error(error.message);
};
