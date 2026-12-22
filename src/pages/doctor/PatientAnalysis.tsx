// How a patient is doing: screenings for a pregnancy, and the cycle, weight
// and movement logs for PCOD/PCOS. Someone on both tracks sees both.

import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";

import { LogAnalysis } from "@/components/doctor/analysis/LogAnalysis";
import { ScreeningAnalysis } from "@/components/doctor/analysis/ScreeningAnalysis";
import { ChoosePatient } from "@/components/doctor/plan/ChoosePatient";
import { PatientPicker } from "@/components/patients/PatientPicker";
import { Button } from "@/components/ui/button";
import { ON_PHOTO, PageHeader } from "@/components/ui/page-header";
import { HeroStats, PageHero } from "@/components/ui/page-hero";
import { EmptyState, LoadingState } from "@/components/ui/state";
import { useDoctorPatients, type DoctorPatient } from "@/hooks/useDoctorPatients";
import { tracksOf } from "@/lib/doctorPatient";
import { describeHealthTracks } from "@/lib/healthTrack";
import { fetchScreenings, heightCmFromAssessment } from "@/services/diseaseDetectionService";
import { fetchPcosAnalysis, type PcosAnalysis } from "@/services/pcosAnalysisService";

const Empty = ({ title, description, action }: { title: string; description: string; action?: React.ReactNode }) => (
  <div className="col-span-full rounded-3xl bg-card">
    <EmptyState title={title} description={description} action={action} />
  </div>
);

function Analysis({ patient }: { patient: DoctorPatient }) {
  const tracks = tracksOf(patient);
  const pregnant = tracks.includes("pregnancy");
  const pcos = tracks.includes("pcos");
  const assessment = (patient.profile.assessmentData ?? {}) as Record<string, unknown>;
  const screenings = useQuery({ queryKey: ["screenings", patient.id], queryFn: () => fetchScreenings(patient.id), enabled: pregnant });
  const logs = useQuery({
    queryKey: ["pcos-analysis", patient.id, pregnant],
    queryFn: () => fetchPcosAnalysis(patient.id, { isPregnant: pregnant, heightCm: heightCmFromAssessment(assessment) }),
    enabled: pcos,
  });

  if (tracks.length === 0)
    return (
      <Empty
        title="Nothing to analyse yet"
        description={`${patient.name} is on general wellness. Screening is for pregnancy, and the cycle analysis is for PCOD/PCOS.`}
        action={
          <Button asChild>
            <Link to={`/doctor/patients?patient=${patient.id}`}>Open their record</Link>
          </Button>
        }
      />
    );

  return (
    <div className="bento">
      {pregnant &&
        (screenings.isPending ? (
          <LoadingState label="Loading their checks" className="col-span-full" />
        ) : screenings.error ? (
          <Empty
            title="Their checks didn't load"
            description="Check your connection and try again."
            action={<Button onClick={() => void screenings.refetch()}>Try again</Button>}
          />
        ) : screenings.data.length === 0 ? (
          <Empty
            title="No health check yet"
            description={`This fills in once ${patient.name} completes a health check from their app. Each check adds a point to every trend.`}
          />
        ) : (
          <ScreeningAnalysis key={patient.id} patientId={patient.id} name={patient.name} assessment={assessment} screenings={screenings.data} />
        ))}

      {pcos && (
        <>
          {pregnant ? (
            <h2 className="col-span-full px-1 pt-6 text-title2">Cycle, weight and movement</h2>
          ) : (
            <LogsHero patientId={patient.id} context={`${patient.name}, ${describeHealthTracks(tracks)}`} analysis={logs.data} />
          )}
          <LogAnalysis patientId={patient.id} analysis={logs.data} loading={logs.isPending} pregnant={pregnant} />
        </>
      )}
    </div>
  );
}

/** The top of a PCOD/PCOS analysis: how much has been logged, and what it says. */
function LogsHero({ patientId, context, analysis }: { patientId: string; context: string; analysis?: PcosAnalysis }) {
  const sources = analysis
    ? [
        analysis.cycles.cycleCount > 0,
        analysis.weight.entryCount > 0,
        analysis.activity.activeDaysPerWeek > 0,
        (analysis.acne?.entryCount ?? 0) > 0,
      ].filter(Boolean).length
    : 0;
  const change = analysis?.weight.changeKgPerMonth;
  return (
    <PageHero
      className="col-span-full"
      context={context}
      title={analysis?.insight.hasEnoughData ? "What their logs say about their plan" : "Their logs are still filling in"}
      titleAs="h2"
      photo="lavender"
      figure={
        analysis && {
          value: String(sources),
          share: sources / 4,
          label: `${sources} of 4 logs have entries`,
          unit: (
            <>
              of 4 logs
              <br />
              have entries
            </>
          ),
        }
      }
      statement={analysis?.insight.summary ?? "Reading their cycle, weight, movement and skin logs."}
      breakdown={
        analysis && (
          <HeroStats
            items={[
              { label: "Cycle", value: analysis.cycles.averageCycleLength ? `${Math.round(analysis.cycles.averageCycleLength)} days` : "No cycles" },
              {
                label: "Weight a month",
                value: change == null ? "No readings" : `${change > 0 ? "+" : ""}${change.toFixed(1)} kg`,
              },
              { label: "Active days", value: `${analysis.activity.activeDaysPerWeek} of 7`, share: analysis.activity.activeDaysPerWeek / 7 },
              { label: "Skin", value: analysis.acne?.severity ? analysis.acne.severity[0].toUpperCase() + analysis.acne.severity.slice(1) : "No check-ins" },
            ]}
          />
        )
      }
      window={{
        kicker: "Their plan",
        title: analysis?.insight.hasEnoughData ? "Tune it to these logs" : "Start from their profile",
        body: analysis?.insight.gaps[0],
        actions: (
          <Button asChild className={ON_PHOTO.solid}>
            <Link to={`/doctor/recipes?patientId=${patientId}`}>Plan their meals</Link>
          </Button>
        ),
      }}
    />
  );
}

const PatientAnalysis = () => {
  const [params, setParams] = useSearchParams();
  const patientId = params.get("patientId");
  const { patients, isLoading } = useDoctorPatients();
  const patient = patients.find((p) => p.id === patientId) ?? null;
  const choose = (next: DoctorPatient) => setParams({ patientId: next.id });

  return (
    <div className="page">
      <PageHeader
        className="md:items-center"
        title="Patient analysis"
        description={patient ? undefined : "Health checks for a pregnancy, and cycle, weight and movement logs for PCOD/PCOS."}
        actions={patient && <PatientPicker value={patient.id} onSelect={choose} />}
      />
      {patientId && isLoading ? (
        <LoadingState label="Loading their details" />
      ) : patient ? (
        <Analysis key={patient.id} patient={patient} />
      ) : (
        <ChoosePatient
          title="Who would you like to look at?"
          onChoose={choose}
          only={(p) => tracksOf(p).length > 0}
          none="Patients who are pregnant or managing PCOD/PCOS appear here once you accept their request."
        />
      )}
    </div>
  );
};

export default PatientAnalysis;
