import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Gauge, HeartPulse, Plus, Salad, Sprout } from "lucide-react";

import { DayFlower } from "@/components/landing/DayFlower";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { Inside } from "@/components/landing/Inside";
import { DOCTOR, METHOD, PRIVACY_FACTS, QUESTIONS } from "@/components/landing/landingContent";
import { TileShot, WindowShot } from "@/components/landing/Shots";
import { StageExplorer } from "@/components/landing/StageExplorer";
import { Summary } from "@/components/landing/Summary";
import { LanguageSwitcher } from "@/components/LanguageSelect";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import { cn } from "@/lib/utils";

const WIDTH = "mx-auto w-full max-w-[76rem] px-page-x";

const SECTIONS = [
  { id: "how", label: "How it works" },
  { id: "inside", label: "Features" },
  { id: "practitioners", label: "Practitioners" },
  { id: "questions", label: "Questions" },
];

const METHOD_ICONS = [Sprout, Gauge, Salad, HeartPulse];

/** The hero's photo window: real tiles from the app, resting on the meadow. */
const FLOATING = [
  { name: "tile-upnext", alt: "Up next at 8:00: moong dal cheela", width: 928, height: 418, place: "lg:left-[5%] lg:top-[12%] lg:w-[30%]" },
  { name: "tile-pair", alt: "Food pairing: milk and fish curry are better apart", width: 1600, height: 610, place: "lg:left-[39%] lg:top-[7%] lg:w-[47%]" },
  { name: "tile-sleep", alt: "Last night's sleep and the week's sleep bars", width: 928, height: 846, place: "hidden lg:block lg:left-[13%] lg:top-[47%] lg:w-[24%]" },
  { name: "tile-weight", alt: "Weight trending gently up, as expected in pregnancy", width: 736, height: 802, place: "hidden lg:block lg:left-[71%] lg:top-[45%] lg:w-[17%]" },
];

const Heading = ({ title, text, className }: { title: string; text?: string; className?: string }) => (
  <div className={cn("max-w-[46rem]", className)}>
    <h2 className="font-serif text-[clamp(2.2rem,1.6rem+2.4vw,3.4rem)] font-light leading-[1.05] tracking-[-0.01em]">{title}</h2>
    {text && <p className="mt-4 max-w-[54ch] text-body text-foreground-secondary">{text}</p>}
  </div>
);

/** True while the element is on screen. */
const useOnScreen = <T extends Element>(margin = "0px") => {
  const ref = useRef<T>(null);
  const [on, setOn] = useState(true);
  useEffect(() => {
    if (!ref.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setOn(entry.isIntersecting), { rootMargin: margin });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [margin]);
  return [ref, on] as const;
};

const Landing = () => {
  const [hero, heroOnScreen] = useOnScreen<HTMLElement>();
  const [closing, closingOnScreen] = useOnScreen<HTMLElement>();
  const floating = !heroOnScreen && !closingOnScreen;

  return (
    <div className="min-h-screen overflow-x-clip bg-background text-foreground">
      <a href="#how" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-card focus:px-4 focus:py-2">
        Skip to how it works
      </a>

      <header className="fixed inset-x-0 top-3 z-40 px-3">
        <nav aria-label="Main" className="mx-auto flex w-full max-w-[56rem] items-center gap-2 rounded-full bg-card/90 py-1.5 pl-4 pr-1.5 shadow-lg shadow-night/10 ring-1 ring-night/5 backdrop-blur-md">
          <Link to="/" className="flex shrink-0 items-center gap-2 py-1 text-primary">
            <Logo alt="" className="h-7" />
            <Logo variant="wordmark" alt="Prakriva" className="h-[1.15rem] text-foreground" />
          </Link>
          <ul className="mx-auto hidden items-center lg:flex">
            {SECTIONS.map(({ id, label }) => (
              <li key={id}>
                <a href={`#${id}`} className="whitespace-nowrap rounded-full px-3.5 py-2 text-subhead text-foreground-secondary transition-colors hover:bg-secondary hover:text-foreground">
                  {label}
                </a>
              </li>
            ))}
          </ul>
          <div className="ml-auto flex shrink-0 items-center gap-1 lg:ml-0">
            <LanguageSwitcher className="hidden md:inline-flex" />
            <Button asChild variant="ghost" className="hidden sm:inline-flex">
              <Link to="/auth/patient">Sign in</Link>
            </Button>
            <Button asChild>
              <Link to="/auth/patient">
                <span className="sm:hidden">Sign in</span>
                <span className="hidden sm:inline">Start your plan</span>
              </Link>
            </Button>
          </div>
        </nav>
      </header>

      <main>
        <section ref={hero} className="pt-32 sm:pt-40">
          <div className={cn(WIDTH, "text-center")}>
            <p className="text-subhead text-foreground-secondary">Ayurvedic nutrition for pregnancy, PCOS, menopause and every day</p>
            <h1 className="mx-auto mt-5 max-w-[15ch] font-serif text-[clamp(2.9rem,1.4rem+6vw,5.75rem)] font-light leading-[1] tracking-[-0.02em]">
              Food that follows your body through every season
            </h1>
            <p className="mx-auto mt-6 max-w-[48ch] text-body text-foreground-secondary sm:text-[1.15rem] sm:leading-relaxed">
              Prakriva works out your constitution, plans five meals a day around it and your stage of life, and keeps your
              doctor in step with how each day goes.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button asChild size="lg" className="w-full bg-night text-night-foreground hover:bg-night/90 sm:w-auto">
                <Link to="/auth/patient">Start your plan</Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="w-full border-foreground/25 bg-transparent sm:w-auto">
                <Link to="/auth/doctor">I'm a practitioner</Link>
              </Button>
            </div>
          </div>

          <div className={cn(WIDTH, "mt-14 sm:mt-16")}>
            <div className="relative overflow-hidden rounded-[2.25rem] bg-night bg-cover bg-center p-5 sm:p-8 lg:aspect-[16/7.5] lg:p-0" style={{ backgroundImage: "url('/photos/meadow.webp')" }}>
              <div className="relative flex flex-col gap-4 lg:static">
                {FLOATING.map((tile) => (
                  <img
                    key={tile.name}
                    src={`/landing/${tile.name}.webp`}
                    alt={tile.alt}
                    width={tile.width}
                    height={tile.height}
                    fetchPriority={tile.name === "tile-pair" ? "high" : undefined}
                    className={cn("w-full drop-shadow-2xl lg:absolute", tile.place)}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="pt-24 lg:pt-32">
          <div className={WIDTH}>
            <Heading title="What Prakriva does" text="Four things, all built around you: what you eat, the numbers that matter for your stage, how your days go and who's looking after you." />
            <div className="mt-10">
              <Summary />
            </div>
          </div>
        </section>

        <section className="pt-24 lg:pt-32">
          <div className={WIDTH}>
            <DayFlower />
          </div>
        </section>

        <section id="how" className="scroll-mt-24 pt-24 lg:pt-32">
          <div className={WIDTH}>
            <HowItWorks heading={<Heading title="How it works" text="Five steps, shown on the screens you'd use." />} />
          </div>
        </section>

        <section className="pt-24 lg:pt-16">
          <div className={WIDTH}>
            <Heading title="Built for the stage you're in" text="Pick one to read the guidance the app gives for it. Managing PCOD or PCOS as well? Cycle, weight and skin logs sit alongside any of these." />
            <div className="mt-10">
              <StageExplorer />
            </div>
          </div>
        </section>

        <section id="inside" className="scroll-mt-24 pt-24 lg:pt-32">
          <div className={WIDTH}>
            <Heading title="Everything in the app" text="The rest of what is inside, shown the way it looks in the app." />
            <div className="mt-10">
              <Inside />
            </div>
          </div>
        </section>

        <section id="practitioners" className="scroll-mt-24 pt-24 lg:pt-32">
          <div className={WIDTH}>
            <div className="rounded-[2.5rem] bg-tile-lilac p-6 sm:p-10 lg:p-14">
              <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center lg:gap-14">
                <div>
                  <p className="text-subhead font-semibold">For practitioners</p>
                  <Heading title="Everyone you look after, on one screen" className="mt-3" />
                  <dl className="mt-8 space-y-5">
                    {DOCTOR.points.map((point) => (
                      <div key={point.title}>
                        <dt className="text-headline">{point.title}</dt>
                        <dd className="mt-1 max-w-[46ch] text-subhead text-foreground/75">{point.text}</dd>
                      </div>
                    ))}
                  </dl>
                  <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                    <Button asChild size="lg" className="bg-night text-night-foreground hover:bg-night/90">
                      <Link to="/auth/doctor">Join as a practitioner</Link>
                    </Button>
                    <Button asChild size="lg" variant="outline" className="border-foreground/25 bg-transparent">
                      <Link to="/auth/doctor">Sign in</Link>
                    </Button>
                  </div>
                </div>
                <WindowShot picture={DOCTOR.dashboard} />
              </div>
              <div className="mt-10 grid gap-6 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:items-end">
                <figure>
                  <TileShot picture={DOCTOR.bloom} />
                  <figcaption className="mt-3 text-footnote text-foreground/75">Patient analysis: each petal is a condition, its length the score.</figcaption>
                </figure>
                <figure>
                  <TileShot picture={DOCTOR.week} />
                  <figcaption className="mt-3 text-footnote text-foreground/75">A shared plan: one flower a day, filled as meals are planned.</figcaption>
                </figure>
              </div>
            </div>
          </div>
        </section>

        <section className="pt-24 lg:pt-32">
          <div className={WIDTH}>
            <Heading title="Where the advice comes from" text="Every number on your plan has a source. Here they are." />
            <ul className="mt-12 grid gap-x-10 gap-y-12 border-t border-border pt-12 sm:grid-cols-2 lg:grid-cols-4">
              {METHOD.map((item, i) => {
                const Icon = METHOD_ICONS[i];
                return (
                  <li key={item.title}>
                    <Icon aria-hidden strokeWidth={1.5} className="h-9 w-9 text-primary" />
                    <h3 className="mt-5 font-serif text-[1.6rem] leading-tight">{item.title}</h3>
                    <p className="mt-3 text-subhead leading-relaxed text-foreground-secondary">{item.text}</p>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        <section id="privacy" className="scroll-mt-24 pt-24 lg:pt-32">
          <div className={WIDTH}>
            <div className="overflow-hidden rounded-[2.5rem] bg-tile-leaf py-14 text-center sm:py-20">
              <Heading title="Your records stay yours" className="mx-auto px-6" />
              <div className="relative my-10 [mask-image:linear-gradient(90deg,transparent,black_12%,black_88%,transparent)]">
                <ul className="flex w-max gap-3 motion-safe:animate-marquee motion-reduce:mx-auto motion-reduce:w-auto motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:px-6">
                  {[...PRIVACY_FACTS, ...PRIVACY_FACTS].map((fact, i) => (
                    <li
                      key={i}
                      aria-hidden={i >= PRIVACY_FACTS.length || undefined}
                      className={cn("flex shrink-0 items-center gap-3 rounded-full bg-card/70 py-1.5 pl-4 pr-1.5 text-subhead", i >= PRIVACY_FACTS.length && "motion-reduce:hidden")}
                    >
                      {fact.label}
                      <span className="rounded-full bg-card px-3 py-1 font-semibold">{fact.value}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mx-auto max-w-[54ch] space-y-4 px-6 text-body text-foreground/80">
                <p>
                  Your records are yours alone until you ask a doctor for a consultation. That doctor can then see your profile,
                  plan and health checks, and no one else can.
                </p>
                <p>You can download everything stored about you as one file from Settings, whenever you like.</p>
              </div>
            </div>
          </div>
        </section>

        <section id="questions" className="scroll-mt-24 pt-24 lg:pt-32">
          <div className={cn(WIDTH, "grid gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-20")}>
            <Heading title="Questions people ask" />
            <div className="divide-y divide-border border-y border-border">
              {QUESTIONS.map(({ q, a }) => (
                <details key={q} className="group">
                  <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-6 py-5 text-title3 [&::-webkit-details-marker]:hidden">
                    {q}
                    <Plus aria-hidden className="h-5 w-5 shrink-0 transition-transform duration-quick group-open:rotate-45" />
                  </summary>
                  <p className="max-w-[60ch] pb-6 text-body text-foreground-secondary">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section ref={closing} className="py-24 lg:py-32">
          <div className={WIDTH}>
            <div className="relative isolate overflow-hidden rounded-[2.5rem] bg-night bg-cover bg-center px-6 py-20 text-center text-white sm:py-28" style={{ backgroundImage: "url('/photos/garden.webp')" }}>
              <div aria-hidden className="absolute inset-0 -z-10 bg-night/40" />
              <h2 className="mx-auto max-w-[16ch] font-serif text-[clamp(2.4rem,1.6rem+3.4vw,4.5rem)] font-light leading-[1.02]">Ready to eat for where you are?</h2>
              <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Button asChild size="lg" className="w-full bg-white text-night hover:bg-rose-100 sm:w-auto">
                  <Link to="/auth/patient">Start your plan</Link>
                </Button>
                <Button asChild size="lg" variant="outline" className="w-full border-white/60 bg-transparent text-white hover:bg-white/15 hover:text-white sm:w-auto">
                  <Link to="/auth/doctor">I'm a practitioner</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-14">
        <div className={cn(WIDTH, "grid gap-10 md:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))]")}>
          <div>
            <span className="flex items-center gap-2.5 text-primary">
              <Logo alt="" className="h-8" />
              <Logo variant="wordmark" alt="Prakriva" className="h-[1.3rem] text-foreground" />
            </span>
            <p className="mt-5 max-w-[42ch] text-footnote text-foreground-secondary">
              Prakriva offers nutrition and wellness guidance. It isn't a substitute for medical advice, diagnosis or treatment.
            </p>
          </div>
          {[
            { title: "On this page", links: [...SECTIONS.map((s) => ({ label: s.label, href: `#${s.id}` })), { label: "Privacy", href: "#privacy" }] },
            { title: "For you", links: [{ label: "Create an account", to: "/auth/patient" }, { label: "Sign in", to: "/auth/patient" }] },
            { title: "For practitioners", links: [{ label: "Join", to: "/auth/doctor" }, { label: "Sign in", to: "/auth/doctor" }] },
          ].map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <h2 className="text-footnote font-semibold">{column.title}</h2>
              <ul className="mt-3 space-y-1 text-footnote text-foreground-secondary">
                {column.links.map((link) => (
                  <li key={link.label}>
                    {"to" in link ? (
                      <Link className="inline-block py-1 hover:text-foreground" to={link.to}>{link.label}</Link>
                    ) : (
                      <a className="inline-block py-1 hover:text-foreground" href={link.href}>{link.label}</a>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </footer>

      {/* Once the hero has gone, the way in follows you down the page. */}
      <div
        className={cn(
          "pointer-events-none fixed inset-x-0 bottom-5 z-30 flex justify-center px-4 transition-[opacity,transform] duration-panel",
          floating ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0",
        )}
      >
        <Button asChild size="lg" tabIndex={floating ? undefined : -1} className={cn("bg-night text-night-foreground shadow-xl shadow-night/30 hover:bg-night/90", floating && "pointer-events-auto")}>
          <Link to="/auth/patient" aria-hidden={!floating || undefined}>Start your plan</Link>
        </Button>
      </div>
    </div>
  );
};

export default Landing;
