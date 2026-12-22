import { LANGUAGES } from "@/i18n/translations";
import { cn } from "@/lib/utils";

import { CIRCLES, FEATURES, type Feature, type Tone } from "./landingContent";
import { TileShot } from "./Shots";

const TONE: Record<Tone, string> = {
  white: "bg-card",
  rose: "bg-tile-rose",
  lilac: "bg-tile-lilac",
  leaf: "bg-tile-leaf",
  marigold: "bg-tile-marigold",
};

const SPAN: Record<Feature["span"], string> = {
  4: "lg:col-span-4",
  5: "lg:col-span-5",
  6: "lg:col-span-6",
  7: "lg:col-span-7",
  8: "lg:col-span-8",
};

const Card = ({ tone, span, half, title, text, children, className }: Omit<Feature, "picture"> & { children?: React.ReactNode; className?: string }) => (
  <article className={cn("flex min-w-0 flex-col gap-6 overflow-hidden rounded-3xl p-6 sm:p-8 md:col-span-6", TONE[tone], SPAN[span], half && "md:col-span-3", className)}>
    <div>
      <h3 className="font-display text-title2 text-foreground">{title}</h3>
      <p className="mt-2 max-w-[46ch] text-subhead text-foreground-secondary">{text}</p>
    </div>
    {children}
  </article>
);

/** What's in the app, each tile showing the real thing. */
export function Inside() {
  return (
    <div className="grid gap-4 md:grid-cols-6 lg:grid-cols-12">
      {FEATURES.map(({ picture, ...feature }) => (
        <Card key={feature.title} {...feature}>
          {picture && <TileShot picture={picture} className="mt-auto" />}
        </Card>
      ))}

      <Card tone="white" span={4} title="Ask about your own plan" text="The assistant answers from your plan, your kitchen, your allergies and what you've logged.">
        <div className="mt-auto space-y-3 rounded-2xl bg-secondary p-4 text-subhead sm:p-5">
          <p className="ml-auto w-fit max-w-[85%] rounded-2xl bg-card px-4 py-2.5">Can I swap the dal tonight?</p>
          <p>Yes. Moong khichdi fits: about the same protein, and you already have rice and moong at home. Leave out the peanut tempering, because of your allergy.</p>
        </div>
      </Card>

      <Card tone="leaf" span={6} title="Circles" text="Talk to people at the same stage as you. They see the name you chose there and what you write, nothing else.">
        <ul className="mt-auto flex flex-wrap gap-2">
          {CIRCLES.map((circle) => (
            <li key={circle} className="rounded-full bg-card px-4 py-2 text-subhead font-semibold text-foreground">
              {circle}
            </li>
          ))}
        </ul>
      </Card>

      <Card tone="marigold" span={6} title={`Read it in ${LANGUAGES.length} languages`} text="Every screen and every plan, in the language you think in.">
        <p translate="no" className="mt-auto text-subhead leading-loose text-foreground">
          {LANGUAGES.map(({ code, label }) => (
            <span key={code} lang={code} className="mr-4 inline-block whitespace-nowrap">
              {label}
            </span>
          ))}
        </p>
      </Card>
    </div>
  );
}
