// A completed screening run, shared by the patient's own results and the
// doctor's Patient analysis.

import * as React from "react";
import { ChevronDown } from "lucide-react";

import { PagePhoto } from "@/components/ui/page-header";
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

/** So the most urgent finding always sorts first, ties keeping their order. */
const RISK_ORDER: Record<RiskLevel, number> = { high: 0, moderate: 1, low: 2 };

/** The level is always written out too, so colour is never the only cue. */
const TONE: Record<Exclude<RiskLevel, "low">, string> = {
  moderate: "bg-tile-marigold [--track:rgb(255_255_255/.6)] [--fill:hsl(var(--night))]",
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
  /** Buttons on the summary, coloured with `ON_PHOTO`. */
  actions?: React.ReactNode;
}) => {
  const overall = result.overall_risk_level;
  const attention = result.conditions
    .filter((c) => c.risk_level !== "low")
    .sort((a, b) => RISK_ORDER[a.risk_level] - RISK_ORDER[b.risk_level] || b.score - a.score);
  const steady = result.conditions.filter((c) => c.risk_level === "low").sort((a, b) => b.score - a.score);
  // One thing to look at sits next to the list; more get a row of their own.
  const beside = attention.length === 1 && steady.length > 2;
  const when = new Date(result.generated_at).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="space-y-stack">
      <section className="relative isolate flex min-h-64 flex-col justify-between gap-8 overflow-hidden rounded-3xl bg-night p-5 text-white sm:p-7 lg:p-8">
        <PagePhoto photo="garden" />
        <p className="text-footnote text-white/90">
          {RISK_STYLES[overall].label} overall, checked {when}
        </p>
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="min-w-0">
            <h2 className="font-airy text-display-sm lg:text-display-md">{HEADLINE[audience][overall]}</h2>
            <p className="mt-2 max-w-prose text-subhead text-white/90">{GUIDANCE[audience][overall]}</p>
          </div>
          {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
        </div>
      </section>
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
