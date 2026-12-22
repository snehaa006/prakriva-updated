// "Pick where you are": the visitor chooses a life stage and reads the same
// guidance the app gives for it. The copy comes from src/lib/lifeStage.ts, so
// this section can't promise something the product doesn't say.

import { useState } from "react";

import { LIFE_STAGE_ART } from "@/components/illustrations/lifeStageArt";
import { LIFE_STAGES, type LifeStage } from "@/lib/lifeStage";
import { cn } from "@/lib/utils";

const STAGES: { id: LifeStage; line: string }[] = [
  { id: "pregnancy", line: "Targets follow your trimester, and a health check screens for the risks worth catching early." },
  { id: "postpartum", line: "The plan turns to recovery, iron and milk supply." },
  { id: "menopause", line: "Bones, sleep and blood pressure move to the front." },
  { id: "not_applicable", line: "A plan built on your constitution, with daily routines to match." },
];

export function StageExplorer() {
  const [active, setActive] = useState<LifeStage>("pregnancy");
  const stage = LIFE_STAGES[active];
  const Art = LIFE_STAGE_ART[stage.art];
  const line = STAGES.find(({ id }) => id === active)!.line;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
      <div role="tablist" aria-label="Life stage" className="scroll-row gap-2 lg:flex-col lg:items-stretch lg:gap-1">
        {STAGES.map(({ id }) => (
          <button
            key={id}
            role="tab"
            id={`stage-${id}`}
            aria-selected={id === active}
            aria-controls="stage-panel"
            onClick={() => setActive(id)}
            className={cn(
              "press shrink-0 rounded-full px-5 py-2.5 text-left text-subhead transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              "lg:rounded-xl lg:px-5 lg:py-4 lg:font-display lg:text-title1 lg:font-normal",
              id === active
                ? "bg-primary text-primary-foreground"
                : "bg-accent-soft text-foreground hover:bg-rose-100 lg:bg-transparent lg:text-foreground-secondary lg:hover:bg-accent-soft",
            )}
          >
            {LIFE_STAGES[id].label}
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        id="stage-panel"
        aria-labelledby={`stage-${active}`}
        key={active}
        className="grid animate-fade-in content-center gap-6 rounded-3xl bg-accent-soft p-6 sm:grid-cols-[8.5rem_1fr] sm:gap-9 sm:p-10"
      >
        <Art animate={false} className="h-28 w-28 text-primary sm:h-[8.5rem] sm:w-[8.5rem]" />
        <div>
          <p className="max-w-[40ch] text-title3 text-foreground">{line}</p>
          <ul className="mt-5 space-y-2.5 text-subhead text-foreground-secondary">
            {stage.tips.map((tip) => (
              <li key={tip} className="flex gap-3">
                <span aria-hidden className="mt-[0.6em] h-1.5 w-1.5 shrink-0 rounded-full bg-marigold" />
                {tip}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
