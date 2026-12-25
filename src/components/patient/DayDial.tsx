// The whole day on one round face: midnight at the foot, noon at the top. Each
// meal sits at its hour, a visit too, and a hand shows the time it is now.

import { useEffect, useState } from "react";

import { Check, Stethoscope } from "@/components/ui/icons";
import { slotFor, type TrackedMeal } from "@/lib/dietPlan";
import { minutesOf, untilText } from "@/lib/dayCopy";
import { cn } from "@/lib/utils";

const DAY = 24 * 60;
/** Percent of the box, for a time and a distance from the middle. */
const spot = (minutes: number, radius: number) => {
  const turn = (minutes / DAY) * 2 * Math.PI + Math.PI;
  return { left: `${50 + radius * Math.sin(turn)}%`, top: `${50 - radius * Math.cos(turn)}%` };
};

const useMinutesNow = () => {
  const read = () => new Date().getHours() * 60 + new Date().getMinutes();
  const [now, setNow] = useState(read);
  useEffect(() => {
    const id = window.setInterval(() => setNow(read()), 30_000);
    return () => window.clearInterval(id);
  }, []);
  return now;
};

export function DayDial({ meals, next, visit, className }: { meals: TrackedMeal[]; next?: TrackedMeal; visit?: string; className?: string }) {
  const now = useMinutesNow();
  const due = next ? minutesOf(next.time) : null;
  const visitAt = visit ? minutesOf(visit) : null;
  return (
    <div
      role="img"
      aria-label={`Your day. ${meals.map((m) => `${m.name} at ${m.time}, ${m.status === "pending" ? "still to come" : m.status}`).join(". ")}.${visit ? ` A visit at ${visit}.` : ""}`}
      className={cn("relative mx-auto aspect-square w-full max-w-[24rem]", className)}
    >
      <svg viewBox="0 0 100 100" aria-hidden className="absolute inset-0 h-full w-full -scale-x-100">
        {Array.from({ length: 96 }, (_, i) => {
          const minutes = i * 15;
          const turn = -(minutes / DAY) * 2 * Math.PI + Math.PI;
          const [s, c] = [Math.sin(turn), -Math.cos(turn)];
          const hour = i % 4 === 0;
          const inner = hour ? 38.6 : 39.8;
          return (
            <line
              key={i}
              x1={50 + inner * s}
              y1={50 + inner * c}
              x2={50 + 42 * s}
              y2={50 + 42 * c}
              strokeWidth={hour ? 0.62 : 0.42}
              strokeLinecap="round"
              className={minutes <= now ? "stroke-foreground" : "stroke-foreground/25"}
            />
          );
        })}
      </svg>
      {meals.map((meal) => {
        const at = minutesOf(meal.time);
        if (at === null) return null;
        const Icon = slotFor(meal.type).icon;
        return (
          <span
            key={meal.id}
            aria-hidden
            style={spot(at, 40.3)}
            className={cn(
              "absolute grid h-[14%] w-[14%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full ring-[5px] ring-card",
              meal.status === "eaten" ? "bg-night text-night-foreground" : meal.id === next?.id ? "bg-tile-marigold text-night" : "bg-secondary text-foreground-secondary",
              meal.status === "skipped" && "opacity-50",
            )}
          >
            {meal.status === "eaten" ? <Check className="h-[42%] w-[42%]" /> : <Icon className="h-[48%] w-[48%]" />}
          </span>
        );
      })}
      {visitAt !== null && (
        <span aria-hidden style={spot(visitAt, 27)} className="absolute grid h-[12%] w-[12%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-tile-leaf text-night">
          <Stethoscope className="h-[52%] w-[52%]" />
        </span>
      )}
      <span aria-hidden style={spot(now, 46.5)} className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary" />
      <div aria-hidden className="absolute inset-0 grid place-content-center text-center">
        <p className="text-figure-sm tabular-nums">{due === null ? "Done" : due <= now ? "Now" : untilText(due - now)}</p>
        <p className="mt-1.5 text-footnote text-foreground-secondary">{next ? (due !== null && due <= now ? `${next.type} is due` : `until ${next.type}`) : "for today"}</p>
      </div>
    </div>
  );
}
