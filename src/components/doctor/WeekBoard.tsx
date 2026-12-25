import { Link } from "react-router-dom";

import { Tile } from "@/components/ui/tile";
import { formatTime, MODE_LABELS, parseDate, TYPE_LABELS, type Appointment } from "@/lib/appointments";
import { addDays } from "@/lib/lifestyleLog";
import { cn } from "@/lib/utils";

/** The next seven days side by side, each with its visits in order. Days stack on a phone. */
export function WeekBoard({ appointments, from, className }: { appointments: Appointment[]; from: string; className?: string }) {
  return (
    <Tile
      title="The next seven days"
      aside={
        <Link to="/doctor/appointments" className="inline-flex min-h-9 items-center rounded-full bg-secondary px-4 text-footnote font-semibold transition-colors hover:bg-tile-rose focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          Open the calendar
        </Link>
      }
      className={className}
    >
      <ol className="grid gap-x-2 gap-y-3 lg:grid-cols-7">
        {Array.from({ length: 7 }, (_, i) => {
          const date = addDays(from, i);
          const visits = appointments.filter((a) => a.date === date).sort((a, b) => a.time.localeCompare(b.time));
          return (
            <li key={date} className={cn("min-w-0 gap-4 border-foreground/10 max-lg:flex lg:min-h-56 lg:border-l-2 lg:pl-3.5 lg:first:border-l-0 lg:first:pl-0", visits.length === 0 && "max-lg:hidden")}>
              <p className={cn("flex items-baseline gap-2 max-lg:w-16 max-lg:shrink-0 max-lg:flex-col max-lg:gap-0", visits.length === 0 && "opacity-45")}>
                <span className="text-figure-sm tabular-nums">{parseDate(date).getDate()}</span>
                <span className="text-footnote">{i === 0 ? "Today" : parseDate(date).toLocaleDateString("en-GB", { weekday: "short" })}</span>
              </p>
              <ul className="flex-1 space-y-2 lg:mt-5">
                {visits.map((visit) => (
                  <li key={visit.id}>
                    <Link
                      to={`/doctor/patients?patient=${visit.patientId}`}
                      className={cn(
                        "press block rounded-2xl px-3.5 py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        i === 0 ? "bg-night text-night-foreground" : "bg-wash-lilac",
                      )}
                    >
                      <span className="block text-footnote tabular-nums opacity-80">{formatTime(visit.time)}</span>
                      <span className="mt-0.5 block text-headline">{visit.patientName}</span>
                      <span className="mt-2 block text-caption1 opacity-80">
                        {TYPE_LABELS[visit.type]}, {MODE_LABELS[visit.mode].toLowerCase()}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ol>
      {!appointments.some((a) => a.date <= addDays(from, 6)) && <p className="text-subhead text-foreground-secondary">Nothing booked this week.</p>}
    </Tile>
  );
}
