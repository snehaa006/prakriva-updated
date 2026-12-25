// What is in the app, as the app shows things: a bento of tiles, each colour
// meaning what it means inside (see "Color" in README.md).

import { useState } from "react";
import { Bell, CalendarHeart, Dumbbell, HeartPulse, MessageCircle, Refrigerator, Stethoscope, Tag, Users } from "@/components/ui/icons";

import { HeroFigure } from "@/components/ui/hero-figure";
import { KolamLine } from "@/components/ui/kolam-line";
import { Tile } from "@/components/ui/tile";
import { useInView } from "@/hooks/useInView";
import { LANGUAGES } from "@/i18n/translations";
import { cn } from "@/lib/utils";

import { ANAEMIA, FEATURES, SAMPLE_WEEK } from "./landingContent";

const GLASSES = 8;
/** In the order of `FEATURES`, in the colour each has in the app: meals rose, checks marigold, care leaf, the body lilac. */
const FEATURE_ICONS = [Refrigerator, HeartPulse, Dumbbell, CalendarHeart, Stethoscope, Users, Tag, Bell, MessageCircle];
const ICON_TONES = ["bg-tile-rose", "bg-tile-marigold", "bg-tile-leaf", "bg-tile-lilac", "bg-tile-leaf", "bg-tile-lilac", "bg-tile-rose", "bg-tile-marigold", "bg-tile-leaf"];

export function InsideApp() {
  const [water, setWater] = useState(3);
  // The week draws itself once it is on screen.
  const [week, seen] = useInView<HTMLOListElement>({ once: true, margin: "0px 0px -15% 0px" });
  return (
    <div className="bento">
      <Tile className="col-span-full sm:p-9 xl:col-span-8" title="Your week" note="A missed meal stays in its own day. The next one starts with fresh dots.">
        <ol ref={week} className="my-auto grid grid-cols-4 gap-x-3 gap-y-5 sm:grid-cols-7">
          {SAMPLE_WEEK.map(({ day, eaten }, i) => (
            <li key={day} className="min-w-0 text-center">
              <KolamLine radius={2} seed={i + 1} share={seen ? eaten / 5 : 0} className="w-full" />
              <span className="mt-2 block text-subhead font-semibold">{day}</span>
              <span className="block text-caption1 text-foreground-secondary">{eaten} of 5</span>
            </li>
          ))}
        </ol>
      </Tile>

      <Tile tone="rose" className="col-span-full justify-between sm:p-9 md:col-span-3 xl:col-span-4">
        <HeroFigure value={String(ANAEMIA.value)} share={ANAEMIA.value / 100} photo="garden" label={`${ANAEMIA.value} of every 100 women in India are anaemic`} className="h-28 self-start sm:h-32" />
        <div>
          <h3 className="text-title2">of every 100 women in India are anaemic</h3>
          <p className="mt-2 text-subhead">So iron is planned in, and a health check scores anaemia from your own readings.</p>
          <p className="mt-4 text-caption1">{ANAEMIA.source}</p>
        </div>
      </Tile>

      <div className="swipe col-span-full sm:contents">
      <Tile tone="lilac" className="col-span-full sm:p-9 md:col-span-3 xl:col-span-4">
        <h3 className="text-headline">Water</h3>
        <p aria-live="polite" className="text-title2">
          <span className="text-figure tabular-nums">{water}</span> of {GLASSES} glasses
        </p>
        <div className="mt-auto grid grid-cols-4 gap-2">
          {Array.from({ length: GLASSES }, (_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`${i + 1} ${i ? "glasses" : "glass"}`}
              aria-pressed={i < water}
              onClick={() => setWater(i + 1 === water ? i : i + 1)}
              className={cn(
                "press h-11 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                i < water ? "bg-night" : "bg-white/60 hover:bg-white/90",
              )}
            />
          ))}
        </div>
      </Tile>

      <Tile className="col-span-full sm:p-9 md:col-span-3 xl:col-span-4">
        <h3 className="text-headline">Food pairing</h3>
        <p className="flex flex-wrap items-center gap-2 text-title3">
          <span className="rounded-full bg-secondary px-4 py-2">Fish</span> with <span className="rounded-full bg-secondary px-4 py-2">Milk</span>
        </p>
        <p className="mt-auto text-title2">Better apart</p>
        <p className="-mt-2 text-subhead text-foreground-secondary">Fish is warming, milk is cooling. Have the milk at another meal.</p>
      </Tile>

      <Tile tone="leaf" className="col-span-full sm:p-9 md:col-span-3 xl:col-span-4">
        <h3 className="text-headline">Speaks your language</h3>
        <ul translate="no" className="notranslate mt-auto flex flex-wrap gap-x-5 gap-y-1 text-title2 2xl:text-title1">
          {LANGUAGES.filter((l) => l.group === "India").slice(0, 10).map((l) => (
            <li key={l.code} lang={l.code}>{l.label}</li>
          ))}
        </ul>
      </Tile>
      </div>

      <Tile className="col-span-full sm:p-9 lg:p-12">
        <dl className="grid grid-cols-3 gap-x-2 gap-y-7 sm:grid-cols-2 sm:gap-x-10 sm:gap-y-9 xl:grid-cols-3">
          {FEATURES.map((feature, i) => {
            const Icon = FEATURE_ICONS[i];
            return (
              <div key={feature.title} className="flex min-w-0 flex-col items-center gap-2.5 text-center sm:grid sm:grid-cols-[auto_minmax(0,1fr)] sm:grid-rows-[auto_1fr] sm:gap-x-5 sm:gap-y-0 sm:text-left">
                <span aria-hidden className={cn("row-span-2 grid h-14 w-14 place-items-center rounded-full", ICON_TONES[i])}>
                  <Icon className="h-6 w-6" />
                </span>
                <dt className="text-footnote font-semibold sm:text-title2">{feature.title}</dt>
                {/* A phone shows the names alone, like a home screen. */}
                <dd className="mt-1 max-w-[42ch] text-body max-sm:sr-only text-foreground-secondary">{feature.text}</dd>
              </div>
            );
          })}
        </dl>
      </Tile>
    </div>
  );
}
