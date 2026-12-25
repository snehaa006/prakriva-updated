// Exercise suggestions, rendered the same way everywhere they appear.
//
// Three surfaces show them and they must not drift apart: the Lifestyle
// Tracker (where minutes are logged against each exercise), the patient's own
// health-check results, and the doctor's Patient Analysis. The picks and the
// safety notes come from src/lib/exerciseRecommendations.ts; this file is only
// their presentation.

import React from "react";
import { cn } from "@/lib/utils";
import { Tile } from "@/components/ui/tile";
import {
  Activity,
  Ban,
  Bike,
  Check,
  ChevronDown,
  Dumbbell,
  Footprints,
  Heart,
  StretchHorizontal,
  Waves,
  Wind,
  Youtube,
} from "@/components/ui/icons";
import { RISK_STYLES } from "@/lib/riskLevels";
import {
  conditionsFromScreening,
  EXERCISE_DISCLAIMER,
  planExercises,
  planForCondition,
  recommendExercises,
  videoUrl,
  type ConditionInput,
  type Exercise,
  type ExerciseIcon,
  type ExercisePlan as ExercisePlanShape,
  type ExerciseRecommendation,
} from "@/lib/exerciseRecommendations";
import type { RiskLevel, ScreeningResult } from "@/types/diseaseDetection";

const EXERCISE_ICONS: Record<ExerciseIcon, typeof Activity> = {
  walk: Footprints,
  yoga: StretchHorizontal,
  breathing: Wind,
  strength: Dumbbell,
  swim: Waves,
  cycle: Bike,
  stretch: StretchHorizontal,
  heart: Heart,
};

interface ExerciseCardProps {
  exercise: Exercise;
  /** Marks the card as already done (the tracker's daily target being met). */
  isDone?: boolean;
  /** Optional control at the foot of the card, such as the minute logger. */
  action?: React.ReactNode;
}

/** One exercise: what it is, how to do it, and a video to watch first. */
export const ExerciseCard = ({ exercise, isDone = false, action }: ExerciseCardProps) => {
  const Icon = EXERCISE_ICONS[exercise.icon] ?? Activity;
  return (
    <li className="flex flex-col gap-3 rounded-2xl bg-secondary/60 p-4 text-foreground">
      <div className="flex items-start gap-3.5">
        <span
          className={cn(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-full",
            isDone ? "bg-primary text-primary-foreground" : "bg-tile-leaf",
          )}
        >
          {isDone ? <Check className="h-5 w-5" aria-label="Done for today" /> : <Icon aria-hidden className="h-5 w-5" />}
        </span>
        <div className="min-w-0">
          <h3 className="text-headline">{exercise.name}</h3>
          <p className="text-footnote text-foreground-secondary first-letter:uppercase">
            {exercise.intensity}, {exercise.minutes} min a day
          </p>
        </div>
      </div>
      <p className="text-footnote">{exercise.how}</p>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
        <a
          href={videoUrl(exercise)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Watch how to do it: ${exercise.name}`}
          className="inline-flex min-h-11 items-center gap-2 rounded-full text-footnote font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Youtube aria-hidden className="h-4 w-4" />
          Watch how
        </a>
        {action}
      </div>
    </li>
  );
};

/** What to leave alone for now. */
export const ExerciseAvoidList = ({
  items,
  heading = "Avoid for now",
  className,
}: {
  items: string[];
  heading?: string;
  className?: string;
}) =>
  items.length === 0 ? null : (
    <Tile title={heading} as="div" className={className}>
      <ul className="gap-x-8 md:columns-2">
        {items.map((item) => (
          <li key={item} className="flex break-inside-avoid gap-3 pb-2.5 text-subhead">
            <Ban aria-hidden className="mt-0.5 h-[1.1rem] w-[1.1rem] shrink-0" />
            {item}
          </li>
        ))}
      </ul>
    </Tile>
  );

const CARD_GRID = "swipe [--edge:var(--card-pad)] sm:grid sm:gap-2.5 sm:grid-cols-[repeat(auto-fit,minmax(15.5rem,1fr))]";

interface ExerciseSuggestionsProps {
  recommendation: ExerciseRecommendation;
  /** Per-card controls, e.g. the tracker's +/- minute buttons. */
  renderAction?: (exercise: Exercise) => React.ReactNode;
  /** Whether a card should read as completed. */
  isDone?: (exercise: Exercise) => boolean;
}

/**
 * Every recommended exercise merged into one list, with the reasoning per
 * condition folded underneath. The point here is what to do today, so an
 * exercise asked for by two conditions appears once.
 */
export const ExerciseSuggestions = ({ recommendation, renderAction, isDone }: ExerciseSuggestionsProps) => (
  <div className="space-y-2.5">
    <ul className={CARD_GRID}>
      {recommendation.exercises.map((exercise) => (
        <ExerciseCard
          key={exercise.id}
          exercise={exercise}
          isDone={isDone?.(exercise)}
          action={renderAction?.(exercise)}
        />
      ))}
    </ul>
    {recommendation.plans.map((plan) => (
      <details key={plan.key} className="group rounded-2xl bg-secondary/60 px-4">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 text-subhead font-semibold [&::-webkit-details-marker]:hidden">
          Why this for {plan.label}
          <ChevronDown aria-hidden className="h-5 w-5 shrink-0 transition-transform group-open:rotate-180" />
        </summary>
        <p className="max-w-prose pb-4 text-footnote">{plan.rationale}</p>
      </details>
    ))}
  </div>
);

/** One condition's own section: the risk, the reasoning, and its videos. */
const ConditionSection = ({
  label,
  riskLevel,
  plan,
  isPregnant,
}: {
  label: string;
  riskLevel?: RiskLevel;
  plan: ExercisePlanShape;
  isPregnant: boolean;
}) => (
  <div className="space-y-3">
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <h3 className="text-title3">{label}</h3>
      {riskLevel && <span className="rounded-full bg-secondary px-3 py-1 text-caption1 font-semibold">{RISK_STYLES[riskLevel].label}</span>}
    </div>
    <p className="max-w-prose text-footnote">{plan.rationale}</p>
    <ul className={CARD_GRID}>
      {planExercises(plan, isPregnant).map((exercise) => (
        <ExerciseCard key={exercise.id} exercise={exercise} />
      ))}
    </ul>
    {plan.avoid.length > 0 && (
      <p className="rounded-2xl bg-secondary/60 px-4 py-3 text-footnote">
        <strong>Avoid for now:</strong> {plan.avoid.join(". ")}
      </p>
    )}
  </div>
);

/**
 * Exercise videos for the conditions a screening actually flagged.
 *
 * Grouped by condition rather than merged: on a results page the question is
 * "my thyroid risk came back moderate — now what?", and an undifferentiated
 * list of ten exercises does not answer it. Low-risk findings are left out,
 * because a low score is reassurance rather than something to train around.
 */
export const ScreeningExercisePlan: React.FC<{
  result: ScreeningResult;
  isPregnant?: boolean;
  /** Patients are addressed directly; the clinician copy stays third-person. */
  audience?: "patient" | "clinician";
}> = ({ result, isPregnant = false, audience = "patient" }) => {
  const flagged = conditionsFromScreening(result.conditions);

  const sections = flagged
    .map((finding: ConditionInput) => {
      const plan = planForCondition(finding.condition);
      if (!plan) return null;
      const label =
        result.conditions.find((c) => c.condition === finding.condition)?.label ?? plan.label;
      return { plan, label, riskLevel: finding.riskLevel as RiskLevel | undefined };
    })
    .filter((section): section is NonNullable<typeof section> => section !== null);

  // Nothing crossed moderate (or nothing we have a plan for): fall back to the
  // balanced week rather than showing an empty card.
  const fallback = sections.length === 0 ? recommendExercises({ conditions: [], isPregnant }) : null;

  return (
    <Tile
      title={audience === "patient" ? "Movement for your results" : "Suggested exercise"}
      note={
        fallback
          ? audience === "patient"
            ? "Nothing in your results needs a special plan, so here is a balanced week."
            : "No condition crossed the moderate threshold, so this is the general plan."
          : `Chosen for ${sections.map((s) => s.label).join(", ")}. Each one links to a video.`
      }
    >
      {fallback ? (
        <ExerciseSuggestions recommendation={fallback} />
      ) : (
        <div className="space-y-8">
          {sections.map((section) => (
            <ConditionSection
              key={section.plan.key}
              label={section.label}
              riskLevel={section.riskLevel}
              plan={section.plan}
              isPregnant={isPregnant}
            />
          ))}
        </div>
      )}
      <p className="text-caption1">{EXERCISE_DISCLAIMER[audience]}</p>
    </Tile>
  );
};
