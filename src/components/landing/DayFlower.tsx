// "Your day is a flower": the progress mark patients see on Today, with a
// sample day in it. Pressing a petal is exactly what a patient does, so a
// visitor has used Prakriva before they've signed up.

import { useState } from "react";
import { Check } from "lucide-react";

import { Bloom } from "@/components/illustrations/Bloom";
import { cn } from "@/lib/utils";

import { SAMPLE_DAY } from "./landingContent";

export function DayFlower() {
  const [eaten, setEaten] = useState<boolean[]>([true, true, false, false, false]);
  const toggle = (i: number) => setEaten((now) => now.map((on, j) => (j === i ? !on : on)));
  const done = eaten.filter(Boolean).length;

  return (
    <div className="grid items-center gap-10 md:grid-cols-2 md:gap-16">
      <div className="flex justify-center rounded-[2rem] bg-card px-6 py-10 sm:py-14">
        <Bloom
          role="group"
          aria-label="A sample day of meals"
          petals={eaten.map((on) => (on ? "done" : "open"))}
          onPetalClick={toggle}
          petalLabel={(i) => SAMPLE_DAY[i].name}
          className="h-60 w-60 sm:h-72 sm:w-72"
        />
      </div>
      <div>
        <h2 className="font-serif text-[clamp(2.2rem,1.6rem+2.4vw,3.4rem)] font-light leading-[1.05] text-foreground">Your day is a flower</h2>
        <p className="mt-5 max-w-[46ch] text-body text-foreground-secondary">
          Each petal is a meal. Fill one when you've eaten it, and by evening you can see how the day went at a glance.
          Your doctor sees the same flower. Try it: press a petal or a meal.
        </p>
        <ul className="mt-7 divide-y divide-border border-y border-border">
          {SAMPLE_DAY.map((meal, i) => (
            <li key={meal.name}>
              <button
                type="button"
                aria-pressed={eaten[i]}
                onClick={() => toggle(i)}
                className="flex min-h-14 w-full items-center gap-4 py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span
                  aria-hidden
                  className={cn(
                    "grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 transition-colors duration-quick",
                    eaten[i] ? "border-primary bg-primary text-primary-foreground" : "border-border-strong",
                  )}
                >
                  {eaten[i] && <Check className="h-4 w-4" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-subhead font-semibold text-foreground">{meal.name}</span>
                  <span className="block text-footnote text-foreground-secondary">{meal.when}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p aria-live="polite" className="mt-4 text-footnote text-foreground-secondary">
          {done === SAMPLE_DAY.length ? "That's a day in full bloom." : `${done} of ${SAMPLE_DAY.length} eaten`}
        </p>
      </div>
    </div>
  );
}
