// How it works: the steps really are a sequence, so they are numbered, and
// each number is cut from one of the app's photographs.

import { HeroFigure } from "@/components/ui/hero-figure";
import type { PhotoName } from "@/components/ui/page-header";

import { STEPS } from "./landingContent";

const PHOTOS: PhotoName[] = ["meadow", "lavender", "garden", "meadow"];

export function Steps() {
  return (
    <ol className="grid gap-x-8 gap-y-12 sm:grid-cols-2 xl:grid-cols-4">
      {STEPS.map((step, i) => (
        <li key={step.title} className="min-w-0 border-t border-[hsl(var(--foreground)/0.12)] pt-6">
          <HeroFigure value={String(i + 1)} share={1} photo={PHOTOS[i]} label={`Step ${i + 1}`} className="h-20 sm:h-24" />
          <h3 className="mt-6 text-title3">{step.title}</h3>
          <p className="mt-2 max-w-[40ch] text-subhead text-foreground-secondary">{step.text}</p>
        </li>
      ))}
    </ol>
  );
}
