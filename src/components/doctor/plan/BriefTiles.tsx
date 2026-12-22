import { Link } from "react-router-dom";

import { ShareBar } from "@/components/charts";
import { Tile } from "@/components/ui/tile";
import type { PlanBrief } from "@/hooks/usePlanBrief";

const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const SPAN = "md:col-span-3 xl:col-span-4";

/** What to know about someone while planning: what to keep out, and why the targets are what they are. */
export function BriefTiles({ brief, patientId }: { brief: PlanBrief; patientId: string }) {
  const { dosha, doshaGuide, targets, avoid, atHome, flagged, pcos } = brief;
  const insight = pcos?.data?.insight;
  const delta = insight?.adjustment.calorieDelta ?? 0;
  return (
    <>
      <Tile tone="marigold" title="Keep out" note="Allergies and foods they avoid" className={SPAN}>
        {avoid.length > 0 ? (
          <ul className="flex flex-wrap gap-1.5">
            {avoid.map((item) => (
              <li key={item} className="rounded-full bg-card/70 px-3.5 py-1.5 text-subhead font-semibold">
                {sentence(item)}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-subhead">Nothing on record. Worth asking before you share a plan.</p>
        )}
      </Tile>

      {brief.knowsConstitution ? (
        <Tile title="Constitution" note={doshaGuide.description} className={SPAN}>
          <ShareBar
            parts={[
              { label: "Vata", value: dosha.scores.vata, className: "bg-vata" },
              { label: "Pitta", value: dosha.scores.pitta, className: "bg-pitta" },
              { label: "Kapha", value: dosha.scores.kapha, className: "bg-kapha" },
            ]}
          />
        </Tile>
      ) : (
        <Tile title="Waiting on their questionnaire" className={SPAN}>
          <p className="text-subhead">Body frame and skin type are missing, so a plan can't be drafted yet. You can still build one by hand.</p>
          <Link to={`/doctor/patients?patient=${patientId}`} className="mt-auto w-fit text-subhead font-bold underline underline-offset-4">
            Open their record
          </Link>
        </Tile>
      )}

      <Tile tone="leaf" title="Already at home" className={SPAN}>
        <p className="text-subhead">
          {atHome.length === 0
            ? "They haven't listed what's in their kitchen yet."
            : `${atHome.slice(0, 14).map((item) => item.foodName).join(", ")}${atHome.length > 14 ? `, and ${atHome.length - 14} more` : ""}.`}
        </p>
      </Tile>

      {flagged.length > 0 && (
        <Tile tone="lilac" title="Latest screening" to={`/doctor/patient-analysis?patientId=${patientId}`} className={SPAN}>
          <ul className="space-y-1.5 text-subhead">
            {flagged.map((condition) => (
              <li key={condition.label} className="flex justify-between gap-3">
                {condition.label}
                <span className="font-bold">{sentence(condition.risk_level)} risk</span>
              </li>
            ))}
          </ul>
        </Tile>
      )}

      {insight && (
        <Tile tone="lilac" title="From their cycle, weight and movement" className={SPAN}>
          <p className="text-subhead">{insight.summary}</p>
          {delta !== 0 && (
            <p className="text-subhead font-semibold">
              A draft will aim for {Math.abs(delta)} kcal {delta > 0 ? "more" : "less"} a day.
            </p>
          )}
          {insight.gaps.length > 0 && (
            <ul className="space-y-1 text-footnote">
              {insight.gaps.map((gap) => (
                <li key={gap}>{gap}</li>
              ))}
            </ul>
          )}
        </Tile>
      )}

      <Tile title="Aim for" note={targets.calories.label} className={SPAN}>
        <p className="text-subhead font-semibold tabular-nums">
          {targets.iron.min} mg iron, {targets.calcium.min} mg calcium and {targets.folate.min} mcg folate a day
        </p>
        <ul className="space-y-2 text-subhead">
          {targets.notes.slice(0, 4).map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </Tile>
    </>
  );
}
