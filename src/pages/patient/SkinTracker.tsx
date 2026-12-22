// The skin half of "Cycle and skin". Acne is often the PCOS symptom people most
// want gone and it does respond to diet, so a dated series is worth keeping.
//
// Two readings stay apart on purpose: the person's own rating, which the
// suggestions use, and what the photo reader says, which is only ever shown
// beside it. `lib/acneGuidance.ts` explains why.

import { useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Trash2 } from "lucide-react";

import { FaceMap } from "@/components/patient/cycle/FaceMap";
import { SkinForm } from "@/components/patient/cycle/SkinForm";
import { Button } from "@/components/ui/button";
import { ON_PHOTO } from "@/components/ui/page-header";
import { HeroTrack, PageHero } from "@/components/ui/page-hero";
import { EmptyState, LoadingState } from "@/components/ui/state";
import { Tile } from "@/components/ui/tile";
import { useSkinTracker } from "@/hooks/useSkinTracker";
import {
  ACNE_REGIONS,
  ACNE_SEVERITIES,
  SEVERITY_SCORE,
  type AcneRecommendation,
  type AcneRegion,
  type AcneSeverity,
  type AcneTrend,
} from "@/lib/acneGuidance";
import { cn } from "@/lib/utils";

const prettyDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "long", timeZone: "UTC" });

const SHORT: Record<AcneSeverity, string> = { clear: "Clear", mild: "Mild", moderate: "Moderate", severe: "Severe" };

const TREND: Record<AcneTrend, string> = {
  improving: "It's getting better. Keep doing what you're doing.",
  worsening: "It's been a harder few weeks than the ones before.",
  steady: "About the same as the weeks before.",
  unknown: "A few more check-ins and we can tell you which way it's going.",
};

/** "chin, jawline and neck" */
const names = (regions: AcneRegion[]) =>
  regions
    .map((r) => (ACNE_REGIONS.find((a) => a.value === r)?.label ?? r).toLowerCase())
    .join(", ")
    .replace(/, ([^,]*)$/, " and $1");

/** Severity as four steps, always next to the word. */
const Steps = ({ severity }: { severity: AcneSeverity }) => (
  <span aria-hidden className="flex gap-1">
    {ACNE_SEVERITIES.slice(1).map((level) => (
      <span key={level} className={cn("h-2 w-5 rounded-full", SEVERITY_SCORE[level] <= SEVERITY_SCORE[severity] ? "bg-marigold" : "bg-secondary")} />
    ))}
  </span>
);

const Advice = ({ items }: { items: AcneRecommendation[] }) => (
  <ul className="space-y-5">
    {items.map((item) => (
      <li key={item.key}>
        <h3 className="text-subhead font-semibold">{item.title}</h3>
        <p className="mt-1 text-footnote">{item.detail}</p>
      </li>
    ))}
  </ul>
);

const SkinTracker = () => {
  const t = useSkinTracker();
  const [adding, setAdding] = useState(false);

  if (t.isLoading) return <LoadingState label="Getting your check-ins" />;

  const { analysis, guidance } = t;
  // The last few check-ins, oldest first, so the row reads left to right.
  const recent = [...t.entries].sort((a, b) => a.date.localeCompare(b.date)).slice(-4);

  return (
    <div className="space-y-stack">
      <PageHero
        context="Your skin"
        title={analysis.severity === null ? "Start with today" : analysis.severity === "clear" ? "Clear skin right now" : `${SHORT[analysis.severity]} right now`}
        titleAs="h2"
        photo="meadow"
        lead={{
          art: <FaceMap marked={analysis.persistentRegions} />,
          caption:
            analysis.persistentRegions.length > 0 ? (
              <>Mostly on the {names(analysis.persistentRegions)}</>
            ) : analysis.entryCount > 0 ? (
              "No one place stands out"
            ) : (
              "Nothing marked yet"
            ),
        }}
        statement={
          <>
            {analysis.severity === null ? "Your first check-in is what every later one gets compared with." : TREND[analysis.trend]}
            {analysis.isHormonalPattern && " Breakouts along the jaw, chin and neck point to hormones, which food can help with."}
          </>
        }
        breakdown={
          recent.length > 0 && (
            <ol className="grid grid-cols-2 gap-x-5 gap-y-4 sm:grid-cols-[repeat(var(--n),minmax(0,1fr))] sm:gap-x-6" style={{ "--n": recent.length } as React.CSSProperties}>
              {recent.map((entry) => (
                <li key={entry.id} className="min-w-0">
                  <HeroTrack share={SEVERITY_SCORE[entry.severity] / 3} tone="marigold" />
                  <p className="mt-2.5 truncate text-caption1 text-foreground-secondary">{prettyDate(entry.date)}</p>
                  <p className="truncate text-subhead font-semibold">{SHORT[entry.severity]}</p>
                </li>
              ))}
            </ol>
          )
        }
        window={{
          kicker: analysis.latest ? `Last check-in, ${prettyDate(analysis.latest.date)}` : "Check in",
          title: analysis.entryCount > 0 ? "How does it look today?" : "Take a minute to check in",
          body: "A photo is optional. What you mark is what we compare.",
          actions: (
            <Button className={ON_PHOTO.solid} disabled={t.unavailable !== null} onClick={() => setAdding(true)}>
              <Plus /> New check-in
            </Button>
          ),
        }}
      />

      {t.unavailable && <p className="rounded-3xl bg-tile-marigold px-card py-4 text-footnote">{t.unavailable}</p>}

      <div className="bento">
        {guidance.seeADoctor && (
          <Tile tone="night" title="Worth seeing a doctor" className="col-span-full md:flex-row md:items-center md:justify-between">
            <p className="max-w-prose text-footnote text-night-muted md:-order-none">
              This is more than food and a routine can fix alone, and scarring is easier to prevent than to treat. Keep the food changes going too.
            </p>
            <Button asChild className="w-fit shrink-0">
              <Link to="/patient/consult-doctor">Find a doctor</Link>
            </Button>
          </Tile>
        )}

        <Tile title="Your check-ins" note={t.entries.length > 0 ? "Newest first" : undefined} className="col-span-full">
          {t.entries.length === 0 ? (
            <EmptyState title="Nothing logged yet" description="A photo in the same light every couple of weeks shows more than you'd notice in the mirror." />
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {[...t.entries].reverse().map((entry) => (
                <li key={entry.id} className="flex min-w-0 gap-4 rounded-2xl bg-muted p-3">
                  {t.photoUrls[entry.id] ? (
                    <img src={t.photoUrls[entry.id]} alt={`Skin on ${prettyDate(entry.date)}`} loading="lazy" className="h-28 w-24 shrink-0 rounded-xl object-cover" />
                  ) : (
                    <span className="flex h-28 w-24 shrink-0 items-center justify-center rounded-xl bg-card">
                      <FaceMap marked={entry.regions} className="w-16 text-foreground-secondary" />
                    </span>
                  )}
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-1">
                      <p className="pt-1 text-subhead font-semibold">{prettyDate(entry.date)}</p>
                      <Button size="icon" variant="ghost" className="-mr-1 -mt-1" aria-label={`Remove the check-in from ${prettyDate(entry.date)}`} onClick={() => t.remove(entry)}>
                        <Trash2 />
                      </Button>
                    </div>
                    <p className="flex items-center gap-2 text-footnote">
                      <Steps severity={entry.severity} /> {SHORT[entry.severity]}
                    </p>
                    <p className="mt-1.5 text-caption1 text-foreground-secondary">
                      {[
                        entry.regions.length > 0 ? `On the ${names(entry.regions)}.` : "",
                        entry.notes,
                        entry.aiSeverity && entry.aiSeverity !== entry.severity ? `From the photo we'd say ${entry.aiSeverity}.` : "",
                        entry.aiObservations ?? "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Tile>

        <Tile tone="rose" title="On your plate" note="Your diet plan picks these up too" className="col-span-full xl:col-span-6">
          <Advice items={guidance.nutrition} />
        </Tile>
        <Tile tone="leaf" title="In your routine" note="General advice. A dermatologist comes first." className="col-span-full xl:col-span-6">
          <Advice items={guidance.skincare} />
        </Tile>
      </div>

      {adding && <SkinForm readsPhotos={t.canReadPhotos} onSave={t.save} onClose={() => setAdding(false)} />}
    </div>
  );
};

export default SkinTracker;
