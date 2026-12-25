// Every plan a patient has been given: read it, print it, change it.

import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { PencilLine, Plus, Printer, Trash2 } from "@/components/ui/icons";
import { toast } from "sonner";

import { CapsuleChart, ShareBar } from "@/components/charts";
import { ChoosePatient } from "@/components/doctor/plan/ChoosePatient";
import { PlanPrintSheet, PlanTable } from "@/components/doctor/plan/PlanTable";
import { WeekWindow } from "@/components/doctor/plan/WeekWindow";
import { PatientPicker } from "@/components/patients/PatientPicker";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { ON_PHOTO, PageHeader } from "@/components/ui/page-header";
import { EmptyState, LoadingState } from "@/components/ui/state";
import { Tile } from "@/components/ui/tile";
import { useDoctorPatients, type DoctorPatient } from "@/hooks/useDoctorPatients";
import { toPatientProfile } from "@/lib/doctorPatient";
import { dayTotals, menuFor, WEEK, type WeekDay } from "@/lib/mealBoard";
import { cn } from "@/lib/utils";
import { getNutritionalTargets, personalExclusions, type LifeStage } from "@/services/dietChartService";
import { deletePlan, fetchPlans, PLAN_GOALS, type SavedPlan } from "@/services/dietPlanService";

const date = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

function Charts({ patient, plans, chosenId, onChoose }: { patient: DoctorPatient; plans: SavedPlan[]; chosenId: string | null; onChoose: (id: string | null) => void }) {
  const queryClient = useQueryClient();
  const plan = plans.find((p) => p.id === chosenId) ?? plans[0];
  const [day, setDay] = useState<WeekDay>("Monday");
  const [deleting, setDeleting] = useState(false);

  const profile = toPatientProfile(patient);
  const avoid = [...new Set(personalExclusions(profile))];
  const { min, max } = getNutritionalTargets(
    profile.lifeStage as LifeStage,
    profile.pregnancyTrimester,
    profile.isBreastfeeding,
    profile.menopauseStage,
  ).calories;
  const menu = menuFor(plan.board, plan.mode, day);
  const sum = dayTotals(menu);
  const notes = Array.isArray(plan.meta?.medicalNotes) ? (plan.meta.medicalNotes as string[]) : [];

  const remove = async () => {
    try {
      await deletePlan(patient.id, plan.id);
      await queryClient.invalidateQueries({ queryKey: ["plans", patient.id] });
      onChoose(null);
      toast.success("Plan deleted");
    } catch (error) {
      console.error("Could not delete the plan:", error);
      toast.error("The plan wasn't deleted. Try again in a moment.");
    }
  };

  return (
    <div className="bento">
      <WeekWindow
        name={PLAN_GOALS[plan.goal] ?? "Diet plan"}
        line={`${plan.duration.toLowerCase()}, shared on ${date(plan.createdAt)}`}
        board={plan.board}
        mode={plan.mode}
        day={day}
        onDay={setDay}
        className="col-span-2 md:col-span-6 xl:col-span-12"
      >
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button asChild className={ON_PHOTO.solid}>
            <Link to={`/doctor/recipes?patientId=${patient.id}&planId=${plan.id}`}>
              <PencilLine />
              Change it
            </Link>
          </Button>
          <Button className={ON_PHOTO.ghost} onClick={() => window.print()}>
            <Printer />
            Print or save
          </Button>
        </div>
      </WeekWindow>

      <Tile
        tone="rose"
        title={plans.length === 1 ? "1 plan" : `${plans.length} plans`}
        note={`${patient.name} follows the newest one`}
        aside={
          <Button asChild size="sm">
            <Link to={`/doctor/recipes?patientId=${patient.id}`}>
              <Plus />
              New plan
            </Link>
          </Button>
        }
        className="col-span-full"
      >
        <ul className="scroll-area -mx-1 grid max-h-64 gap-1.5 overflow-y-auto px-1 sm:grid-cols-2 xl:grid-cols-4">
          {plans.map((p) => {
            const on = p.id === plan.id;
            return (
              <li key={p.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => onChoose(p.id)}
                  className={cn(
                    "w-full rounded-2xl px-4 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    on ? "bg-card" : "bg-card/40 hover:bg-card/70",
                  )}
                >
                  <span className="block text-subhead font-bold">{PLAN_GOALS[p.goal] ?? "Diet plan"}</span>
                  <span className="block text-footnote">
                    {date(p.createdAt)}, {p.duration.toLowerCase()}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </Tile>

      <Tile
        title={plan.mode === "Daily" ? "The day" : "The week"}
        aside={
          <Button variant="ghost" size="sm" className="-mr-2 -mt-1.5 text-foreground-secondary" onClick={() => setDeleting(true)}>
            <Trash2 />
            Delete plan
          </Button>
        }
        className="col-span-2 md:col-span-6 xl:col-span-12"
      >
        <PlanTable plan={plan} avoid={avoid} />
      </Tile>

      {plan.mode === "Weekly" && (
        <Tile
          tone="marigold"
          title="Energy across the week"
          note={`The line is the least they need, ${min.toLocaleString("en-IN")} kcal`}
          className="col-span-2 md:col-span-6 xl:col-span-7"
        >
          <CapsuleChart
            className="min-h-48"
            label="Energy planned for each day"
            data={WEEK.map((d) => {
              const { calories } = dayTotals(plan.board.Weekly[d]);
              return { label: d.slice(0, 3), value: calories || null, text: `${calories} kcal` };
            })}
            max={max}
            target={min}
            highlight={WEEK.indexOf(day)}
          />
        </Tile>
      )}
      <Tile
        tone="lilac"
        title={plan.mode === "Daily" ? "In a day" : `On ${day}`}
        note={`${sum.calories.toLocaleString("en-IN")} kcal`}
        className={cn("col-span-2 md:col-span-6", plan.mode === "Weekly" ? "xl:col-span-5" : "xl:col-span-12")}
      >
        {notes.length > 0 && (
          <ul className="space-y-2 text-subhead">
            {notes.slice(0, 3).map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        )}
        <ShareBar
          parts={[
            { label: "Protein", value: sum.protein * 4, text: `${sum.protein} g`, className: "bg-night" },
            { label: "Carbs", value: sum.carbs * 4, text: `${sum.carbs} g`, className: "bg-primary" },
            { label: "Fat", value: sum.fat * 9, text: `${sum.fat} g`, className: "bg-marigold" },
          ]}
        />
      </Tile>

      <PlanPrintSheet plan={plan} patientName={patient.name} avoid={avoid} />

      <AlertDialog open={deleting} onOpenChange={setDeleting}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this plan?</AlertDialogTitle>
            <AlertDialogDescription>
              {plans.length > 1 && plan.id === plans[0].id
                ? `${patient.name} is following it now, and would go back to the plan from ${date(plans[1].createdAt)}. This can't be undone.`
                : `${patient.name} won't be able to see it any more. This can't be undone.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction onClick={() => void remove()}>Delete plan</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

const DietChart = () => {
  const [params, setParams] = useSearchParams();
  const patientId = params.get("patientId");
  const { patients, isLoading } = useDoctorPatients();
  const patient = patients.find((p) => p.id === patientId) ?? null;
  const plans = useQuery({ queryKey: ["plans", patientId], queryFn: () => fetchPlans(patientId!), enabled: Boolean(patient) });
  const choosePlan = (id: string | null) => setParams({ patientId: patientId!, ...(id && { planId: id }) }, { replace: true });

  let body: React.ReactNode;
  if (patientId && isLoading) body = <LoadingState label="Loading their plans" />;
  else if (!patient) body = <ChoosePatient title="Whose plans?" onChoose={(p) => setParams({ patientId: p.id })} />;
  else if (plans.isPending) body = <LoadingState label="Loading their plans" />;
  else if (plans.error || plans.data.length === 0)
    body = (
      <div className="rounded-3xl bg-card">
        <EmptyState
          title={plans.error ? "Their plans didn't load" : `${patient.name} has no plan yet`}
          description={plans.error ? "Check your connection and try again." : "Build one and it appears on their Today page straight away."}
          action={
            plans.error ? (
              <Button onClick={() => void plans.refetch()}>Try again</Button>
            ) : (
              <Button asChild>
                <Link to={`/doctor/recipes?patientId=${patient.id}`}>Build a plan</Link>
              </Button>
            )
          }
        />
      </div>
    );
  else body = <Charts key={patient.id} patient={patient} plans={plans.data} chosenId={params.get("planId")} onChoose={choosePlan} />;

  return (
    <div className="page">
      <PageHeader
        className="md:items-center"
        title="Diet charts"
        description={patient ? undefined : "The plans your patients have been given."}
        actions={patient && <PatientPicker value={patient.id} onSelect={(p) => setParams({ patientId: p.id })} />}
      />
      {body}
    </div>
  );
};

export default DietChart;
