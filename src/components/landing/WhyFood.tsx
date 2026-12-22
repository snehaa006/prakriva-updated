// The one number from outside the app: how common anaemia is among women in
// India, cut from the garden photograph like every figure in the app.

import { HeroStats, PageHero } from "@/components/ui/page-hero";

import { ANAEMIA } from "./landingContent";

export function WhyFood() {
  return (
    <PageHero
      size="display"
      flip
      titleAs="h2"
      context="Why food comes first"
      title="More than half of women in India are anaemic"
      photo="garden"
      figure={{
        value: String(ANAEMIA.value),
        share: ANAEMIA.value / 100,
        label: `${ANAEMIA.value} of every 100 women in India are anaemic`,
        unit: (
          <>
            of every 100
            <br />
            women
          </>
        ),
      }}
      statement="Iron, protein and when you eat them matter most in the years Prakriva is built for: pregnancy, after birth, PCOS and menopause."
      breakdown={
        <>
          <HeroStats
            items={[
              { label: "Meals a day", value: "Five, planned" },
              { label: "Health check", value: "Anaemia scored" },
              { label: "Circle", value: "Iron and anaemia" },
            ]}
          />
          <p className="mt-6 text-caption1 text-foreground-secondary">Source: {ANAEMIA.source}</p>
        </>
      }
      window={{
        kicker: "What Prakriva does about it",
        title: "Plans built from the food you already cook",
        body: "Indian meals picked for your constitution and stage, and a health check that scores anaemia from your own readings.",
      }}
    />
  );
}
