// Saved diet plans, as a doctor reads and writes them.

import { modeOf, mealCount, readBoard, type Board, type BoardMode } from "@/lib/mealBoard";
import { supabase } from "@/lib/supabase";

export const PLAN_GOALS: Record<string, string> = {
  "weight-management": "Weight",
  "digestive-health": "Digestion",
  "immunity-boost": "Immunity",
  "diabetes-management": "Blood sugar",
  detox: "Detox",
  // Stamped on every generated plan before goals were kept.
  "personalized-diet-chart": "Personal plan",
  "self-created": "Made by the patient",
  manual: "General",
};

/** What a generated plan was built on, kept through later edits. */
export interface PlanMeta {
  primaryDosha?: string;
  doshaScores?: unknown;
  lifeStage?: string;
  lifeStageLabel?: string;
  nutritionalTargets?: unknown;
  doshaRecommendations?: unknown;
  medicalNotes?: unknown;
  excludedIngredients?: unknown;
  generatedAt?: string;
}

export interface SavedPlan {
  id: string;
  patientName: string;
  duration: string;
  goal: string;
  source: string | null;
  createdAt: string;
  board: Board;
  mode: BoardMode;
  meta: PlanMeta | null;
}

const toPlan = (row: Record<string, unknown>): SavedPlan => {
  const board = readBoard(row.meals);
  return {
    id: row.id as string,
    patientName: (row.patient_name as string) ?? "",
    duration: (row.plan_duration as string) || "7 days",
    goal: (row.plan_type as string) || "manual",
    source: (row.source as string) ?? null,
    createdAt: row.created_at as string,
    board,
    mode: modeOf(board, row.active_filter as string),
    meta: row.primary_dosha
      ? {
          primaryDosha: row.primary_dosha as string,
          doshaScores: row.dosha_scores,
          lifeStage: row.life_stage as string,
          lifeStageLabel: row.life_stage_label as string,
          nutritionalTargets: row.nutritional_targets,
          doshaRecommendations: row.dosha_recommendations,
          medicalNotes: row.medical_notes,
          excludedIngredients: row.excluded_ingredients,
          generatedAt: (row.original_generated_at ?? row.generated_at) as string,
        }
      : null,
  };
};

export const fetchPlans = async (patientId: string): Promise<SavedPlan[]> => {
  const { data, error } = await supabase.from("diet_plans").select("*").eq("patient_id", patientId).order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map(toPlan);
};

export const fetchPlan = async (patientId: string, planId: string): Promise<SavedPlan | null> => {
  const { data, error } = await supabase.from("diet_plans").select("*").eq("id", planId).eq("patient_id", patientId).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? toPlan(data) : null;
};

export interface PlanToSave {
  /** Set when changing a plan that exists. */
  id?: string;
  /** The `patients.id` UUID, never the P001 code: row-level security checks it. */
  patient: { id: string; name: string };
  duration: string;
  goal: string;
  board: Board;
  mode: BoardMode;
  meta: PlanMeta | null;
}

/** Saves a plan and returns its id. */
export const savePlan = async ({ id, patient, duration, goal, board, mode, meta }: PlanToSave): Promise<string> => {
  const { data: auth } = await supabase.auth.getUser();
  const doctorId = auth.user?.id ?? null;
  const row = {
    patient_id: patient.id,
    patient_name: patient.name,
    doctor_id: doctorId,
    plan_duration: duration,
    plan_type: goal,
    meals: board,
    active_filter: mode,
    source: meta ? (id ? "personalized-diet-chart-edited" : "personalized-diet-chart") : "manual",
    status: "final",
    total_meals: mealCount(board, mode),
    ...(meta && {
      primary_dosha: meta.primaryDosha,
      dosha_scores: meta.doshaScores,
      life_stage: meta.lifeStage,
      life_stage_label: meta.lifeStageLabel,
      nutritional_targets: meta.nutritionalTargets,
      dosha_recommendations: meta.doshaRecommendations,
      medical_notes: meta.medicalNotes,
      excluded_ingredients: meta.excludedIngredients,
      original_generated_at: meta.generatedAt,
    }),
  };
  if (id) {
    const { error } = await supabase.from("diet_plans").update(row).eq("id", id).eq("patient_id", patient.id);
    if (error) throw new Error(error.message);
    return id;
  }
  const { data, error } = await supabase.from("diet_plans").insert({ ...row, created_by: doctorId }).select("id").single();
  if (error) throw new Error(error.message);
  return data.id;
};

export const deletePlan = async (patientId: string, planId: string): Promise<void> => {
  const { error } = await supabase.from("diet_plans").delete().eq("id", planId).eq("patient_id", patientId);
  if (error) throw new Error(error.message);
};
