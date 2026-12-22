// Prakriva's small charts.
//
// Each shape belongs to one kind of reading, and is used for nothing else:
//
//   ArcGauge      how far along a target one number is
//   CapsuleChart  a value per day: sleep, water, minutes
//   WeekMeals     seven days of meals eaten out of meals planned
//   TrendLine     a measurement drifting over time: weight, cycle length
//   ShareBar      parts of a whole: macros, doshas, outcomes
//
// They paint in `currentColor`, so one drawing sits correctly on any tile. Set
// the ink with a text colour on the chart. Every one has a text equivalent.

import * as React from "react";

import { cn } from "@/lib/utils";

const clamp01 = (n: number) => Math.min(1, Math.max(0, Number.isFinite(n) ? n : 0));

const polar = (radius: number, degrees: number) => {
  const t = ((degrees - 90) * Math.PI) / 180;
  return `${(radius * Math.cos(t)).toFixed(2)} ${(radius * Math.sin(t)).toFixed(2)}`;
};

const arcPath = (from: number, to: number, radius = 84) =>
  `M${polar(radius, from)}A${radius} ${radius} 0 ${to - from > 180 ? 1 : 0} 1 ${polar(radius, to)}`;

export interface ArcGaugeProps {
  /** 0 to 1. Anything over 1 fills the arc. */
  value: number;
  /** Read out in place of the drawing. */
  label: string;
  /** Sits in the hollow of the arc. */
  children?: React.ReactNode;
  className?: string;
}

export function ArcGauge({ value, label, children, className }: ArcGaugeProps) {
  const share = clamp01(value);
  return (
    <div className={cn("relative mx-auto w-full max-w-[15rem]", className)} role="img" aria-label={label}>
      <svg viewBox="-96 -96 192 112" className="block w-full" aria-hidden>
        <path d={arcPath(-95, 95)} fill="none" stroke="var(--track, hsl(var(--secondary)))" strokeWidth={17} strokeLinecap="round" />
        {share > 0 && (
          <path
            d={arcPath(-95, 95)}
            pathLength={100}
            strokeDasharray={`${share * 100} 200`}
            fill="none"
            stroke="currentColor"
            strokeWidth={17}
            strokeLinecap="round"
            className="transition-[stroke-dasharray] duration-sweep ease-ios"
          />
        )}
      </svg>
      <div className="absolute inset-x-0 bottom-0 text-center">{children}</div>
    </div>
  );
}

export interface CapsuleDatum {
  label: string;
  value: number | null;
  /** Read out for this bar, e.g. "7.5 hours". */
  text?: string;
}

export interface CapsuleChartProps {
  data: CapsuleDatum[];
  /** The value that fills a capsule. Defaults to the largest one. */
  max?: number;
  /** Draws a line across at this value. */
  target?: number;
  /** Index to ink solid; the rest are tinted. Defaults to the last. */
  highlight?: number;
  /** Writes each value under its capsule. */
  showValues?: boolean;
  label: string;
  className?: string;
}

export function CapsuleChart({ data, max, target, highlight = data.length - 1, showValues, label, className }: CapsuleChartProps) {
  const top = Math.max(max ?? 0, ...data.map((d) => d.value ?? 0), target ?? 0) || 1;
  return (
    <figure className={cn("mt-auto flex flex-col", className)} aria-label={label}>
      <div className="relative flex flex-1 min-h-32 items-stretch gap-1.5 sm:gap-2">
        {target !== undefined && (
          <span
            aria-hidden
            className="absolute inset-x-0 z-10 border-t-2 border-dashed border-current opacity-30"
            style={{ bottom: `${clamp01(target / top) * 100}%` }}
          />
        )}
        {data.map((d, i) => (
          <div
            key={i}
            title={d.value === null ? `${d.label}: nothing logged` : `${d.label}: ${d.text ?? d.value}`}
            className="relative mx-auto max-w-16 flex-1 overflow-hidden rounded-full"
            style={{ backgroundColor: "var(--track, hsl(var(--secondary)))" }}
          >
            <span
              className={cn(
                "absolute inset-x-0 bottom-0 min-h-[0.4rem] rounded-full transition-[height] duration-sweep ease-ios",
                i === highlight ? "bg-current" : "bg-[var(--bar,hsl(var(--primary)))]",
              )}
              style={{ height: `${clamp01((d.value ?? 0) / top) * 100}%` }}
              hidden={d.value === null || d.value === 0}
            />
          </div>
        ))}
      </div>
      <figcaption className="mt-2 flex gap-1.5 text-center text-caption1 sm:gap-2">
        {data.map((d, i) => (
          <span key={i} className={cn("mx-auto min-w-0 max-w-16 flex-1 truncate", i === highlight ? "font-bold" : "opacity-75")}>
            {showValues && d.value !== null && (
              <span aria-hidden className="block text-footnote font-bold tabular-nums">
                {d.value}
              </span>
            )}
            {d.label}
            <span className="sr-only">: {d.value === null ? "nothing logged" : d.text ?? d.value}. </span>
          </span>
        ))}
      </figcaption>
    </figure>
  );
}

export interface WeekMealsProps {
  days: { label: string; done: number; planned: number }[];
  highlight?: number;
  /** Shorter bars, for a row in a list. */
  compact?: boolean;
  className?: string;
}

/** Seven days, a stacked bar each: one block per planned meal, filled when eaten. */
export function WeekMeals({ days, highlight = days.length - 1, compact = false, className }: WeekMealsProps) {
  return (
    <ol className={cn("mt-auto flex justify-between gap-1.5 sm:gap-2", className)}>
      {days.map((day, i) => (
        <li key={i} className="flex min-w-0 flex-1 flex-col items-center gap-1.5 text-caption1">
          <span
            aria-hidden
            className={cn("flex w-full max-w-[2.5rem] flex-col-reverse gap-[3px]", compact ? "h-8" : "h-20")}
          >
            {day.planned > 0 ? (
              Array.from({ length: day.planned }, (_, k) => (
                <span
                  key={k}
                  className={cn(
                    "min-h-0 flex-1 rounded-[4px] transition-colors duration-quick",
                    k < day.done ? "bg-[var(--bar,hsl(var(--primary)))]" : "bg-[hsl(var(--foreground)/0.1)]",
                  )}
                />
              ))
            ) : (
              <span className="mt-auto h-1 rounded-full bg-[hsl(var(--foreground)/0.12)]" />
            )}
          </span>
          <span className={cn(i === highlight ? "font-bold" : "opacity-75", compact && "sr-only sm:not-sr-only")}>
            {day.label}
            <span className="sr-only">
              : {day.planned > 0 ? `${day.done} of ${day.planned} meals` : "no plan"}
            </span>
          </span>
        </li>
      ))}
    </ol>
  );
}

export interface TrendLineProps {
  /** Oldest first. */
  values: number[];
  label: string;
  /** Shaded healthy range. */
  band?: [number, number];
  /** Keeps at least this much range, so a small change looks small. */
  minSpan?: number;
  className?: string;
}

export function TrendLine({ values, label, band, minSpan = 0, className }: TrendLineProps) {
  if (values.length === 0) return null;
  const W = 300;
  const H = 110;
  const all = band ? [...values, ...band] : values;
  const range = Math.max(...all) - Math.min(...all);
  const span = Math.max(range, minSpan) || 1;
  const low = Math.min(...all) - (span - range) / 2;
  const x = (i: number) => (values.length === 1 ? W / 2 : 8 + (i / (values.length - 1)) * (W - 16));
  const y = (v: number) => H - 12 - ((v - low) / span) * (H - 24);
  // Smooth through the points with horizontal tangents, so the line never
  // dips below a reading that was actually taken.
  const path = values
    .map((v, i) => {
      if (i === 0) return `M${x(0)} ${y(v)}`;
      const mid = (x(i - 1) + x(i)) / 2;
      return `C${mid} ${y(values[i - 1])} ${mid} ${y(v)} ${x(i)} ${y(v)}`;
    })
    .join("");
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      // Stretches to its box; strokes keep their weight and the dots stay round.
      preserveAspectRatio="none"
      role="img"
      aria-label={label}
      className={cn("mt-auto block h-32 w-full overflow-visible", className)}
    >
      {band && (
        <rect x={0} width={W} y={y(band[1])} height={Math.max(2, y(band[0]) - y(band[1]))} rx={8} fill="currentColor" opacity={0.1} />
      )}
      {values.length > 1 && (
        <path d={path} fill="none" stroke="currentColor" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      )}
      {values.map((v, i) => (
        <path
          key={i}
          d={`M${x(i)} ${y(v)}h0`}
          stroke="currentColor"
          strokeWidth={i === values.length - 1 ? 14 : 6}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  );
}

export interface ShareBarProps {
  parts: { label: string; value: number; className: string; text?: string }[];
  className?: string;
}

/** Parts of a whole. Each part is named under the bar, so colour never works alone. */
export function ShareBar({ parts, className }: ShareBarProps) {
  const total = parts.reduce((sum, part) => sum + Math.max(0, part.value), 0);
  return (
    <div className={cn("mt-auto", className)}>
      <div aria-hidden className="flex h-9 gap-1">
        {total > 0 ? (
          parts
            .filter((part) => part.value > 0)
            .map((part) => (
              <span
                key={part.label}
                className={cn("min-w-2.5 rounded-full transition-[flex-grow] duration-sweep ease-ios", part.className)}
                style={{ flex: `${part.value} 1 0%` }}
              />
            ))
        ) : (
          <span className="flex-1 rounded-full" style={{ backgroundColor: "var(--track, hsl(var(--secondary)))" }} />
        )}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-footnote">
        {parts.map((part) => (
          <li key={part.label} className="flex items-center gap-2">
            <span aria-hidden className={cn("h-2.5 w-2.5 rounded-full", part.className)} />
            {part.label}
            <span className="font-bold tabular-nums">
              {part.text ?? (total > 0 ? `${Math.round((part.value / total) * 100)}%` : "0%")}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

