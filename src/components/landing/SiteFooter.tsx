// The public footer. One plaited line runs along the foot of the photograph,
// the hero's kolam pulled out straight.

import { Link } from "react-router-dom";

import { LanguageSwitcher } from "@/components/LanguageSelect";
import { Button } from "@/components/ui/button";
import { LivingKolam } from "@/components/ui/living-kolam";
import { Logo } from "@/components/ui/logo";
import { ON_PHOTO } from "@/components/ui/page-header";
import { loopPath, strip, trace } from "@/lib/kolam";

const DISCLAIMER = "Prakriva offers nutrition and wellness guidance. It isn't a substitute for medical advice, diagnosis or treatment.";

const COLUMNS = [
  { title: "For you", links: [
    { label: "Start your plan", to: "/auth/patient?mode=signup" },
    { label: "Sign in", to: "/auth/patient" },
    { label: "Health risks, spotted early", to: "/#risks" },
    { label: "One recipe, your way", to: "/#stages" },
    { label: "What's in the app", to: "/#inside" },
  ] },
  { title: "For practitioners", links: [
    { label: "Join as a practitioner", to: "/auth/doctor?mode=signup" },
    { label: "Practitioner sign in", to: "/auth/doctor" },
    { label: "What you'll see", to: "/#practitioners" },
  ] },
  { title: "Good to know", links: [
    { label: "How it works", to: "/#how" },
    { label: "Where the advice comes from", to: "/#sources" },
    { label: "Your records", to: "/#privacy" },
    { label: "Questions", to: "/#questions" },
  ] },
];

const PLAIT = strip(23, 1);
const PLAIT_PATH = loopPath(trace(PLAIT, new Set())[0]);

export function SiteFooter() {
  return (
    <footer className="overflow-hidden rounded-[2rem] bg-card lg:rounded-[2.5rem]">
      <div className="relative isolate overflow-hidden bg-night text-white">
        <div aria-hidden className="absolute inset-0 -z-10 bg-[url('/photos/garden.webp')] bg-cover bg-center" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-night/45" />
        <div className="flex flex-col gap-8 px-5 pb-12 pt-14 sm:px-7 lg:flex-row lg:items-end lg:justify-between lg:px-12 lg:pt-20">
          <h2 className="max-w-[17ch] text-[clamp(2.5rem,1.2rem+4.4vw,6rem)] font-bold leading-[1.03] tracking-[-0.035em]">Start with tomorrow's breakfast</h2>
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <Button asChild size="lg" className={ON_PHOTO.solid}>
              <Link to="/auth/patient?mode=signup">Start your plan</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className={ON_PHOTO.ghost}>
              <Link to="/auth/doctor?mode=signup">Join as a practitioner</Link>
            </Button>
          </div>
        </div>
        <LivingKolam cover share={1} path={PLAIT_PATH} dots={PLAIT} weight={0.06} className="mb-6 h-20 w-full lg:mb-10 lg:h-auto" />
      </div>

      <div className="grid grid-cols-2 gap-x-6 gap-y-8 px-5 py-9 sm:gap-10 sm:py-10 sm:px-7 lg:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))] lg:px-12 lg:py-14">
        <div className="max-sm:col-span-2">
          <span className="flex items-center gap-2.5 text-primary">
            <Logo alt="" className="h-9" />
            <Logo variant="wordmark" className="h-6" />
          </span>
          <p className="mt-5 max-w-[26ch] text-title3">Meals made for your body, and health risks spotted early.</p>
          <LanguageSwitcher named className="-ml-3 mt-4" />
        </div>
        {COLUMNS.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <h3 className="text-headline">{column.title}</h3>
            <ul className="mt-2 text-subhead text-foreground-secondary">
              {column.links.map((link) => (
                <li key={link.label}>
                  {link.to.startsWith("/#") ? (
                    <a className="inline-flex min-h-10 items-center hover:text-foreground hover:underline" href={link.to}>{link.label}</a>
                  ) : (
                    <Link className="inline-flex min-h-10 items-center hover:text-foreground hover:underline" to={link.to}>{link.label}</Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <p className="mx-5 border-t border-border py-6 text-footnote text-foreground-secondary sm:mx-7 lg:mx-12">{DISCLAIMER}</p>
    </footer>
  );
}

/** The one-line version under the auth card. */
export const QuietFooter = () => (
  <footer className="flex flex-col gap-x-6 gap-y-1 px-1 pt-4 text-footnote text-foreground-secondary ">
    <p>{DISCLAIMER}</p>
    <nav aria-label="Help" className="flex shrink-0 gap-5">
      <a className="inline-flex min-h-10 items-center hover:text-foreground hover:underline" href="/#privacy">Your records</a>
      <a className="inline-flex min-h-10 items-center hover:text-foreground hover:underline" href="/#questions">Questions</a>
    </nav>
  </footer>
);
