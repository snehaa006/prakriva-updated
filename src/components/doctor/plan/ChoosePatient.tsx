import { Link } from "react-router-dom";

import { PersonMark } from "@/components/doctor/PersonMark";
import { Button } from "@/components/ui/button";
import { ArrowUpRight } from "@/components/ui/icons";
import { EmptyState, LoadingState } from "@/components/ui/state";
import { Tile } from "@/components/ui/tile";
import { useDoctorPatients, type DoctorPatient } from "@/hooks/useDoctorPatients";
import { toPatientProfile, tracksOf } from "@/lib/doctorPatient";
import { describeHealthTracks } from "@/lib/healthTrack";

/** What a planning page shows before anyone is chosen: the people to choose from. */
export function ChoosePatient({
  title,
  onChoose,
  only,
  none = "Patients appear here once you accept their request.",
}: {
  title: string;
  onChoose: (patient: DoctorPatient) => void;
  only?: (patient: DoctorPatient) => boolean;
  /** Said when the list is empty. */
  none?: string;
}) {
  const { patients, isLoading, error, refetch } = useDoctorPatients();
  if (isLoading) return <LoadingState label="Loading your patients" />;
  const shown = only ? patients.filter(only) : patients;
  if (shown.length === 0)
    return (
      <div className="rounded-3xl bg-card">
        <EmptyState
          title={error ? "Your patients didn't load" : "Nobody to show yet"}
          description={error ? "Check your connection and try again." : none}
          action={
            error ? (
              <Button onClick={() => void refetch()}>Try again</Button>
            ) : (
              <Button asChild>
                <Link to="/doctor/add-patient">See requests</Link>
              </Button>
            )
          }
        />
      </div>
    );
  return (
    <Tile title={title} note={`${shown.length} ${shown.length === 1 ? "person" : "people"}`}>
      <ul className="-mx-3 -mb-2">
        {shown.map((patient) => {
          const tracks = tracksOf(patient);
          const { currentConditions, allergies } = toPatientProfile(patient);
          return (
            <li key={patient.id} className="border-t border-foreground/10 first:border-t-0">
              <button
                type="button"
                onClick={() => onChoose(patient)}
                className="group grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-5 gap-y-1 rounded-2xl px-3 py-5 text-left transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:grid-cols-[auto_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)_auto]"
              >
                <PersonMark name={patient.name} tracks={tracks} size="lg" />
                <span className="min-w-0">
                  <span className="block truncate text-title1">{patient.name}</span>
                  <span className="mt-0.5 block text-subhead text-foreground-secondary">{describeHealthTracks(tracks)}</span>
                </span>
                {[
                  ["Living with", currentConditions.join(", ") || "Nothing noted"],
                  ["Keep out", allergies.join(", ") || "Nothing noted"],
                ].map(([label, value]) => (
                  <span key={label} className="hidden min-w-0 lg:block">
                    <span className="block text-footnote text-foreground-secondary">{label}</span>
                    <span className="block truncate text-headline">{value}</span>
                  </span>
                ))}
                <span aria-hidden className="grid h-12 w-12 place-items-center rounded-full bg-secondary transition-colors group-hover:bg-night group-hover:text-night-foreground">
                  <ArrowUpRight className="h-5 w-5" />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </Tile>
  );
}
