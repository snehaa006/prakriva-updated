// The doctor's first screen of the day: who is next, who is waiting for an
// answer, and which patients are drifting from their plan.

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CalendarPlus, Check } from "@/components/ui/icons";
import { toast } from "sonner";

import { Columns, WeekMeals } from "@/components/charts";
import { WeekBoard } from "@/components/doctor/WeekBoard";
import { PersonMark } from "@/components/doctor/PersonMark";
import { Button } from "@/components/ui/button";
import { ON_PHOTO } from "@/components/ui/page-header";
import { HeroStats, PageHero } from "@/components/ui/page-hero";
import { EmptyState, LoadingState } from "@/components/ui/state";
import { Quiet, Statement } from "@/components/ui/statement";
import { Tile } from "@/components/ui/tile";
import { useApp } from "@/context/AppContext";
import { useCachedPageData } from "@/hooks/useCachedPageData";
import { useAppointments, usePracticeMeals, usePracticeRequests } from "@/hooks/usePractice";
import { dayInSentence, describeDay, formatTime, MODE_LABELS, nextVisit, TYPE_LABELS, upcoming } from "@/lib/appointments";
import { shareOf } from "@/lib/heroFigure";
import { addDays, lastNDates, todayIso, weekdayInitial } from "@/lib/lifestyleLog";
import { withDoctorTitle } from "@/services/doctorService";
import {
  adherence,
  fetchNotices,
  markNoticesRead,
  respondToRequest,
  type PracticeRequest,
} from "@/services/practiceService";

/** Below this share of meals eaten over a week, a patient is worth a message. */
const DRIFTING = 0.65;

const greeting = (hour = new Date().getHours()) =>
  hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** "Asha", "Asha and Ravi", "Asha, Ravi and 2 more". First names only. */
const listNames = (names: string[]) => {
  const first = names.map((n) => n.split(" ")[0]);
  if (first.length <= 1) return first.join("");
  if (first.length === 2) return first.join(" and ");
  return `${first[0]}, ${first[1]} and ${first.length - 2} more`;
};

const DoctorDashboard = () => {
  const navigate = useNavigate();
  const { user, doctor } = useApp();
  const { doctorId, requests, patients, isFirstLoad, refresh } = usePracticeRequests();
  const { appointments } = useAppointments();
  const meals = usePracticeMeals(patients.map((p) => p.patientId));
  const [answering, setAnswering] = useState(false);

  const { data: notices = [], refresh: refreshNotices } = useCachedPageData(
    ["doctor-notices", doctorId],
    () => fetchNotices(doctorId as string),
    { enabled: !!doctorId, refreshMs: 30_000 },
  );

  if (isFirstLoad) return <LoadingState label="Opening your practice" />;

  const today = todayIso();
  const pending = requests.filter((r) => r.status === "pending");
  const first = pending[0];
  const ahead = upcoming(appointments, today);
  const todays = appointments.filter((a) => a.date === today && a.status !== "cancelled");
  const now = new Date().toTimeString().slice(0, 5);
  const seen = todays.filter((a) => a.status === "completed" || a.time.slice(0, 5) < now).length;
  const next = nextVisit(appointments);

  const dates = lastNDates(7);
  const withMeals = patients.map((patient) => ({
    patient,
    week: adherence(meals[patient.patientId]),
    days: dates.map((date) => {
      const day = meals[patient.patientId]?.find((d) => d.date === date);
      return { label: weekdayInitial(date), done: day?.eaten ?? 0, planned: day?.total ?? 0 };
    }),
  }));
  const tracked = withMeals.filter((p) => p.week !== null);
  const average = tracked.length ? tracked.reduce((sum, p) => sum + (p.week ?? 0), 0) / tracked.length : null;
  const drifting = tracked.filter((p) => (p.week ?? 1) < DRIFTING).sort((a, b) => (a.week ?? 0) - (b.week ?? 0));

  const inTrack = (track: "pregnancy" | "pcos") => patients.filter((p) => p.tracks.includes(track));
  const pregnant = inTrack("pregnancy").length;
  const pcosOnly = inTrack("pcos").filter((p) => !p.tracks.includes("pregnancy")).length;
  const unread = notices.filter((n) => !n.read);

  const accept = async (request: PracticeRequest) => {
    setAnswering(true);
    try {
      await respondToRequest(request, "accept");
      await refresh();
      toast.success(`${request.patientName} is now your patient. We've let them know.`);
    } catch {
      toast.error("That didn't save. Check your connection and try again.");
    } finally {
      setAnswering(false);
    }
  };

  const readAll = async () => {
    if (!doctorId) return;
    try {
      await markNoticesRead(doctorId, unread.map((n) => n.id));
      await refreshNotices();
    } catch {
      toast.error("Could not mark them as read.");
    }
  };

  const name = doctor?.name || user?.name || "Doctor";

  return (
    <div className="page">
      <div className="bento">
        {/* The day: how many visits, and who's next. */}
        <PageHero
          className="col-span-full"
          context={new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}
          title={`${greeting()}, ${withDoctorTitle(name)}`}
          photo="lavender"
          figure={{
            value: String(todays.length),
            share: shareOf(seen, todays.length),
            label: `${plural(todays.length, "visit")} today, ${seen} done`,
            unit: (
              <>
                {todays.length === 1 ? "visit" : "visits"}
                <br />
                today
              </>
            ),
          }}
          statement={
            pending.length > 0
              ? `${plural(pending.length, "person is", "people are")} waiting for an answer.`
              : todays.length > 0
                ? `${seen === todays.length ? "All done." : seen > 0 ? `${seen} done so far.` : "None started yet."} No one is waiting for an answer.`
                : "A quiet day. No one is waiting for an answer."
          }
          breakdown={
            <HeroStats
              items={[
                { label: "Patients", value: patients.length },
                { label: "Waiting", value: pending.length },
                { label: "Booked this week", value: ahead.filter((a) => a.date <= addDays(today, 7)).length },
                { label: "Meals followed", value: average === null ? "None yet" : `${Math.round(average * 100)}%`, share: average ?? 0 },
              ]}
            />
          }
          window={
            next
              ? {
                  kicker: `Next, ${dayInSentence(next.date, today)} at ${formatTime(next.time)}`,
                  title: next.patientName,
                  body: `${TYPE_LABELS[next.type]}, ${MODE_LABELS[next.mode].toLowerCase()}, ${next.duration} min`,
                  actions: (
                    <Button className={ON_PHOTO.solid} onClick={() => navigate(`/doctor/patients?patient=${next.patientId}`)}>
                      Open record
                    </Button>
                  ),
                }
              : {
                  kicker: "Next visit",
                  title: "Nothing booked yet",
                  actions: (
                    <Button className={ON_PHOTO.solid} onClick={() => navigate("/doctor/appointments?new=1")}>
                      <CalendarPlus /> Book a visit
                    </Button>
                  ),
                }
          }
        />

        {/* The decision only the doctor can make. */}
        <Tile
          tone="night"
          title={first ? "Waiting for your answer" : "No one waiting"}
          aside={
            pending.length > 1 && (
              <Link to="/doctor/add-patient" className="rounded-full bg-white/10 px-3 py-1.5 text-footnote font-semibold hover:bg-white/20">
                {pending.length - 1} more
              </Link>
            )
          }
          className="col-span-full min-h-64 xl:col-span-5"
        >
          {first ? (
            <div className="mt-auto">
              <p className="text-title1">{first.patientName}</p>
              {first.message && <p className="mt-2 line-clamp-3 max-w-[46ch] text-subhead text-night-muted">{first.message}</p>}
              <div className="mt-5 flex flex-wrap gap-2">
                <Button className="bg-white text-night hover:bg-rose-100" disabled={answering} onClick={() => accept(first)}>
                  <Check /> Accept
                </Button>
                <Button
                  variant="ghost"
                  className="text-white hover:bg-white/10 hover:text-white"
                  onClick={() => navigate(`/doctor/add-patient?request=${first.id}`)}
                >
                  Read their record
                </Button>
              </div>
            </div>
          ) : (
            <p className="mt-auto max-w-[30ch] text-title2">You've answered everyone. New requests show up here.</p>
          )}
        </Tile>

        <Tile title="How everyone is doing" to="/doctor/patients" className="col-span-full xl:col-span-7">
          <Statement className="max-w-[24em]">
            {average === null ? (
              <Quiet>No one has logged meals yet. Their week shows up here when they do.</Quiet>
            ) : (
              <>
                {Math.round(average * 100)}% <Quiet>of planned meals were eaten this week.</Quiet>{" "}
                {drifting.length === 0 ? "Everyone is keeping up." : `${listNames(drifting.map((d) => d.patient.patientName))} could use a message.`}
              </>
            )}
          </Statement>
          <Columns
            items={[
              { label: "Pregnancy", value: pregnant },
              { label: "PCOD / PCOS", value: pcosOnly },
              { label: "General", value: patients.length - pregnant - pcosOnly },
            ]}
          />
        </Tile>

        <WeekBoard appointments={ahead} from={today} className="col-span-full" />

        <Tile title="Patients this week" note="Meals eaten each day, last seven days" className="col-span-full xl:col-span-8">
          {withMeals.length === 0 ? (
            <EmptyState
              title="No patients yet"
              description="People appear here once you accept their request."
              action={<Button onClick={() => navigate("/doctor/add-patient")}>See requests</Button>}
            />
          ) : (
            <ul className="-mx-2">
              {withMeals.slice(0, 6).map(({ patient, week, days }) => (
                <li key={patient.patientId}>
                  <Link
                    to={`/doctor/patients?patient=${patient.patientId}`}
                    className="grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-2 rounded-2xl p-2 transition-colors hover:bg-secondary sm:grid-cols-[auto_minmax(0,1fr)_15rem_3rem]"
                  >
                    <PersonMark name={patient.patientName} tracks={patient.tracks} />
                    <span className="min-w-0">
                      <span className="block truncate text-headline">{patient.patientName}</span>
                      <span className="block truncate text-caption1 text-foreground-secondary">
                        {patient.record.assessmentData?.currentConditions?.join(", ") || "No conditions noted"}
                      </span>
                    </span>
                    <span className="order-last col-span-3 sm:order-none sm:col-span-1">
                      <WeekMeals days={days} compact className="mt-0" />
                    </span>
                    <span className="text-right text-headline tabular-nums">
                      {week === null ? "" : `${Math.round(week * 100)}%`}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Tile>

          <Tile
            className="col-span-full xl:col-span-4"
            title="What's new"
            aside={
              unread.length > 0 && (
                <Button size="sm" variant="ghost" className="-mr-2 -mt-1.5 text-foreground" onClick={readAll}>
                  Mark all read
                </Button>
              )
            }
          >
            {notices.length === 0 ? (
              <p className="text-subhead">Nothing new. Updates from patients land here.</p>
            ) : (
              <ul className="space-y-3">
                {notices.slice(0, 4).map((notice) => (
                  <li key={notice.id} className="flex gap-3 text-footnote">
                    <span
                      aria-hidden
                      className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${notice.read ? "bg-foreground/20" : "bg-primary"}`}
                    />
                    <span className={notice.read ? "" : "font-semibold"}>
                      {notice.message}
                      <span className="block text-caption1 font-normal opacity-80">
                        {describeDay(notice.createdAt.slice(0, 10), today)}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Tile>
      </div>
    </div>
  );
};

export default DoctorDashboard;
