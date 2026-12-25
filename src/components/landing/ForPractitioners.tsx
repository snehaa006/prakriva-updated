// The practitioner's side, shown with a sample health check: choosing a
// condition changes the figure, exactly as on Patient analysis.

import { useState } from "react";
import { Link } from "react-router-dom";

import { RiskBars } from "@/components/doctor/analysis/RiskBars";
import { Button } from "@/components/ui/button";
import { ON_PHOTO } from "@/components/ui/page-header";
import { PageHero } from "@/components/ui/page-hero";

import { SAMPLE_CHECK } from "./landingContent";

export function ForPractitioners() {
  const [chosen, setChosen] = useState(SAMPLE_CHECK[0].condition as string);
  const condition = SAMPLE_CHECK.find((c) => c.condition === chosen) ?? SAMPLE_CHECK[0];
  return (
    <PageHero
      size="display"
      flip
      titleAs="h2"
      context="For practitioners"
      title="Everyone you look after, on one screen"
      photo="lavender"
      figure={{
        value: String(condition.score),
        share: condition.score / 100,
        label: `${condition.label}: ${condition.score} out of 100 in the sample check`,
        unit: (
          <>
            out of 100,
            <br />
            {condition.label.toLowerCase()}
          </>
        ),
      }}
      statement="A sample health check, as Patient analysis shows it. Choose a condition to read its score."
      breakdown={<RiskBars conditions={SAMPLE_CHECK} chosen={chosen} onChoose={setChosen} className="-mx-3 w-auto" />}
      window={{
        kicker: "Requests, visits, plans and checks",
        title: "Accept a patient and their whole record comes with them",
        body: "Their plan, daily logs and every health check in one place, and a plan builder to change what they eat.",
        actions: (
          <>
            <Button asChild className={ON_PHOTO.solid}>
              <Link to="/auth/doctor?mode=signup">Join as a practitioner</Link>
            </Button>
            <Button asChild variant="outline" className={ON_PHOTO.ghost}>
              <Link to="/auth/doctor">Sign in</Link>
            </Button>
          </>
        ),
      }}
    />
  );
}
