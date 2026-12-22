// The patient's own record: reading it, and saving answers into it.

import { supabase } from "@/lib/supabase";
import type { Answers } from "@/lib/profileQuestions";

export interface PatientRecord {
  id: string;
  /** Short code a clinic can look someone up by, e.g. P001. */
  code: string | null;
  name: string;
  email: string;
  since: string | null;
  questionnaireCompleted: boolean;
  answers: Answers;
}

export const fetchProfile = async (userId: string): Promise<PatientRecord | null> => {
  const { data, error } = await supabase.from("patients").select("*").eq("id", userId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  return {
    id: data.id,
    code: data.patient_code ?? null,
    name: data.name ?? "",
    email: data.email ?? "",
    since: data.registration_date ?? data.created_at ?? null,
    questionnaireCompleted: Boolean(data.questionnaire_completed),
    answers: (data.assessment_data as Answers | null) ?? {},
  };
};

/**
 * Saves some answers without touching the rest.
 *
 * `assessment_data` is one JSON column that signup, the questionnaire and the
 * profile all write to, so the stored copy is read again here and merged into.
 * Writing a page's own copy back would undo whatever changed since it loaded.
 */
export const saveAnswers = async (
  userId: string,
  answers: Answers,
  { completes = false }: { completes?: boolean } = {},
): Promise<void> => {
  const current = await fetchProfile(userId);
  if (!current) throw new Error("We couldn't find your profile.");
  const name = typeof answers.name === "string" ? answers.name.trim() : "";
  const { error } = await supabase
    .from("patients")
    .update({
      ...(name && { name }),
      assessment_data: { ...current.answers, ...answers },
      profile_completed: true,
      ...(completes && { questionnaire_completed: true, assessment_completed_at: new Date().toISOString() }),
    })
    .eq("id", userId);
  if (error) throw new Error(error.message);
};
