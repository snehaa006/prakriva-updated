// Building someone's meals: a week, a day at a time.

import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";

import { PatientPicker } from "@/components/patients/PatientPicker";
import { ChoosePatient } from "@/components/doctor/plan/ChoosePatient";
import { PlanBoard } from "@/components/doctor/plan/PlanBoard";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState, LoadingState } from "@/components/ui/state";
import { useDoctorPatients, type DoctorPatient } from "@/hooks/useDoctorPatients";
import { fetchPlan } from "@/services/dietPlanService";

const PlanBuilder = () => {
  const [params, setParams] = useSearchParams();
  const patientId = params.get("patientId");
  const planId = params.get("planId") ?? params.get("editPlanId");
  const { patients, isLoading } = useDoctorPatients();
  const patient = patients.find((p) => p.id === patientId) ?? null;
  // Opened fresh each time: editing an old copy would undo whatever was saved
  // in between.
  const [opened] = useState(() => Date.now());
  const saved = useQuery({
    queryKey: ["plan", patientId, planId, opened],
    queryFn: () => fetchPlan(patientId!, planId!),
    enabled: Boolean(patient && planId),
    staleTime: Infinity,
  });
  const choose = (next: DoctorPatient) => setParams({ patientId: next.id });

  let body: React.ReactNode;
  if (patientId && isLoading) body = <LoadingState label="Loading their details" />;
  else if (!patient) body = <ChoosePatient title="Who is this plan for?" onChoose={choose} />;
  else if (planId && saved.isPending) body = <LoadingState label="Opening the plan" />;
  else if (planId && !saved.data)
    body = (
      <div className="rounded-3xl bg-card">
        <EmptyState
          title={saved.error ? "The plan didn't load" : "That plan is gone"}
          description={saved.error ? "Check your connection and try again." : "It may have been deleted."}
          action={
            saved.error ? (
              <Button onClick={() => void saved.refetch()}>Try again</Button>
            ) : (
              <Button onClick={() => choose(patient)}>Start a new plan</Button>
            )
          }
        />
      </div>
    );
  else body = <PlanBoard key={`${patient.id}:${planId ?? "new"}`} patient={patient} plan={saved.data ?? null} />;

  return (
    <div className="page">
      <PageHeader
        className="md:items-center"
        title={planId ? "Change a plan" : "Plan builder"}
        description={patient ? undefined : "Build someone's meals for the week, by hand or from a draft."}
        actions={patient && <PatientPicker value={patient.id} onSelect={choose} />}
      />
      {body}
    </div>
  );
};

export default PlanBuilder;
