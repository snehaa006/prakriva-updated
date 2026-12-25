// A completed screening run, shared by the patient's own results and the
// doctor's Patient analysis.

import * as React from "react";
import { ChevronDown } from "@/components/ui/icons";

import { HeroTrack, PageHero } from "@/components/ui/page-hero";
import { Tile } from "@/components/ui/tile";
import { RISK_STYLES } from "@/lib/riskLevels";
import { cn } from "@/lib/utils";
import type { RiskLevel, ScreeningResult } from "@/types/diseaseDetection";

type Audience = "patient" | "clinician";
type Condition = ScreeningResult["conditions"][number];

const HEADLINE: Record<Audience, Record<RiskLevel, string>> = {
  patient: {
    low: "Looking steady",
    moderate: "Worth a chat with your doctor",
    high: "Call your doctor soon",
  },
  clinician: {
    low: "Nothing over the threshold",
    moderate: "Follow-up testing advised",
    high: "Needs prompt attention",
  },
};

const GUIDANCE: Record<Audience, Record<RiskLevel, string>> = {
  patient: {
    low: "Nothing here needs urgent attention. Keep up your routine antenatal visits.",
    moderate: "Please share this with your doctor at your next appointment.",
    high: "Please don't wait for your next scheduled visit.",
  },
  clinician: {
    low: "No condition crossed the moderate threshold on the entered data.",
    moderate: "At least one condition warrants follow-up testing.",
    high: "At least one condition needs prompt clinical attention.",
  },
};

/** What to do about it, on the photo. */
const NEXT: Record<Audience, Record<RiskLevel, string>> = {
  patient: {
    low: "Check again in a month",
    moderate: "Show this to your doctor",
    high: "Call your doctor today",
  },
  clinician: {
    low: "Rescreen at the next visit",
    moderate: "Order follow-up tests",
    high: "Act on this today",
  },
};

/** So the most urgent finding always sorts first, ties keeping their order. */
const RISK_ORDER: Record<RiskLevel, number> = { high: 0, moderate: 1, low: 2 };

/** The level is always written out too, so colour is never the only cue. */
const TONE: Record<Exclude<RiskLevel, "low">, string> = {
  moderate: "bg-wash-marigold [--track:hsl(var(--card)/.8)] [--fill:hsl(var(--mark-marigold))]",
  high: "bg-red-700 text-white [--track:rgb(255_255_255/.25)] [--fill:#fff]",
};

const Points = ({ title, items }: { title: string; items: string[] }) => (
  <div>
    <h4 className="text-footnote font-bold">{title}</h4>
    <ul className="mt-1.5 space-y-1.5 text-footnote">
      {items.map((item) => (
        <li key={item} className="flex gap-2.5">
          <span aria-hidden className="mt-[0.45em] h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-60" />
          {item}
        </li>
      ))}
    </ul>
  </div>
);

const Meter = ({ score, className }: { score: number; className?: string }) => (
  <div
    role="img"
    aria-label={`Risk score ${Math.round(score)} out of 100`}
    className={cn("h-2.5 overflow-hidden rounded-full bg-[var(--track)]", className)}
  >
    <span className="block h-full rounded-full bg-[var(--fill)]" style={{ width: `${Math.max(3, score)}%` }} />
  </div>
);

const Details = ({ condition, audience }: { condition: Condition; audience: Audience }) => (
  <>
    {typeof condition.details?.thyroid_type === "string" && (
      <p className="mb-4 text-footnote">Pattern: {condition.details.thyroid_type}</p>
    )}
    <div className="grid gap-5 md:grid-cols-2">
      <Points
        title={audience === "patient" ? "Why" : "Contributing factors"}
        items={condition.reasons.length > 0 ? condition.reasons : ["Nothing in the answers points to this."]}
      />
      {condition.recommendations.length > 0 && (
        <Points title={audience === "patient" ? "What helps" : "Next steps"} items={condition.recommendations} />
      )}
    </div>
    {audience === "clinician" && <p className="mt-4 text-caption1 opacity-75">Detector: {condition.detector}</p>}
  </>
);

/** A condition that needs a look, with everything about it in the open. */
const AttentionTile = ({ condition, audience, className }: { condition: Condition; audience: Audience; className?: string }) => (
  <article className={cn("flex min-w-0 flex-col gap-5 rounded-3xl p-card", TONE[condition.risk_level as "high"], className)}>
    <header className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h3 className="text-title2">{condition.label}</h3>
        <p className="text-footnote">{RISK_STYLES[condition.risk_level].label}</p>
      </div>
      <p className="shrink-0 text-display-sm tabular-nums leading-none">
        {Math.round(condition.score)}
        <span className="text-title3">%</span>
      </p>
    </header>
    <Meter score={condition.score} />
    <div>
      <Details condition={condition} audience={audience} />
    </div>
  </article>
);

/** A low-risk condition: one line, with the reasons a tap away. */
const SteadyRow = ({ condition, audience }: { condition: Condition; audience: Audience }) => (
  <li className="break-inside-avoid">
    <details className="group">
      <summary className="-mx-3 flex min-h-14 cursor-pointer list-none items-center gap-4 rounded-2xl px-3 py-2 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
        <h3 className="min-w-0 flex-1 text-subhead font-semibold">{condition.label}</h3>
        <Meter score={condition.score} className="hidden w-28 shrink-0 sm:block lg:w-40" />
        <span className="w-10 shrink-0 text-right text-subhead font-bold tabular-nums">{Math.round(condition.score)}%</span>
        <ChevronDown aria-hidden className="h-4 w-4 shrink-0 text-foreground-secondary transition-transform group-open:rotate-180" />
      </summary>
      <div className="pb-5 pt-2">
        <Details condition={condition} audience={audience} />
      </div>
    </details>
  </li>
);

export const ScreeningResultsView = ({
  result,
  audience = "clinician",
  actions,
}: {
  result: ScreeningResult;
  audience?: Audience;
  /** Buttons on the photo, coloured with `ON_PHOTO`. */
  actions?: React.ReactNode;
}) => {
  const overall = result.overall_risk_level;
  const attention = result.conditions
    .filter((c) => c.risk_level !== "low")
    .sort((a, b) => RISK_ORDER[a.risk_level] - RISK_ORDER[b.risk_level] || b.score - a.score);
  const steady = result.conditions.filter((c) => c.risk_level === "low").sort((a, b) => b.score - a.score);
  const byScore = [...result.conditions].sort((a, b) => b.score - a.score);
  const top = byScore[0];
  // One thing to look at sits next to the list; more get a row of their own.
  const beside = attention.length === 1 && steady.length > 2;
  const when = new Date(result.generated_at).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="space-y-stack">
      <PageHero
        context={`Checked ${when}`}
        title={HEADLINE[audience][overall]}
        titleAs="h2"
        photo="garden"
        figure={
          top && {
            value: String(Math.round(top.score)),
            share: top.score / 100,
            label: `Highest risk score ${Math.round(top.score)} out of 100, for ${top.label}`,
            unit: (
              <>
                out of 100,
                <br />
                {top.label.toLowerCase()}
              </>
            ),
          }
        }
        statement={GUIDANCE[audience][overall]}
        breakdown={
          <ul className="grid gap-3">
            {byScore.slice(0, 4).map((condition) => (
              <li key={condition.condition} className="grid grid-cols-[minmax(0,1fr)_2.5rem] items-center gap-x-4 gap-y-1.5 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)_2.5rem]">
                <span className="truncate text-subhead font-semibold">{condition.label}</span>
                <HeroTrack
                  share={condition.score / 100}
                  tone={condition.risk_level === "low" ? "night" : "marigold"}
                  className="col-span-2 row-start-2 sm:col-span-1 sm:row-start-auto"
                />
                <span className="text-right text-subhead tabular-nums text-foreground-secondary sm:col-start-3 sm:row-start-1">{Math.round(condition.score)}%</span>
              </li>
            ))}
          </ul>
        }
        window={{
          kicker: `${RISK_STYLES[overall].label} overall`,
          title: NEXT[audience][overall],
          body:
            attention.length > 0
              ? `Keep an eye on ${attention.map((c) => c.label.toLowerCase()).join(", ").replace(/, ([^,]*)$/, " and $1")}.`
              : "Every risk came out low.",
          actions,
        }}
      />
      <div className="bento">
        {attention.length > 0 && (
          <div className={cn("col-span-full grid gap-stack", beside ? "xl:col-span-6" : "xl:grid-cols-2")}>
            {attention.map((condition, i) => (
              <AttentionTile
                key={condition.condition}
                condition={condition}
                audience={audience}
                // An odd one out takes the whole row.
                className={!beside && i === attention.length - 1 && i % 2 === 0 ? "xl:col-span-2" : undefined}
              />
            ))}
          </div>
        )}
        {steady.length > 0 && (
          <Tile
            title="Low risk"
            note={audience === "patient" ? "Tap one for why, and what helps" : "Open one for factors and next steps"}
            className={cn("col-span-full [--fill:hsl(var(--mark-leaf))] [--track:hsl(var(--secondary))]", beside && "xl:col-span-6")}
          >
            <ul className={cn("-mb-2", !beside && "gap-x-14 xl:columns-2")}>
              {steady.map((condition) => (
                <SteadyRow key={condition.condition} condition={condition} audience={audience} />
              ))}
            </ul>
          </Tile>
        )}
      </div>
      <p className="px-1 text-caption1 text-foreground-secondary">{result.disclaimer}</p>
    </div>
  );
};
