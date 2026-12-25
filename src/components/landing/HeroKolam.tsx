// The landing page's hero: what Prakriva does in two short sentences, beside one
// kolam. Its four end loops are the four things Prakriva does; pointing at one
// lights its arm and explains it where the paragraph was.

import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { TIPS, type KolamRibbonHandle } from "@/components/ui/kolam-ribbon";
import { ON_PHOTO } from "@/components/ui/page-header";

import { LOOKS_AFTER } from "./landingContent";
import { WordKolam } from "./WordKolam";

export function HeroKolam() {
  const kolam = useRef<KolamRibbonHandle>(null);
  const [pointed, setPointed] = useState<string | null>(null);
  const [pressed, setPressed] = useState<string | null>(null);
  const [share, setShare] = useState(0);
  const about = LOOKS_AFTER.find((w) => w.id === (pointed ?? pressed));

  // Start bare, so the ribbon is seen being drawn.
  useEffect(() => {
    const id = window.setTimeout(() => setShare(1), 150);
    return () => window.clearTimeout(id);
  }, []);

  const pluck = (id: string) => kolam.current?.pluck(...TIPS[LOOKS_AFTER.findIndex((w) => w.id === id)]);

  return (
    <section className="relative isolate overflow-hidden bg-night text-white">
      <div aria-hidden className="absolute inset-0 -z-10 bg-[url('/photos/meadow.webp')] bg-cover bg-top" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-night/70 via-night/40 to-night/15" />

      <div className="mx-auto grid min-h-svh w-full max-w-[120rem] items-center gap-x-6 gap-y-8 px-page-x pb-10 pt-24 sm:px-8 sm:pt-28 lg:grid-cols-[auto_auto] lg:justify-between lg:px-12 lg:pb-8 lg:pt-28">
        <div>
          <h1 className="max-sm:!text-[min(11.6vw,3.25rem)] text-[clamp(2.75rem,min(6.7vw,15svh),9rem)] font-medium leading-[0.98] tracking-[-0.052em] lg:whitespace-nowrap">
            Meals made for <br className="max-sm:hidden" />
            your body. <span className="text-white/70">Health <br className="max-sm:hidden" />
            risks spotted early.</span>
          </h1>
          <div role="status" className="mt-5 max-w-[54ch] sm:mt-8 text-[1.0625rem] leading-relaxed text-white/90 lg:min-h-[6rem] lg:text-[1.1875rem]">
            {about ? (
              <p key={about.id} className="motion-safe:animate-fade-in">
                <strong className="font-semibold text-white">{about.title}.</strong> {about.text}
              </p>
            ) : (
              <p>
                Prakriva plans Ayurvedic meals with your doctor, checks early for risks like anaemia and gestational diabetes, and shows you
                what to do next. For pregnancy, life after birth, PCOS, menopause and every day.
              </p>
            )}
          </div>
          <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-3">
            <Button asChild size="lg" className={ON_PHOTO.solid}>
              <Link to="/auth/patient?mode=signup">Start your plan</Link>
            </Button>
            <a href="#how" className="inline-flex min-h-control items-center rounded-md font-semibold underline decoration-white/40 decoration-2 underline-offset-8 transition-colors hover:decoration-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
              See how it works
            </a>
          </div>
        </div>

        <WordKolam
          ref={kolam}
          share={share}
          chosen={about?.id}
          onPoint={(id) => {
            setPointed(id);
            if (id) pluck(id);
          }}
          onPress={(id) => {
            setPressed((was) => (was === id ? null : id));
            pluck(id);
          }}
          className="mx-auto w-[min(86vw,max(15rem,calc(100svh-31.5rem)))] sm:w-full sm:max-w-[30rem] lg:w-[min(38.5vw,calc(100svh-9rem))] lg:max-w-[54rem]"
        />
      </div>
    </section>
  );
}
