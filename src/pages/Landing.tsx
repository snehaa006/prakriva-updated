import { useEffect } from "react";
import { Link } from "react-router-dom";
import { Gauge, HeartPulse, Plus, Salad, Sprout } from "@/components/ui/icons";

import { ForPractitioners } from "@/components/landing/ForPractitioners";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { InsideApp } from "@/components/landing/InsideApp";
import { HeroKolam } from "@/components/landing/HeroKolam";
import { DOCTOR, METHOD, PRIVACY_FACTS, QUESTIONS } from "@/components/landing/landingContent";
import { OneRecipe } from "@/components/landing/OneRecipe";
import { RiskCheck } from "@/components/landing/RiskCheck";
import { SiteNav } from "@/components/landing/SiteNav";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { LanguageSwitcher } from "@/components/LanguageSelect";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import { cn } from "@/lib/utils";

const WIDTH = "mx-auto w-full max-w-[120rem] px-page-x sm:px-8 lg:px-12";

const SECTIONS = [
  { id: "how", label: "How it works" },
  { id: "risks", label: "Health risks" },
  { id: "inside", label: "What it does" },
  { id: "practitioners", label: "Practitioners" },
  { id: "questions", label: "Questions" },
];

/** In page order, so the bar knows which one it is over. */
const SECTION_IDS = ["how", "risks", "stages", "inside", "practitioners", "sources", "privacy", "questions"];

const METHOD_ICONS = [Sprout, Gauge, Salad, HeartPulse];

const SECTION = "scroll-mt-16 pt-16 sm:pt-20 lg:pt-32";

const Heading = ({ title, text, className }: { title: string; text?: string; className?: string }) => (
  <div className={cn("max-w-[46rem] lg:shrink-0 2xl:max-w-[58rem]", className)}>
    <h2 className="text-balance text-[clamp(2.1rem,1.3rem+2.7vw,4.25rem)] font-bold leading-[1.02] tracking-[-0.038em]">{title}</h2>
    {text && <p className="mt-4 max-w-[54ch] text-body text-foreground-secondary lg:text-[1.1875rem] lg:leading-relaxed">{text}</p>}
  </div>
);

const Landing = () => {
  // Coming from another page to "/#questions", the section exists only once this has rendered.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView();
  }, []);

  return (
    <div className="min-h-screen overflow-x-clip bg-background pb-3 text-foreground sm:pb-5">
      <a href="#how" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-card focus:px-4 focus:py-2">
        Skip to how it works
      </a>

      <SiteNav sections={SECTIONS} ids={SECTION_IDS} />

      <main>
        {/* The hero holds still while the page slides up over it. The wrapper lets go of it once it is covered. */}
        <div>
          <div className="lg:sticky lg:top-0">
            <HeroKolam />
          </div>
          <section id="how" className={cn(SECTION, "relative bg-background lg:rounded-t-[3.5rem]")}>
            <div className={WIDTH}>
              <HowItWorks heading={<Heading title="How Prakriva works" text="Four steps, and you can try them here. Change an answer and watch the plan change with it." />} />
            </div>
          </section>
        </div>

          <section id="risks" className={SECTION}>
            <div className={WIDTH}>
              <Heading title="It spots health risks early, and helps you act on them" text="In pregnancy, a short check looks for five risks that are easier to handle when they're found early. Choose one and follow it from the reading to what you do next." />
              <div className="mt-9">
                <RiskCheck />
              </div>
            </div>
          </section>

          <section id="stages" className={SECTION}>
            <div className={WIDTH}>
              <OneRecipe heading={<Heading title="It cooks for the stage you're in" text="Pregnancy and menopause don't need the same plate. Here is one khichdi, rewritten for each stage." className="[&>p]:text-white/90" />} />
            </div>
          </section>

          <section id="inside" className={SECTION}>
            <div className={WIDTH}>
              <Heading title="Everything Prakriva does" text="Meals and health checks are the centre of it. The rest of the app looks after the day around them." />
              <div className="mt-9">
                <InsideApp />
              </div>
            </div>
          </section>

          <section id="practitioners" className={SECTION}>
            <div className={WIDTH}>
              <ForPractitioners />
              <dl className="mt-[var(--stack)] swipe gap-x-10 gap-y-8 rounded-[2rem] bg-card p-card max-sm:mx-0 max-sm:gap-6 sm:grid sm:grid-cols-2 sm:p-9 lg:rounded-[2.5rem] lg:p-12 xl:grid-cols-4">
                {DOCTOR.points.map((point) => (
                  <div key={point.title} className="min-w-0">
                    <dt className="text-title3">{point.title}</dt>
                    <dd className="mt-1.5 text-subhead text-foreground-secondary">{point.text}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>

          <section id="sources" className={SECTION}>
            <div className={WIDTH}>
              <Heading title="Where the advice comes from" />
              <ul className="swipe mt-8 sm:mt-12 sm:grid gap-x-10 gap-y-10 sm:grid-cols-2 xl:grid-cols-4">
                {METHOD.map((item, i) => {
                  const Icon = METHOD_ICONS[i];
                  return (
                    <li key={item.title} className="border-t-2 border-foreground pt-6">
                      <Icon aria-hidden className="h-8 w-8 text-primary" />
                      <h3 className="mt-5 text-title2">{item.title}</h3>
                      <p className="mt-2 max-w-[44ch] text-body text-foreground-secondary">{item.text}</p>
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>

          <section id="privacy" className={SECTION}>
            <div className={WIDTH}>
              <div className="grid gap-10 rounded-[2rem] bg-tile-leaf px-5 py-10 sm:px-7 lg:grid-cols-2 lg:rounded-[2.5rem] lg:p-12">
                <Heading title="Your records stay yours" className="[&>p]:text-foreground/80" text="They're yours alone until you ask a doctor for a consultation. That doctor can then see your profile, plan and health checks." />
                <dl className="grid grid-cols-2 gap-x-6 sm:gap-x-8">
                  {PRIVACY_FACTS.map((fact) => (
                    <div key={fact.label} className="border-t border-foreground/15 py-3">
                      <dt className="text-footnote">{fact.label}</dt>
                      <dd className="text-headline">{fact.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </section>

          <section id="questions" className={cn(SECTION, "pb-20 lg:pb-28")}>
            <div className={cn(WIDTH, "grid gap-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-20")}>
              <Heading title="Questions people ask" />
              <div className="divide-y divide-border rounded-3xl bg-card px-5 sm:px-7">
                {QUESTIONS.map(({ q, a }, i) => (
                  <details key={q} open={i === 0} className="group">
                    <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-6 rounded-lg py-5 text-title3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
                      {q}
                      <Plus aria-hidden className="h-5 w-5 shrink-0 transition-transform duration-quick group-open:rotate-45" />
                    </summary>
                    <p className="max-w-[60ch] pb-6 text-body text-foreground-secondary">{a}</p>
                  </details>
                ))}
              </div>
            </div>
          </section>
      </main>

      <div className={WIDTH}>
        <SiteFooter />
      </div>
    </div>
  );
};

export default Landing;
