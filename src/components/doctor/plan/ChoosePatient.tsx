import { Link } from "react-router-dom";

import { PersonMark } from "@/components/doctor/PersonMark";
import { Button } from "@/components/ui/button";
import { EmptyState, LoadingState } from "@/components/ui/state";
import { Tile } from "@/components/ui/tile";
import { useDoctorPatients, type DoctorPatient } from "@/hooks/useDoctorPatients";
import { tracksOf } from "@/lib/doctorPatient";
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
    <Tile title={title}>
      <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {shown.map((patient) => {
          const tracks = tracksOf(patient);
          return (
            <li key={patient.id}>
              <button
                type="button"
                onClick={() => onChoose(patient)}
                className="press flex w-full items-center gap-3 rounded-2xl bg-secondary p-3 text-left transition-colors hover:bg-tile-rose focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <PersonMark name={patient.name} tracks={tracks} />
                <span className="min-w-0">
                  <span className="block truncate text-subhead font-semibold">{patient.name}</span>
                  <span className="block truncate text-footnote text-foreground-secondary">{describeHealthTracks(tracks)}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </Tile>
  );
}
