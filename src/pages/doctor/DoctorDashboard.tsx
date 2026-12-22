// The doctor's first screen of the day: who is next, who is waiting for an
// answer, and which patients are drifting from their plan.

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CalendarPlus, Check } from "lucide-react";
import { toast } from "sonner";

import { ArcGauge, ShareBar, WeekMeals } from "@/components/charts";
import { PersonMark } from "@/components/doctor/PersonMark";
import { Button } from "@/components/ui/button";
import { ON_PHOTO } from "@/components/ui/page-header";
import { HeroStats, PageHero } from "@/components/ui/page-hero";
import { EmptyState, LoadingState } from "@/components/ui/state";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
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

const RANGES = { today: 0, week: 6, month: 30 } as const;
type Range = keyof typeof RANGES;

/** Below this share of meals eaten over a week, a patient is worth a message. */
const DRIFTING = 0.65;

const greeting = (hour = new Date().getHours()) =>
  hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

const DoctorDashboard = () => {
  const navigate = useNavigate();
  const { user, doctor } = useApp();
  const { doctorId, requests, patients, isFirstLoad, refresh } = usePracticeRequests();
  const { appointments } = useAppointments();
  const meals = usePracticeMeals(patients.map((p) => p.patientId));
  const [range, setRange] = useState<Range>("week");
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
  const inRange = ahead.filter((a) => a.date <= addDays(today, RANGES[range]));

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

        <Tile tone="rose" title="Plans followed" note="Meals eaten, last 7 days" className="md:col-span-3 xl:col-span-3">
          <ArcGauge
            value={average ?? 0}
            label={average === null ? "No meals logged yet" : `${Math.round(average * 100)} per cent of planned meals eaten`}
            className="mt-auto max-w-[12rem]"
          >
            <p className="text-title2 tabular-nums sm:text-figure-sm">{average === null ? "None" : `${Math.round(average * 100)}%`}</p>
            <p className="mt-1 text-caption1">{plural(tracked.length, "patient")}</p>
          </ArcGauge>
        </Tile>

        <Tile
          tone="marigold"
          title="Worth a message"
          note={`Under ${Math.round(DRIFTING * 100)}% of meals`}
          className="md:col-span-3 xl:col-span-4"
        >
          {drifting.length > 0 ? (
            <ul className="mt-auto space-y-1">
              {drifting.slice(0, 3).map(({ patient, week }) => (
                <li key={patient.patientId}>
                  <Link
                    to={`/doctor/patients?patient=${patient.patientId}`}
                    className="-mx-2 flex min-h-11 items-center justify-between gap-3 rounded-xl px-2 text-subhead font-semibold hover:bg-white/40"
                  >
                    <span className="truncate">{patient.patientName}</span>
                    <span className="tabular-nums">{Math.round((week ?? 0) * 100)}%</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-auto text-title3 text-balance">
              {tracked.length > 0 ? "Everyone is keeping up." : "No one has logged meals yet."}
            </p>
          )}
        </Tile>

        <Tile tone="lilac" title="Who you look after" to="/doctor/patients" className="col-span-full md:col-span-6 xl:col-span-5">
          <p className="mt-auto">
            <span className="text-figure tabular-nums">{patients.length}</span>
            <span className="ml-2 text-title3">{patients.length === 1 ? "patient" : "patients"}</span>
          </p>
          <ShareBar
            className="mt-0"
            parts={[
              { label: "Pregnancy", value: pregnant, text: String(pregnant), className: "bg-plum-700" },
              { label: "PCOD / PCOS", value: pcosOnly, text: String(pcosOnly), className: "bg-primary" },
              {
                label: "General",
                value: patients.length - pregnant - pcosOnly,
                text: String(patients.length - pregnant - pcosOnly),
                className: "bg-white",
              },
            ]}
          />
        </Tile>

        <Tile title="Patients this week" note="A block for each meal, filled when eaten" className="col-span-full xl:col-span-7">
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

        <div className="col-span-full grid content-start gap-stack md:grid-cols-2 xl:col-span-5 xl:grid-cols-1">
          <Tile
            title="Coming up"
            aside={
              <Tabs value={range} onValueChange={(value) => setRange(value as Range)}>
                <TabsList className="min-h-0 bg-secondary">
                  <TabsTrigger value="today" className="px-3 py-1.5">Today</TabsTrigger>
                  <TabsTrigger value="week" className="px-3 py-1.5">Week</TabsTrigger>
                  <TabsTrigger value="month" className="px-3 py-1.5">Month</TabsTrigger>
                </TabsList>
              </Tabs>
            }
          >
            {inRange.length === 0 ? (
              <p className="py-6 text-subhead text-foreground-secondary">Nothing booked in this window.</p>
            ) : (
              <ul className="space-y-1">
                {inRange.slice(0, 5).map((visit) => (
                  <li key={visit.id} className="flex items-center gap-4 py-1.5">
                    <span className="w-[5.5rem] shrink-0 rounded-xl bg-secondary px-3 py-2 text-center">
                      <span className="block text-footnote font-bold tabular-nums">{formatTime(visit.time)}</span>
                      <span className="block text-caption2 text-foreground-secondary">{describeDay(visit.date, today)}</span>
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-headline">{visit.patientName}</span>
                      <span className="block truncate text-caption1 text-foreground-secondary">
                        {TYPE_LABELS[visit.type]}, {MODE_LABELS[visit.mode].toLowerCase()}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <Button variant="secondary" className="mt-auto" onClick={() => navigate("/doctor/appointments")}>
              Open the calendar
            </Button>
          </Tile>

          <Tile
            tone="leaf"
            title="What's new"
            aside={
              unread.length > 0 && (
                <Button size="sm" variant="ghost" className="-mr-2 -mt-1.5 text-foreground hover:bg-white/40" onClick={readAll}>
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
    </div>
  );
};

export default DoctorDashboard;
