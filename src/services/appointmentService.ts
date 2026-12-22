// Reading and writing `appointments`. Row-level security decides which rows a
// doctor or a patient gets back; nothing here works around it.

import { supabase } from "@/lib/supabase";
import { toMode, type Appointment, type AppointmentStatus } from "@/lib/appointments";
import { todayIso } from "@/lib/lifestyleLog";

interface AppointmentRow {
  id: string;
  doctor_id: string;
  patient_id: string;
  patient_name: string | null;
  date: string;
  time: string;
  type: Appointment["type"] | null;
  mode: string | null;
  duration: number | null;
  notes: string | null;
  status: AppointmentStatus | null;
}

const fromRow = (row: AppointmentRow): Appointment => ({
  id: row.id,
  doctorId: row.doctor_id,
  patientId: row.patient_id,
  patientName: row.patient_name || "Patient",
  date: String(row.date).slice(0, 10),
  time: String(row.time ?? "").slice(0, 5),
  type: row.type ?? "consultation",
  mode: toMode(row.mode),
  duration: row.duration ?? 30,
  notes: row.notes ?? "",
  status: row.status ?? "scheduled",
});

export const fetchDoctorAppointments = async (doctorId: string): Promise<Appointment[]> => {
  const { data, error } = await supabase
    .from("appointments")
    .select("*")
    .eq("doctor_id", doctorId)
    .order("date", { ascending: true });
  if (error) throw new Error(error.message);
  return ((data ?? []) as AppointmentRow[]).map(fromRow);
};

export type PatientVisit = Appointment & { doctorName: string };

/** The patient's next visit, with whom, or null when nothing is booked. */
export const fetchNextVisit = async (patientId: string): Promise<PatientVisit | null> => {
  const { data, error } = await supabase
    .from("appointments")
    .select("*")
    .eq("patient_id", patientId)
    .eq("status", "scheduled")
    .gte("date", todayIso())
    .order("date", { ascending: true })
    .limit(1);
  if (error) throw new Error(error.message);
  const row = (data ?? [])[0] as AppointmentRow | undefined;
  if (!row) return null;

  const { data: doctor } = await supabase
    .from("doctors")
    .select("name")
    .eq("id", row.doctor_id)
    .maybeSingle();
  return { ...fromRow(row), doctorName: doctor?.name || "Your doctor" };
};

export const createAppointment = async (
  draft: Omit<Appointment, "id" | "status">,
): Promise<Appointment> => {
  const { data, error } = await supabase
    .from("appointments")
    .insert({
      doctor_id: draft.doctorId,
      patient_id: draft.patientId,
      patient_name: draft.patientName,
      date: draft.date,
      time: draft.time,
      type: draft.type,
      mode: draft.mode,
      duration: draft.duration,
      notes: draft.notes || null,
      status: "scheduled",
    })
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return fromRow(data as AppointmentRow);
};

export const setAppointmentStatus = async (id: string, status: AppointmentStatus): Promise<void> => {
  const { error } = await supabase.from("appointments").update({ status }).eq("id", id);
  if (error) throw new Error(error.message);
};
