// The doctor's calendar. Pick a day on the month, see that day as a timeline.

import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { CalendarPlus, Check, MapPin, MoreHorizontal, Phone, UserRound, UserX, Video, X } from "@/components/ui/icons";
import { toast } from "sonner";

import { Columns } from "@/components/charts";
import { BookVisit } from "@/components/doctor/BookVisit";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState, LoadingState } from "@/components/ui/state";
import { Figure, Tile } from "@/components/ui/tile";
import { useAppointments, usePracticeRequests } from "@/hooks/usePractice";
import {
  byWhen,
  dayInSentence,
  describeDay,
  formatTime,
  MODE_LABELS,
  nextVisit,
  parseDate,
  STATUS_LABELS,
  TYPE_LABELS,
  upcoming,
  type Appointment,
  type AppointmentMode,
  type AppointmentStatus,
} from "@/lib/appointments";
import { addDays, todayIso, weekdayInitial } from "@/lib/lifestyleLog";
import { cn } from "@/lib/utils";
import { setAppointmentStatus } from "@/services/appointmentService";

const MODE_ICONS: Record<AppointmentMode, typeof Video> = {
  "video-call": Video,
  "in-person": MapPin,
  phone: Phone,
};

const toIso = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

function Visit({ visit, onStatus }: { visit: Appointment; onStatus: (status: AppointmentStatus) => void }) {
  const navigate = useNavigate();
  const ModeIcon = MODE_ICONS[visit.mode];
  const open = visit.status === "scheduled";

  return (
    <li className="grid grid-cols-[4.25rem_minmax(0,1fr)] gap-3 sm:grid-cols-[5.25rem_minmax(0,1fr)]">
      <p className="pt-4 text-right text-footnote font-bold tabular-nums">{formatTime(visit.time)}</p>
      <div
        className={cn(
          "flex items-start gap-3 rounded-2xl p-4",
          !open ? "bg-secondary" : visit.type === "emergency" ? "bg-wash-marigold" : "bg-wash-lilac",
        )}
      >
        <div className="min-w-0 flex-1">
          <p className={cn("text-title3", visit.status === "cancelled" && "line-through decoration-1")}>{visit.patientName}</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-footnote">
            <span>{TYPE_LABELS[visit.type]}</span>
            <span className="flex items-center gap-1.5">
              <ModeIcon aria-hidden className="h-4 w-4" /> {MODE_LABELS[visit.mode]}
            </span>
            <span>{visit.duration} min</span>
          </p>
          {visit.notes && <p className="mt-2 max-w-prose text-footnote">{visit.notes}</p>}
          {!open && <Badge className="mt-2.5 border-0 bg-card text-foreground">{STATUS_LABELS[visit.status]}</Badge>}
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="-mr-2 -mt-2 text-foreground" aria-label={`Actions for ${visit.patientName}`}>
              <MoreHorizontal className="!size-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuItem className="gap-2.5 py-2.5" onClick={() => navigate(`/doctor/patients?patient=${visit.patientId}`)}>
              <UserRound className="h-4 w-4" /> Open record
            </DropdownMenuItem>
            {open ? (
              <>
                <DropdownMenuItem className="gap-2.5 py-2.5" onClick={() => onStatus("completed")}>
                  <Check className="h-4 w-4" /> Mark as completed
                </DropdownMenuItem>
                <DropdownMenuItem className="gap-2.5 py-2.5" onClick={() => onStatus("no-show")}>
                  <UserX className="h-4 w-4" /> Did not attend
                </DropdownMenuItem>
                <DropdownMenuItem className="gap-2.5 py-2.5" onClick={() => onStatus("cancelled")}>
                  <X className="h-4 w-4" /> Cancel the visit
                </DropdownMenuItem>
              </>
            ) : (
              <DropdownMenuItem className="gap-2.5 py-2.5" onClick={() => onStatus("scheduled")}>
                <CalendarPlus className="h-4 w-4" /> Put it back on
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </li>
  );
}

const AppointmentScheduler = () => {
  const { doctorId, appointments, error, isFirstLoad, refresh } = useAppointments();
  const { patients } = usePracticeRequests();
  // "Book a visit" elsewhere links here with the patient in the URL, so the
  // form opens with them already chosen.
  const [params, setParams] = useSearchParams();
  const requestedPatient = params.get("patientId") ?? undefined;
  const [day, setDay] = useState(todayIso);
  const [booking, setBooking] = useState(() => !!requestedPatient || params.has("new"));
  const [bookingKey, setBookingKey] = useState(0);

  if (isFirstLoad) return <LoadingState label="Opening your calendar" />;

  const today = todayIso();
  const ahead = upcoming(appointments, today);
  const next = nextVisit(appointments);
  const onDay = appointments.filter((a) => a.date === day).sort(byWhen);
  const open = onDay.filter((a) => a.status === "scheduled");
  const daysWithVisits = [...new Set(appointments.filter((a) => a.status === "scheduled").map((a) => a.date))].map(parseDate);
  const comingDays = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  const perDay = comingDays.map((date) => ahead.filter((a) => a.date === date).length);
  const byMode = (mode: AppointmentMode) => ahead.filter((a) => a.mode === mode).length;

  const startBooking = () => {
    setBookingKey((key) => key + 1);
    setBooking(true);
  };
  const stopBooking = () => {
    setBooking(false);
    if (params.size > 0) setParams({}, { replace: true });
  };

  const changeStatus = async (visit: Appointment, status: AppointmentStatus) => {
    try {
      await setAppointmentStatus(visit.id, status);
      await refresh();
      toast.success(`${visit.patientName}: ${STATUS_LABELS[status].toLowerCase()}.`);
    } catch {
      toast.error("That didn't save. Check your connection and try again.");
    }
  };

  return (
    <div className="page">
      <PageHeader
        title="Appointments"
        oneAction
        description={
          next
            ? `Next is ${next.patientName}, ${dayInSentence(next.date)} at ${formatTime(next.time)}.`
            : "Nothing coming up. Book a visit and it appears on the patient's page too."
        }
        actions={
          <Button onClick={startBooking}>
            <CalendarPlus /> Book a visit
          </Button>
        }
      />

      {error && (
        <p role="alert" className="rounded-2xl bg-tile-marigold px-5 py-4 text-subhead font-semibold">
          Your calendar didn't load. Check your connection; it tries again every minute.
        </p>
      )}

      <div className="bento">
        <Tile className="col-span-full items-center md:col-span-6 xl:col-span-5 xl:row-span-2">
          <Calendar
            mode="single"
            selected={parseDate(day)}
            defaultMonth={parseDate(day)}
            onSelect={(date) => date && setDay(toIso(date))}
            weekStartsOn={1}
            modifiers={{ busy: daysWithVisits }}
            modifiersClassNames={{
              busy: "after:absolute after:bottom-1 after:left-1/2 after:h-1.5 after:w-1.5 after:-translate-x-1/2 after:rounded-full after:bg-marigold",
            }}
            className="w-full p-0"
            classNames={{
              months: "w-full",
              month: "w-full space-y-4",
              caption_label: "text-title3",
              head_row: "grid grid-cols-7",
              head_cell: "text-caption1 font-medium text-foreground-secondary",
              row: "mt-1 grid grid-cols-7",
              cell: "relative p-0.5 text-center",
              day: "relative mx-auto flex aspect-square w-full max-w-[3.25rem] items-center justify-center rounded-full text-subhead tabular-nums transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              day_selected: "bg-night font-bold text-night-foreground hover:bg-night",
              day_today: "font-bold text-primary aria-selected:text-night-foreground",
              day_outside: "text-foreground-tertiary",
            }}
          />
          <p className="flex items-center gap-2 self-start text-footnote text-foreground-secondary">
            <span aria-hidden className="h-2 w-2 rounded-full bg-marigold" /> Days with visits
          </p>
        </Tile>

        <Tile
          title={parseDate(day).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}
          note={open.length === 0 ? "No visits" : `${open.length} ${open.length === 1 ? "visit" : "visits"}`}
          aside={
            day !== today && (
              <Button size="sm" variant="secondary" onClick={() => setDay(today)}>
                Back to today
              </Button>
            )
          }
          className="col-span-full xl:col-span-7 xl:row-span-2"
        >
          {onDay.length === 0 ? (
            <EmptyState
              title={`Nothing booked ${dayInSentence(day)}`}
              description={ahead.length > 0 ? `Your next visit is ${dayInSentence(ahead[0].date)}.` : "The day is yours."}
              action={
                day >= today && (
                  <Button variant="outline" onClick={startBooking}>
                    Book this day
                  </Button>
                )
              }
            />
          ) : (
            <ol className="space-y-2">
              {onDay.map((visit) => (
                <Visit key={visit.id} visit={visit} onStatus={(status) => changeStatus(visit, status)} />
              ))}
            </ol>
          )}
        </Tile>

        <Tile tone="marigold" title="The next seven days" className="col-span-full md:col-span-3 xl:col-span-5">
          <ol className="mt-auto grid grid-cols-7 gap-1">
            {comingDays.map((date, i) => (
              <li key={date}>
                <button
                  type="button"
                  aria-pressed={date === day}
                  onClick={() => setDay(date)}
                  className={cn(
                    "press flex w-full flex-col items-center rounded-2xl py-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    date === day ? "bg-night text-night-foreground" : perDay[i] > 0 ? "bg-white/60 hover:bg-white/80" : "hover:bg-white/40",
                  )}
                >
                  <span className="text-caption1 opacity-75">{weekdayInitial(date)}</span>
                  <span className="mt-1 text-title3 tabular-nums">{parseDate(date).getDate()}</span>
                  <span className="mt-2 text-caption1 font-semibold tabular-nums">
                    {perDay[i] || <span aria-hidden>&nbsp;</span>}
                    <span className="sr-only">{perDay[i]} visits</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </Tile>
        <Tile title="Booked ahead" className="col-span-full md:col-span-3 xl:col-span-3">
          <Figure value={ahead.length} unit={ahead.length === 1 ? "visit" : "visits"} />
          <p className="text-subhead">{ahead.length ? `Last one ${dayInSentence(ahead[ahead.length - 1].date)}` : "Nothing yet"}</p>
        </Tile>
        <Tile title="How you'll meet" className="col-span-full md:col-span-3 xl:col-span-4">
          <Columns
            items={[
              { label: "Video", value: byMode("video-call") },
              { label: "In person", value: byMode("in-person") },
              { label: "Phone", value: byMode("phone") },
            ]}
          />
        </Tile>
      </div>

      {doctorId && (
        <BookVisit
          key={bookingKey}
          open={booking}
          onClose={stopBooking}
          onBooked={async (visit) => {
            stopBooking();
            setDay(visit.date);
            await refresh();
          }}
          doctorId={doctorId}
          patients={patients}
          appointments={appointments}
          initialPatientId={requestedPatient}
          initialDate={day < today ? today : day}
        />
      )}
      <span className="sr-only" aria-live="polite">
        {describeDay(day)}, {open.length} visits
      </span>
    </div>
  );
};

export default AppointmentScheduler;
