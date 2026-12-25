import { useMemo, useState } from "react";
import { BadgeCheck, MapPin, Phone, Search, Star } from "@/components/ui/icons";

import { AskDoctor } from "@/components/patient/consult/AskDoctor";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ON_PHOTO, PageHeader, PagePhoto } from "@/components/ui/page-header";
import { EmptyState, LoadingState } from "@/components/ui/state";
import { useConsult } from "@/hooks/useConsult";
import { MODE_LABELS, describeDay, formatTime, toMode } from "@/lib/appointments";
import { cn } from "@/lib/utils";
import { initialsOf } from "@/services/avatarService";
import { withDoctorTitle, type ConsultationRequest, type Doctor } from "@/services/doctorService";

// A colour per doctor, so a face in the directory is easy to find again.
const TONES = ["bg-tile-rose", "bg-tile-lilac", "bg-tile-leaf", "bg-tile-marigold"];
const modesOf = (doctor: Doctor) => (doctor.consultationModes ?? []).map((mode) => MODE_LABELS[toMode(mode)]);
const cityOf = (doctor: Doctor) => doctor.clinicAddress?.split(",").pop()?.trim();

const Initials = ({ doctor, tone, className }: { doctor: Doctor; tone: string; className?: string }) => (
  <Avatar className={cn("h-16 w-16", className)}>
    <AvatarFallback className={cn("text-title3", tone)}>{initialsOf(doctor.name)}</AvatarFallback>
  </Avatar>
);

const Rating = ({ doctor }: { doctor: Doctor }) =>
  doctor.rating && doctor.totalReviews > 0 ? (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <Star aria-hidden className="h-4 w-4 fill-marigold text-marigold" />
      <span className="font-bold tabular-nums">{doctor.rating.toFixed(1)}</span>
      <span className="text-foreground-secondary">({doctor.totalReviews})</span>
      <span className="sr-only">out of 5</span>
    </span>
  ) : (
    <span className="text-foreground-secondary">No reviews yet</span>
  );

/** The one thing to do with a doctor, given where things stand. */
const Ask = ({ request, onAsk }: { request?: ConsultationRequest; onAsk: () => void }) => {
  if (request?.status === "accepted")
    return (
      <p className="inline-flex min-h-11 items-center gap-2 text-footnote font-semibold">
        <BadgeCheck aria-hidden className="h-5 w-5" /> Your doctor
      </p>
    );
  if (request?.status === "pending") return <p className="inline-flex min-h-11 items-center text-footnote font-semibold">Waiting for a reply</p>;
  return <Button onClick={onAsk}>{request ? "Ask again" : "Ask for a consultation"}</Button>;
};

const ConsultDoctor = () => {
  const { doctors, standing, visit, isLoading, error, retry, ask } = useConsult();
  const [query, setQuery] = useState("");
  const [focus, setFocus] = useState<string | null>(null);
  const [viewing, setViewing] = useState<Doctor | null>(null);
  const [asking, setAsking] = useState<Doctor | null>(null);

  const specialities = useMemo(() => {
    const counts = new Map<string, number>();
    for (const doctor of doctors) for (const s of doctor.ayurvedicSpecialization ?? []) counts.set(s, (counts.get(s) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([name]) => name).slice(0, 8);
  }, [doctors]);

  if (isLoading && !error) return <LoadingState label="Finding doctors" />;

  const toneOf = (doctor: Doctor) => TONES[doctors.indexOf(doctor) % TONES.length];
  const mine = doctors.filter((d) => standing.get(d.id)?.status === "accepted");
  const waiting = doctors.filter((d) => standing.get(d.id)?.status === "pending");
  const lead = mine.find((d) => d.id === visit?.doctorId) ?? mine[0];

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const found = doctors.filter((doctor) => {
    if (mine.includes(doctor)) return false;
    if (focus && !doctor.ayurvedicSpecialization?.includes(focus)) return false;
    const text = [doctor.name, doctor.clinicName, doctor.clinicAddress, doctor.bio, ...(doctor.ayurvedicSpecialization ?? []), ...(doctor.languages ?? []), ...modesOf(doctor)]
      .join(" ")
      .toLowerCase();
    return words.every((word) => text.includes(word));
  });

  return (
    <div className="page">
      <PageHeader title="Consult a doctor" description="Every doctor here has had their licence checked." />

      <section className="relative isolate grid gap-8 overflow-hidden rounded-3xl bg-night p-5 text-white sm:p-7 lg:grid-cols-[1fr_auto] lg:items-end lg:p-8">
        <PagePhoto photo="garden" />
        <div className="flex min-h-40 min-w-0 flex-col justify-end gap-5">
          <div>
            <h2 className="font-airy text-display-sm lg:text-display-md">
              {lead
                ? `${withDoctorTitle(lead.name)} looks after you`
                : waiting.length > 0
                  ? `Waiting on ${withDoctorTitle(waiting[0].name)}`
                  : "Find someone to look after you"}
            </h2>
            <p className="mt-3 max-w-prose text-subhead text-white/90">
              {lead
                ? [lead.clinicName, lead.clinicAddress].filter(Boolean).join(", ")
                : waiting.length > 0
                  ? "They have your request and your health profile. We'll tell you as soon as they answer."
                  : "Send a request to a doctor below. Once they accept, they can see your plan and book you in."}
            </p>
            {lead && waiting.length > 0 && (
              <p className="mt-1 text-subhead text-white/90">You're also waiting to hear from {waiting.map((d) => withDoctorTitle(d.name)).join(" and ")}.</p>
            )}
          </div>
          {lead && (
            <div className="flex flex-wrap gap-2">
              <Button className={ON_PHOTO.solid} onClick={() => setViewing(lead)}>
                See profile
              </Button>
              {lead.phoneNumber && (
                <Button asChild variant="outline" className={ON_PHOTO.ghost}>
                  <a href={`tel:${lead.phoneNumber.replace(/\s/g, "")}`}>
                    <Phone /> Call the clinic
                  </a>
                </Button>
              )}
            </div>
          )}
        </div>
        {lead && (
          <div className="tile-glass min-w-0 rounded-3xl p-5 lg:w-72">
            <p className="text-footnote text-white/90">Next visit</p>
            {visit ? (
              <>
                <p className="mt-3 text-title1">{describeDay(visit.date)}</p>
                <p className="text-title3 tabular-nums">{formatTime(visit.time)}</p>
                <p className="mt-2 text-footnote text-white/90">
                  {MODE_LABELS[visit.mode]}, {visit.duration} minutes
                </p>
              </>
            ) : (
              <p className="mt-3 text-subhead">Nothing booked yet. Your doctor sets the time, and it shows up here and on Today.</p>
            )}
          </div>
        )}
      </section>

      <section aria-labelledby="directory" className="space-y-4 pt-4">
        <div className="flex flex-col gap-4 px-1 md:flex-row md:items-end md:justify-between">
          <h2 id="directory" className="text-title2">
            {lead ? "Other doctors" : "Doctors on Prakriva"}
          </h2>
          <div className="relative md:w-96">
            <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-secondary" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} type="search" aria-label="Search doctors" placeholder="Name, city, language or condition" className="rounded-full border-transparent pl-11" />
          </div>
        </div>
        {specialities.length > 1 && (
          <div role="group" aria-label="Speciality" className="scroll-row gap-1.5">
            <Chip on={focus === null} className={cn(focus !== null && "bg-card")} onClick={() => setFocus(null)}>
              All
            </Chip>
            {specialities.map((name) => (
              <Chip key={name} on={focus === name} className={cn(focus !== name && "bg-card")} onClick={() => setFocus(focus === name ? null : name)}>
                {name}
              </Chip>
            ))}
          </div>
        )}

        {error ? (
          <div className="rounded-3xl bg-card">
            <EmptyState title="The directory didn't load" description="Check your connection and try again." action={<Button onClick={retry}>Try again</Button>} />
          </div>
        ) : found.length === 0 ? (
          <div className="rounded-3xl bg-card">
            <EmptyState
              title={doctors.length === 0 ? "No doctors are taking patients yet" : "Nobody matches that"}
              description={doctors.length === 0 ? "New doctors appear here once their licence is checked." : "Try fewer words, or look across every speciality."}
              action={
                doctors.length > 0 && (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setQuery("");
                      setFocus(null);
                    }}
                  >
                    Show everyone
                  </Button>
                )
              }
            />
          </div>
        ) : (
          <ul className="grid gap-stack md:grid-cols-2 2xl:grid-cols-3">
            {found.map((doctor) => (
              <li key={doctor.id} className="relative flex min-w-0 flex-col gap-5 rounded-3xl bg-card p-card">
                <div className="flex items-start gap-4">
                  <Initials doctor={doctor} tone={toneOf(doctor)} />
                  <div className="min-w-0 flex-1">
                    <h3 className="text-headline">{withDoctorTitle(doctor.name)}</h3>
                    <p className="text-footnote text-foreground-secondary">{doctor.clinicName}</p>
                    {cityOf(doctor) && (
                      <p className="mt-0.5 flex items-center gap-1.5 text-footnote text-foreground-secondary">
                        <MapPin aria-hidden className="h-3.5 w-3.5 shrink-0" /> {cityOf(doctor)}
                      </p>
                    )}
                  </div>
                </div>
                <p className="line-clamp-2 text-subhead">{doctor.bio || doctor.ayurvedicSpecialization?.join(", ")}</p>
                <p className="flex flex-wrap gap-x-5 gap-y-1 text-footnote">
                  <Rating doctor={doctor} />
                  {doctor.yearsOfExperience > 0 && <span>{doctor.yearsOfExperience} years in practice</span>}
                  {doctor.consultationFee && <span className="font-bold">₹{doctor.consultationFee}</span>}
                </p>
                <div className="mt-auto flex flex-wrap items-center gap-2">
                  <Ask request={standing.get(doctor.id)} onAsk={() => setAsking(doctor)} />
                  <Button variant="ghost" aria-label={`Profile of ${withDoctorTitle(doctor.name)}`} onClick={() => setViewing(doctor)}>
                    Profile
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {viewing && (
        <Dialog open onOpenChange={(open) => !open && setViewing(null)}>
          <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
            <DialogHeader className="mb-5 flex-row items-center gap-4 space-y-0 pr-8 text-left">
              <Initials doctor={viewing} tone={toneOf(viewing)} className="h-20 w-20" />
              <div className="min-w-0">
                <DialogTitle className="text-title2">{withDoctorTitle(viewing.name)}</DialogTitle>
                <DialogDescription>{viewing.ayurvedicSpecialization?.join(", ")}</DialogDescription>
                <p className="mt-1 text-footnote">
                  <Rating doctor={viewing} />
                </p>
              </div>
            </DialogHeader>
            {viewing.bio && <p className="text-subhead">{viewing.bio}</p>}
            <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4 rounded-2xl bg-muted p-4 text-footnote">
              {(
                [
                  ["Clinic", [viewing.clinicName, viewing.clinicAddress].filter(Boolean).join(", ")],
                  ["Experience", viewing.yearsOfExperience > 0 ? `${viewing.yearsOfExperience} years` : ""],
                  ["Fee", viewing.consultationFee ? `₹${viewing.consultationFee}` : ""],
                  ["Hours", viewing.workingHours],
                  ["Meets you", modesOf(viewing).join(", ")],
                  ["Speaks", viewing.languages?.join(", ")],
                  ["Studied", viewing.education?.join(", ")],
                ] as [string, string | undefined][]
              )
                .filter(([, value]) => value)
                .map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-foreground-secondary">{label}</dt>
                    <dd className="mt-0.5 font-semibold">{value}</dd>
                  </div>
                ))}
            </dl>
            <div className="mt-6">
              <Ask
                request={standing.get(viewing.id)}
                onAsk={() => {
                  setAsking(viewing);
                  setViewing(null);
                }}
              />
            </div>
          </DialogContent>
        </Dialog>
      )}
      {asking && <AskDoctor doctor={asking} onAsk={ask} onClose={() => setAsking(null)} />}
    </div>
  );
};

export default ConsultDoctor;
