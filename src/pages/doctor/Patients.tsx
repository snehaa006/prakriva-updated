// Everyone this doctor looks after: how their week is going at a glance, and
// the full record one press away.

import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { BookOpen, CalendarPlus, ChefHat, LineChart, Search } from "@/components/ui/icons";
import { toast } from "sonner";

import { WeekMeals } from "@/components/charts";
import { PatientRecord } from "@/components/doctor/PatientRecord";
import { PersonMark } from "@/components/doctor/PersonMark";
import { ListDetail } from "@/components/layout/ListDetail";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState, LoadingState } from "@/components/ui/state";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAppointments, usePracticeMeals, usePracticeRequests } from "@/hooks/usePractice";
import { dayInSentence, formatTime, upcoming } from "@/lib/appointments";
import type { HealthTrack } from "@/lib/healthTrack";
import { lastNDates, weekdayInitial } from "@/lib/lifestyleLog";
import { cn } from "@/lib/utils";
import { adherence, type PracticeRequest } from "@/services/practiceService";

type Filter = "all" | HealthTrack | "general";

const inFilter = (patient: PracticeRequest, filter: Filter) =>
  filter === "all" || (filter === "general" ? patient.tracks.length === 0 : patient.tracks.includes(filter));

const Patients = () => {
  const navigate = useNavigate();
  const { patients, error, isFirstLoad } = usePracticeRequests();
  const { appointments } = useAppointments();
  const meals = usePracticeMeals(patients.map((p) => p.patientId));
  const [params, setParams] = useSearchParams();
  const chosenId = params.get("patient");
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (error) toast.error("Your patients didn't load. Check your connection and try again.");
  }, [error]);

  const choose = (id: string | null) => setParams(id ? { patient: id } : {}, { replace: true });

  const shown = useMemo(() => {
    const term = search.trim().toLowerCase();
    return patients
      .filter((p) => inFilter(p, filter))
      .filter(
        (p) =>
          !term ||
          [p.patientName, p.patientEmail, p.patientCode, ...(p.record.assessmentData?.currentConditions ?? [])]
            .join(" ")
            .toLowerCase()
            .includes(term),
      );
  }, [patients, filter, search]);

  if (isFirstLoad) return <LoadingState label="Loading your patients" />;

  const ahead = upcoming(appointments);
  const dates = lastNDates(7);
  const chosen = patients.find((p) => p.patientId === chosenId) ?? shown[0];
  const count = (f: Filter) => patients.filter((p) => inFilter(p, f)).length;

  const weekOf = (patient: PracticeRequest) =>
    dates.map((date) => {
      const day = meals[patient.patientId]?.find((d) => d.date === date);
      return { label: weekdayInitial(date), done: day?.eaten ?? 0, planned: day?.total ?? 0 };
    });

  return (
    <div className="page">
      <PageHeader
        title="Patients"
        oneAction
        description="Everyone you look after, and how their week on the plan is going."
        actions={
          <Button onClick={() => navigate("/doctor/appointments?new=1")}>
            <CalendarPlus /> Book a visit
          </Button>
        }
      />

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <Tabs className="min-w-0" value={filter} onValueChange={(value) => setFilter(value as Filter)}>
          <TabsList>
            <TabsTrigger value="all">All {count("all")}</TabsTrigger>
            <TabsTrigger value="pregnancy">Pregnancy {count("pregnancy")}</TabsTrigger>
            <TabsTrigger value="pcos">PCOD / PCOS {count("pcos")}</TabsTrigger>
            <TabsTrigger value="general">General {count("general")}</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="relative md:w-64">
          <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-secondary" />
          <Input
            type="search"
            aria-label="Search patients"
            placeholder="Name, ID or condition"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="border-0 bg-card pl-10"
          />
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="rounded-3xl bg-card">
          <EmptyState
            title={patients.length === 0 ? "No patients yet" : "No one matches"}
            description={
              patients.length === 0
                ? "People join this list when you accept their request."
                : "Try another name, or clear the filter."
            }
            action={
              patients.length === 0 ? (
                <Button onClick={() => navigate("/doctor/add-patient")}>See requests</Button>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => {
                    setFilter("all");
                    setSearch("");
                  }}
                >
                  Show everyone
                </Button>
              )
            }
          />
        </div>
      ) : (
        <ListDetail
          title={chosen?.patientName ?? "Patient"}
          open={!!chosenId}
          onClose={() => choose(null)}
          list={
            <ul className="grid grid-cols-[minmax(0,1fr)] gap-2.5 md:grid-cols-2 xl:grid-cols-1">
              {shown.map((patient) => {
                const selected = chosen?.patientId === patient.patientId;
                const share = adherence(meals[patient.patientId]);
                const visit = ahead.find((a) => a.patientId === patient.patientId);
                const allergies = patient.record.allergies ?? [];
                return (
                  <li key={patient.patientId}>
                    <button
                      type="button"
                      onClick={() => choose(patient.patientId)}
                      aria-pressed={selected}
                      className={cn(
                        "press flex h-full w-full flex-col gap-4 rounded-3xl bg-card p-card text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        selected && "xl:ring-2 xl:ring-foreground",
                      )}
                    >
                      <span className="flex w-full items-center gap-3.5">
                        <PersonMark name={patient.patientName} tracks={patient.tracks} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-headline">{patient.patientName}</span>
                          <span className="block truncate text-footnote text-foreground-secondary">
                            {patient.record.assessmentData?.currentConditions?.join(", ") || "No conditions noted"}
                          </span>
                        </span>
                        {share !== null && (
                          <span className="text-title2 tabular-nums" aria-label={`${Math.round(share * 100)} per cent of meals eaten`}>
                            {Math.round(share * 100)}%
                          </span>
                        )}
                      </span>
                      <span className="w-full">
                        <WeekMeals days={weekOf(patient)} compact className="mt-0" />
                      </span>
                      <span className="flex w-full flex-wrap justify-between gap-x-4 gap-y-1 text-footnote">
                        <span>
                          {visit ? `Next visit ${dayInSentence(visit.date)}, ${formatTime(visit.time)}` : "No visit booked"}
                        </span>
                        {allergies.length > 0 && <span className="font-semibold">Allergic to {allergies.join(", ").toLowerCase()}</span>}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          }
          detail={
            chosen && (
              <PatientRecord
                request={chosen}
                actions={
                  <div className="flex flex-wrap gap-2">
                    <Button onClick={() => navigate(`/doctor/appointments?patientId=${chosen.patientId}`)}>
                      <CalendarPlus /> Book a visit
                    </Button>
                    <Button variant="secondary" onClick={() => navigate(`/doctor/recipes?patientId=${chosen.patientId}`)}>
                      <ChefHat /> Write a plan
                    </Button>
                    <Button variant="secondary" onClick={() => navigate(`/doctor/diet-charts?patientId=${chosen.patientId}`)}>
                      <BookOpen /> Diet charts
                    </Button>
                    {chosen.tracks.includes("pregnancy") && (
                      <Button variant="secondary" onClick={() => navigate(`/doctor/patient-analysis?patientId=${chosen.patientId}`)}>
                        <LineChart /> Analysis
                      </Button>
                    )}
                  </div>
                }
              />
            )
          }
        />
      )}
    </div>
  );
};

export default Patients;
