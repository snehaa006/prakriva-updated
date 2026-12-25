// The health check, from reading to action. Choosing a risk shows what the
// check reads, the score and its reasons, what helps on the plate, how to move,
// and when to call a doctor. The numbers are samples; the normal ranges, risk
// bands and exercises are the app's own.

import { useState } from "react";
import { Phone } from "@/components/ui/icons";

import { HeroFigure } from "@/components/ui/hero-figure";
import { Tile } from "@/components/ui/tile";
import { useInView } from "@/hooks/useInView";
import { planExercises, planForCondition } from "@/lib/exerciseRecommendations";
import { RISK_STYLES } from "@/lib/riskLevels";
import { MEASURES } from "@/lib/screeningTrends";
import { cn } from "@/lib/utils";

import { CYCLE_SIGNS, RISKS, type SampleReading } from "./landingContent";

const measureFor = (key: SampleReading["key"]) => MEASURES.find((m) => m.key === key)!;

const BANDS = [
  { label: "Low", width: 30 },
  { label: "Moderate", width: 30 },
  { label: "High", width: 40 },
];

/** One reading on its scale, with the healthy stretch marked. */
function Reading({ reading, shown }: { reading: SampleReading; shown: boolean }) {
  const measure = measureFor(reading.key);
  const [from, to] = reading.scale;
  const at = (v: number) => ((v - from) / (to - from)) * 100;
  const left = at(Math.max(from, measure.low ?? from));
  const right = at(Math.min(to, measure.high ?? to));
  return (
    <li>
      <p className="flex items-baseline justify-between gap-3">
        <span className="text-subhead">{measure.label}</span>
        <span className="text-title2 tabular-nums">
          {reading.value} <span className="text-footnote font-normal tracking-normal">{measure.unit}</span>
        </span>
      </p>
      <div aria-hidden className="relative mt-2 h-3 rounded-full bg-secondary">
        <span className="absolute inset-y-0 rounded-full bg-tile-leaf" style={{ left: `${left}%`, right: `${100 - right}%` }} />
        <span
          className="absolute top-1/2 h-6 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-night ring-2 ring-card transition-[left] duration-1000 ease-ios"
          style={{ left: `${shown ? at(reading.value) : (left + right) / 2}%` }}
        />
      </div>
      <p className="mt-1.5 text-footnote text-foreground-secondary">Healthy: {measure.normal}</p>
    </li>
  );
}

export function RiskCheck() {
  const [active, setActive] = useState(RISKS[0].id);
  const [board, seen] = useInView<HTMLDivElement>({ once: true, margin: "0px 0px -20% 0px" });
  const risk = RISKS.find((r) => r.id === active)!;
  const exercises = planExercises(planForCondition(risk.id)!, true).slice(0, 4);
  // What follows from the score arrives after it, in reading order.
  const arrive = (order: number) => ({
    className: seen ? "motion-safe:animate-write-in" : "motion-safe:opacity-0",
    style: { animationDelay: `${order * 220}ms` },
  });

  return (
    <div>
      <div ref={board} className="grid gap-[var(--stack)] md:grid-cols-2 lg:grid-cols-12">
        <Tile tone="marigold" className="gap-5 sm:p-9 md:col-span-2 lg:col-span-5 lg:p-12">
          <p className="text-subhead">Choose a risk to see what the check does with it</p>
          <div role="group" aria-label="Which risk" className="flex flex-1 flex-col justify-evenly">
            {RISKS.map(({ id, label, score }) => (
              <button
                key={id}
                type="button"
                aria-pressed={id === active}
                onClick={() => setActive(id)}
                className={cn(
                  "group flex w-full items-center gap-4 rounded-2xl py-2.5 text-left text-[clamp(1.5rem,2.3vw,2.75rem)] font-bold leading-[1.1] tracking-[-0.035em] transition-[padding,color] duration-300 ease-ios focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  id === active ? "text-foreground" : "text-foreground/60 hover:pl-2 hover:text-foreground",
                )}
              >
                {/* The hero's dot, with the line round it once it is chosen. */}
                <svg aria-hidden viewBox="-12 -12 24 24" className="h-8 w-8 shrink-0 2xl:h-10 2xl:w-10">
                  <circle r="3" className="fill-current" />
                  <circle r="9.5" fill="none" strokeWidth="2.6" pathLength={100} strokeDasharray="100 100" strokeDashoffset={id === active ? 0 : 101} transform="rotate(-90)" className={cn("stroke-primary transition-[stroke-dashoffset] duration-700 ease-ios", id !== active && "opacity-0")} />
                </svg>
                {label}
                <span aria-hidden className="ml-auto text-title3 tabular-nums">{score}</span>
              </button>
            ))}
          </div>
          <p className="text-subhead">Type your readings in, or photograph your lab report and confirm the values Prakriva finds.</p>
        </Tile>

        <Tile className="gap-8 sm:p-9 md:col-span-2 lg:col-span-7 lg:p-12">
          <h3 className="text-title2">It scores the risk and tells you why</h3>
          <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
            <HeroFigure value={String(risk.score)} share={seen ? risk.score / 100 : 0} photo="garden" label={`Sample ${risk.label.toLowerCase()} score, ${risk.score} out of 100`} className="h-36 sm:h-52 2xl:h-64" />
            <div className="min-w-[15rem] flex-1 pb-2">
              <p aria-live="polite" className="text-title1">
                out of 100
                <br />
                {RISK_STYLES.moderate.label}
              </p>
              {/* The app's bands: moderate from 30, high from 60. */}
              <div aria-hidden className="mt-5 flex gap-1 text-footnote">
                {BANDS.map(({ label, width }) => (
                  <span key={label} style={{ width: `${width}%` }}>
                    <span className={cn("mb-2 block h-3 rounded-full", label === "Moderate" ? "bg-marigold" : "bg-secondary")} />
                    <span className={label === "Moderate" ? "font-semibold" : "text-foreground-secondary"}>{label}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>
          <ul className={cn("grid gap-x-10 gap-y-6", risk.readings.length > 1 && "sm:grid-cols-2")}>
            {risk.readings.map((reading) => (
              <Reading key={reading.key} reading={reading} shown={seen} />
            ))}
          </ul>
          <ul key={risk.id} aria-label="Why" className="mt-auto flex flex-wrap gap-2">
            {risk.reasons.map((reason, i) => (
              <li key={reason} {...arrive(i)} className={cn("rounded-full bg-secondary px-4 py-2 text-subhead font-semibold", arrive(i).className)}>{reason}</li>
            ))}
          </ul>
        </Tile>

        {/* What to do about it: three cards to swipe on a phone. */}
        <div className="swipe sm:contents">
        <Tile tone="rose" className="gap-6 sm:p-9 lg:col-span-4">
          <h3 className="text-title2">What helps on your plate</h3>
          <ul key={risk.id} className="space-y-3">
            {risk.food.map((food, i) => (
              <li key={food} className="border-t border-foreground/15 pt-3 text-title3">
                <span {...arrive(i + 1)} className={cn("block", arrive(i + 1).className)}>{food}</span>
              </li>
            ))}
          </ul>
          <p className="mt-auto text-subhead">When your doctor makes your next plan, it's drafted around this check.</p>
        </Tile>

        <Tile tone="leaf" className="gap-6 sm:p-9 lg:col-span-4">
          <h3 className="text-title2">How to move, safely</h3>
          <ul key={risk.id} className="space-y-3">
            {exercises.map((exercise, i) => (
              <li key={exercise.id} className="border-t border-foreground/15 pt-3">
                <span {...arrive(i + 2)} className={cn("flex items-baseline justify-between gap-3", arrive(i + 2).className)}>
                  <span className="text-title3">{exercise.name}</span>
                  <span className="shrink-0 text-subhead tabular-nums">{exercise.minutes} min</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-auto text-subhead">Adjusted for pregnancy, with videos to look up. Check with your doctor before you start.</p>
        </Tile>

        <Tile tone="night" className="gap-6 sm:p-9 md:col-span-2 lg:col-span-4">
          <h3 className="flex items-center gap-3 text-title2">
            <Phone aria-hidden className="h-6 w-6 shrink-0 text-marigold" /> When to call
          </h3>
          <p key={risk.id} className="my-auto text-title2 text-balance motion-safe:animate-fade-in 2xl:text-title1">{risk.call}</p>
          <p className="text-subhead text-night-muted">Every check is kept, so you and your doctor can see which way things are going.</p>
        </Tile>
        </div>

        <Tile tone="lilac" className="gap-6 sm:p-9 md:col-span-2 lg:col-span-12 lg:grid lg:grid-cols-[minmax(0,4fr)_minmax(0,9fr)] lg:gap-12 lg:p-12">
          <div>
            <h3 className="text-title1">With PCOS, your logs do the watching</h3>
            <p className="mt-3 max-w-[44ch] text-subhead">Log your cycle, weight, skin and movement. Prakriva picks out the pattern, and your doctor's plan answers it.</p>
          </div>
          <dl className="grid content-center grid-cols-2 gap-x-6 gap-y-5 sm:gap-x-8 xl:grid-cols-4">
            {CYCLE_SIGNS.map(({ sign, answer }) => (
              <div key={sign} className="border-t border-foreground/20 pt-3">
                <dt className="text-subhead">{sign}</dt>
                <dd className="mt-1 text-title3">{answer}</dd>
              </div>
            ))}
          </dl>
        </Tile>
      </div>
      <p className="mt-4 max-w-[90ch] text-footnote text-foreground-secondary">
        Sample results. The health check is for pregnancy. It estimates risk so you can act early, and it can't diagnose a condition or promise to prevent one.
      </p>
    </div>
  );
}
