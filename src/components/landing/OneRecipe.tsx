// One recipe, rewritten for whoever is eating. Shows what "made for your stage"
// means with a dish everyone knows. The copy is in `landingContent.ts`.

import { useState } from "react";

import { LIFE_STAGE_ART } from "@/components/illustrations/lifeStageArt";
import { cn } from "@/lib/utils";

import { RECIPE, RECIPE_STAGES, type RecipeSlot } from "./landingContent";

const MARK: Record<string, string> = {
  rose: "bg-tile-rose",
  marigold: "bg-tile-marigold",
  leaf: "bg-tile-leaf",
  lilac: "bg-tile-lilac",
};

export function OneRecipe({ heading }: { heading?: React.ReactNode }) {
  const [active, setActive] = useState(RECIPE_STAGES[0].id);
  const stage = RECIPE_STAGES.find((s) => s.id === active)!;
  const Art = LIFE_STAGE_ART[stage.art];
  const changed = (slot: RecipeSlot) => stage.changes[slot];

  return (
    <div className="relative isolate overflow-hidden rounded-[2rem] bg-night px-5 py-12 text-white sm:px-9 lg:rounded-[2.5rem] lg:p-16">
      <div aria-hidden className="absolute inset-0 -z-10 bg-[url('/photos/meadow.webp')] bg-cover bg-top" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-br from-night/60 via-night/40 to-night/20" />

      <div className="flex flex-col gap-8 2xl:flex-row 2xl:items-end 2xl:justify-between">
        {heading}
        <div role="group" aria-label="Who is eating" className="flex flex-wrap gap-1.5 self-start rounded-[1.75rem] bg-white/15 p-1.5 backdrop-blur-md 2xl:self-end">
          {RECIPE_STAGES.map(({ id, label, tone }) => (
            <button
              key={id}
              type="button"
              aria-pressed={id === active}
              onClick={() => setActive(id)}
              className={cn(
                "press min-h-12 rounded-full px-5 text-body font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white",
                id === active ? cn(MARK[tone], "text-night") : "hover:bg-white/15",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <h3 className="mt-12 text-title3 lg:mt-20">Moong dal khichdi</h3>
      {/* Tall enough for the longest version, so choosing a stage doesn't move the page. */}
      <p key={active} className="mt-3 text-[clamp(1.6rem,0.9rem+2.9vw,4.25rem)] font-bold leading-[1.32] tracking-[-0.035em] lg:min-h-[6.6em]">
        {RECIPE.map((part, i) => {
          if (typeof part === "string") return <span key={i}>{part}</span>;
          const next = changed(part.slot);
          if (!next) return <span key={i}>{part.text}</span>;
          return (
            <span key={i}>
              {part.text && <del className="animate-strike bg-[linear-gradient(currentColor,currentColor)] bg-[length:100%_3px] bg-[position:0_58%] bg-no-repeat text-white/75 no-underline">{part.text}</del>}
              {part.text && " "}
              <ins className={cn("animate-write-in inline-block rounded-[0.35em] px-[0.28em] leading-[1.18] text-night no-underline", MARK[stage.tone])} style={{ animationDelay: `${180 + i * 70}ms` }}>{next}</ins>
            </span>
          );
        })}
      </p>

      <div className="mt-10 grid items-center gap-x-10 gap-y-6 border-t border-white/25 pt-8 lg:mt-14 lg:grid-cols-[auto_minmax(0,1.2fr)_minmax(0,1fr)]">
        <span className={cn("grid h-28 w-28 place-items-center rounded-full text-night transition-colors duration-500", MARK[stage.tone])}>
          <Art key={active} className="h-20 w-20" />
        </span>
        <p aria-live="polite" className="max-w-[34ch] text-title2 2xl:text-title1">{stage.why}</p>
        <ul className="space-y-2 text-body">
          {stage.tips.map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
          <li className="text-footnote text-white/85">One dish, as an example. Your own plan is drafted from your answers, and your doctor finishes it.</li>
        </ul>
      </div>
    </div>
  );
}
