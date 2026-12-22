// Reading a doctor's copy of a patient record.

import type { DoctorPatient } from "@/hooks/useDoctorPatients";
import { lifeStageForTracks, resolveHealthTracks, type HealthTracks } from "@/lib/healthTrack";
import type { LifeStage, PatientProfile } from "@/services/dietChartService";

type Loose = Record<string, unknown>;

const assessmentOf = (patient: DoctorPatient): Loose => (patient.profile.assessmentData ?? {}) as Loose;

/** Which care pathways they are on. Pregnancy and PCOS often come together. */
export const tracksOf = (patient: DoctorPatient): HealthTracks => {
  const assessment = assessmentOf(patient);
  return resolveHealthTracks({
    column: patient.healthTracks,
    assessmentTracks: assessment.healthTracks,
    lifeStage: assessment.lifeStage ?? patient.profile.lifeStage,
    conditions: assessment.currentConditions,
  });
};

/** The flat profile the plan generator works from. */
export const toPatientProfile = (patient: DoctorPatient): PatientProfile => {
  const all: Loose = { ...patient.profile, ...assessmentOf(patient) };
  const text = (...keys: string[]) => (keys.map((key) => all[key]).find((v) => typeof v === "string" && v) as string) ?? "";
  const list = (key: string) => (Array.isArray(all[key]) ? (all[key] as string[]) : []);
  return {
    name: text("name") || patient.name,
    gender: text("gender"),
    dob: text("dob", "dateOfBirth"),
    // Signup records the track; the older questionnaire recorded a life stage.
    lifeStage: (text("lifeStage") || lifeStageForTracks(tracksOf(patient))) as LifeStage,
    pregnancyTrimester: text("pregnancyTrimester"),
    isBreastfeeding: text("isBreastfeeding"),
    menopauseStage: text("menopauseStage"),
    allergies: list("allergies"),
    allergiesOther: text("allergiesOther"),
    foodAvoidances: text("foodAvoidances"),
    dietaryPreferences: text("dietaryPreferences", "dietaryPreference"),
    currentConditions: list("currentConditions"),
    healthGoals: list("healthGoals"),
    bodyFrame: text("bodyFrame"),
    skinType: text("skinType"),
    hairType: text("hairType"),
    appetitePattern: text("appetitePattern"),
    personalityTraits: list("personalityTraits"),
    weatherPreference: text("weatherPreference"),
    digestionIssues: list("digestionIssues"),
    energyLevels: Number(all.energyLevels) || 3,
    stressLevels: Number(all.stressLevels) || 3,
    physicalActivity: text("physicalActivity"),
    sleepDuration: text("sleepDuration"),
  };
};
