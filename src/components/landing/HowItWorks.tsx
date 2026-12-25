// How Prakriva works, as a small working copy of it. The four steps stay beside
// the page while their panels scroll past, and the line between them is drawn as
// far as the visitor has got. Answers carry through: the plan is rewritten, the
// day is ticked off, and a doctor changes dinner.

import { useEffect, useRef, useState } from "react";
import { Check } from "@/components/ui/icons";

import { Button } from "@/components/ui/button";
import { KolamLine } from "@/components/ui/kolam-line";
import { Tile } from "@/components/ui/tile";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/utils";

import { APPETITES, AVOIDS, DEMO_PLANS, MEAL_TIMES, STEPS, type AppetiteId, type AvoidId, type DemoStageId } from "./landingContent";

const DINNER = MEAL_TIMES.length - 1;
const DISCS = ["bg-white", "bg-tile-rose", "bg-tile-marigold", "bg-tile-leaf"];
const PANEL = "scroll-mt-28 justify-center gap-7 sm:p-9 lg:min-h-[min(36rem,68svh)] lg:gap-10 lg:p-12";

/** One strand of the plait round the step numbers. It changes side at each crossing; `side` picks which it starts on. */
const weave = (side: number) =>
  STEPS.reduce((d, _, i) => {
    const x = i % 2 ? -side : side;
    return `${d}C${0.22 * x} ${i - 0.28} ${0.4 * x} ${i - 0.24} ${0.4 * x} ${i}C${0.4 * x} ${i + 0.24} ${0.22 * x} ${i + 0.28} 0 ${i + 0.5}`;
  }, "M0 -0.5");

function Choices<T extends string>({ label, options, value, onChoose }: { label: string; options: readonly { id: T; label: string }[]; value: T; onChoose: (id: T) => void }) {
  return (
    <div role="group" aria-label={label}>
      <p aria-hidden className="text-title3 lg:text-title2">{label}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            aria-pressed={option.id === value}
            onClick={() => onChoose(option.id)}
            className={cn(
              "press min-h-12 rounded-full px-5 text-body lg:min-h-14 lg:px-7 lg:text-title3 font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              option.id === value ? "bg-night text-night-foreground" : "bg-secondary text-foreground-secondary hover:text-foreground",
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** The step's name inside its panel. Beside the panels, on wide screens, the list says it. */
const StepHead = ({ index }: { index: number }) => (
  <div className="flex items-start gap-4 lg:sr-only">
    <span aria-hidden className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-night text-headline text-night-foreground">{index + 1}</span>
    <div className="min-w-0">
      <h3 className="text-title2">{STEPS[index].title}</h3>
      <p className="mt-1 text-subhead text-foreground/80">{STEPS[index].text}</p>
    </div>
  </div>
);

export function HowItWorks({ heading }: { heading?: React.ReactNode }) {
  const still = useReducedMotion();
  const panels = useRef<HTMLOListElement>(null);
  const [step, setStep] = useState(0);
  const [reached, setReached] = useState(0);
  const [touched, setTouched] = useState(false);
  const [stageId, setStage] = useState<DemoStageId>("pregnancy");
  const [appetiteId, setAppetite] = useState<AppetiteId>("variable");
  const [avoid, setAvoid] = useState<AvoidId>("none");
  const [eaten, setEaten] = useState(1);
  const [visited, setVisited] = useState(false);

  // The step whose panel is crossing the middle of the screen.
  useEffect(() => {
    if (!panels.current || typeof IntersectionObserver === "undefined") return;
    const items = [...panels.current.children];
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting) {
            const i = items.indexOf(entry.target);
            setStep(i);
            setReached((was) => Math.max(was, i));
          }
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    items.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, []);

  // Arriving at the last two steps shows what each does, once, unless the visitor got there first.
  useEffect(() => {
    if (touched || still || reached < 2) return;
    const timers = reached === 2 ? [window.setTimeout(() => setEaten(2), 500), window.setTimeout(() => setEaten(3), 1200)] : [window.setTimeout(() => setVisited(true), 1100)];
    return () => timers.forEach(window.clearTimeout);
  }, [reached, touched, still]);

  const by = <A extends unknown[]>(act: (...args: A) => void) => (...args: A) => {
    if (reached >= 2) setTouched(true);
    act(...args);
  };

  const plan = DEMO_PLANS.find((p) => p.id === stageId)!;
  const appetite = APPETITES.find((a) => a.id === appetiteId)!;
  const avoided = AVOIDS.find((a) => a.id === avoid)!;
  const planned = plan.meals.map((meal) => {
    const swap = avoid === "none" ? undefined : meal.without?.[avoid];
    return { name: swap ?? meal.name, note: swap && avoided.note, tone: "bg-tile-marigold" };
  });
  const meals = planned.map((meal, i) => (visited && i === DINNER ? { name: plan.doctor.dinner, note: "Changed by your doctor", tone: "bg-tile-leaf" } : meal));

  return (
    <div className="grid gap-9 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
      <div className="lg:sticky lg:top-28 lg:self-start">
        {heading}
        <ol className="relative mt-10 hidden lg:block">
          <svg aria-hidden viewBox={`-0.5 -0.5 1 ${STEPS.length}`} className="absolute left-0 top-0 h-full overflow-visible" fill="none" strokeWidth={0.05} strokeLinecap="round">
            {[1, -1].map((side) => (
              <g key={side}>
                <path d={weave(side)} className="stroke-foreground/10" />
                <path d={weave(side)} pathLength={STEPS.length} strokeDasharray={STEPS.length} strokeDashoffset={STEPS.length - step - 1} className="stroke-primary transition-[stroke-dashoffset] duration-1000 ease-in-out" />
              </g>
            ))}
          </svg>
          {STEPS.map(({ title, text }, i) => (
            <li key={title} className="h-[clamp(5.5rem,13.5svh,8rem)]">
              <a
                href={`#step-${i + 1}`}
                aria-current={i === step ? "step" : undefined}
                className="group flex h-full items-center gap-4 rounded-3xl xl:gap-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="grid aspect-square h-full shrink-0 place-items-center">
                  <span className={cn("grid aspect-square h-[52%] place-items-center rounded-full text-title2 transition-colors duration-500", i <= step ? DISCS[i] : "bg-foreground/5 text-foreground-secondary")}>{i + 1}</span>
                </span>
                <span className="min-w-0">
                  <span className={cn("block text-title2 transition-colors duration-500 2xl:text-title1", i === step ? "text-foreground" : "text-foreground-secondary group-hover:text-foreground")}>{title}</span>
                  <span className="mt-1 hidden max-w-[48ch] xl:block text-subhead text-foreground-secondary">{text}</span>
                </span>
              </a>
            </li>
          ))}
        </ol>
      </div>

      <div>
        <ol ref={panels} className="space-y-[var(--stack)]">
          <Tile as="li" id="step-1" className={PANEL}>
            <StepHead index={0} />
            <Choices label="Where are you in life?" options={DEMO_PLANS} value={stageId} onChoose={by((id: DemoStageId) => setStage(id))} />
            <Choices label="How is your appetite?" options={APPETITES} value={appetiteId} onChoose={by((id: AppetiteId) => setAppetite(id))} />
            <Choices label="Anything you can't eat?" options={AVOIDS} value={avoid} onChoose={by((id: AvoidId) => setAvoid(id))} />
          </Tile>

          <Tile as="li" id="step-2" tone="rose" className={PANEL}>
            <StepHead index={1} />
            <ul className="divide-y divide-foreground/10 border-y border-foreground/10">
              {meals.map((meal, i) => (
                <li key={MEAL_TIMES[i]} className="grid grid-cols-[4.75rem_minmax(0,1fr)] items-baseline gap-x-3 py-3.5 sm:grid-cols-[7rem_minmax(0,1fr)] lg:py-4 2xl:grid-cols-[9rem_minmax(0,1fr)] 2xl:py-5">
                  <span className="text-subhead tabular-nums">{MEAL_TIMES[i]}</span>
                  <span key={meal.name} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-title3 motion-safe:animate-write-in sm:text-title2 2xl:text-title1">
                    {meal.name}
                    {meal.note && <span className={cn("rounded-full px-3 py-0.5 text-footnote tracking-normal", meal.tone)}>{meal.note}</span>}
                  </span>
                </li>
              ))}
            </ul>
            <dl className="grid gap-x-8 gap-y-3 text-subhead sm:grid-cols-2">
              <div>
                <dt className="font-semibold">For your stage</dt>
                <dd>{plan.why}</dd>
              </div>
              <div>
                <dt className="font-semibold">For your constitution</dt>
                <dd>{appetite.why}</dd>
              </div>
            </dl>
          </Tile>

          <Tile as="li" id="step-3" tone="marigold" className={PANEL}>
            <StepHead index={2} />
            <div className="flex flex-col items-center gap-6 sm:flex-row sm:gap-12">
              <KolamLine radius={2} seed={3} weight={0.08} share={eaten / MEAL_TIMES.length} className="w-52 shrink-0 sm:w-64 2xl:w-80" />
              <p aria-live="polite" className="text-title1 max-sm:text-center">
                <span className="block text-[clamp(4rem,7vw,8rem)] font-bold leading-[0.9] tracking-[-0.05em] tabular-nums">{eaten}</span> of {MEAL_TIMES.length} meals eaten
              </p>
            </div>
            <div role="group" aria-label="Mark sample meals as eaten" className="grid grid-cols-5 gap-2">
              {MEAL_TIMES.map((time, i) => (
                <button
                  key={time}
                  type="button"
                  aria-label={`${time} meal`}
                  aria-pressed={i < eaten}
                  onClick={by(() => setEaten(i + 1 === eaten ? i : i + 1))}
                  className={cn(
                    "press flex h-14 items-center justify-center rounded-full text-subhead font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    i < eaten ? "bg-night text-night-foreground" : "bg-white/60 hover:bg-white/90",
                  )}
                >
                  {i < eaten ? <Check aria-hidden className="h-5 w-5" /> : time.replace(/ .*/, "")}
                </button>
              ))}
            </div>
          </Tile>

          <Tile as="li" id="step-4" tone="leaf" className={PANEL}>
            <StepHead index={3} />
            <div>
              <p className="text-subhead">A sample note from a doctor</p>
              <p key={String(visited)} aria-live="polite" className="mt-2 min-h-[5.2em] max-w-[24em] text-balance text-title2 motion-safe:animate-fade-in sm:text-title1 sm:min-h-[4em]">{visited ? plan.doctor.after : plan.doctor.before}</p>
            </div>
            <dl className="rounded-3xl bg-white/60 p-5 sm:p-7">
              <dt className="text-subhead">Tonight's dinner</dt>
              <dd className={cn("mt-1 text-title2", visited && "text-foreground/60 line-through")}>{planned[DINNER].name}</dd>
              <dd className="min-h-[1.4em] text-title2">{visited && <span className="block motion-safe:animate-write-in">{plan.doctor.dinner}</span>}</dd>
            </dl>
            <Button size="lg" variant="outline" className="self-start border-foreground/25 bg-transparent hover:bg-white/60" onClick={by(() => setVisited((v) => !v))}>
              {visited ? "Put dinner back" : "Let the doctor change dinner"}
            </Button>
          </Tile>
        </ol>
        <p className="mt-4 max-w-[90ch] text-footnote text-foreground-secondary">A sample to show the idea. The app asks more than this, and the plan is drafted from all of it. On your own, you can still make a day of meals yourself, with your allergies left out.</p>
      </div>
    </div>
  );
}
