// How Prakriva works, told as you scroll. On a wide screen the list and one
// coloured card stay pinned while the section scrolls past, and the card
// shows the screen for whichever step you've reached. On a phone each step
// simply sits above its own card.

import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

import { STEPS, type Step, type Tone } from "./landingContent";

const TONE: Record<Tone, string> = {
  white: "bg-card",
  rose: "bg-tile-rose",
  lilac: "bg-tile-lilac",
  leaf: "bg-tile-leaf",
  marigold: "bg-tile-marigold",
};

/** A phone rising out of the bottom of a coloured card, showing the top of one screen. */
const Card = ({ step, className, children }: { step: Step; className?: string; children?: React.ReactNode }) => (
  <div className={cn("relative overflow-hidden rounded-[2rem] px-6 pt-10 transition-colors duration-panel sm:px-10 sm:pt-12", TONE[step.tone], className)}>
    {children ?? (
      <div className="mx-auto w-[min(17rem,70%)] overflow-hidden rounded-t-[2.2rem] bg-night px-2 pt-2 shadow-2xl shadow-night/25">
        <img
          src={step.picture.src}
          alt={step.picture.alt}
          width={step.picture.width}
          height={step.picture.height}
          loading="lazy"
          decoding="async"
          className="aspect-[739/1000] w-full rounded-t-[1.8rem] object-cover object-top"
        />
      </div>
    )}
  </div>
);

export function HowItWorks({ heading }: { heading: React.ReactNode }) {
  const [active, setActive] = useState(0);
  const track = useRef<HTMLDivElement>(null);

  // Which step the reader has reached: the pinned stretch is split evenly.
  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const el = track.current;
      if (!el || el.offsetParent === null) return;
      const { top, height } = el.getBoundingClientRect();
      const travelled = Math.min(Math.max(-top / Math.max(height - window.innerHeight, 1), 0), 0.999);
      setActive(Math.floor(travelled * STEPS.length));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    read();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  const goTo = (i: number) => {
    const el = track.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const span = el.offsetHeight - window.innerHeight;
    window.scrollTo({ top: top + (span * (i + 0.5)) / STEPS.length, behavior: "smooth" });
  };

  return (
    <>
      {/* Phone and tablet: one step after another. */}
      <div className="lg:hidden">{heading}</div>
      <ol className="mt-10 space-y-12 lg:hidden">
        {STEPS.map((step) => (
          <li key={step.title}>
            <h3 className="font-serif text-[1.75rem] leading-tight text-foreground">{step.title}</h3>
            <p className="mt-2 max-w-[48ch] text-body text-foreground-secondary">{step.text}</p>
            <Card step={step} className="mt-6" />
          </li>
        ))}
      </ol>

      {/* Wide screens: pinned while the section scrolls by. */}
      <div ref={track} className="relative hidden lg:block" style={{ height: `${STEPS.length * 70 + 30}svh` }}>
        <div className="sticky top-0 flex h-[100svh] flex-col justify-center gap-[clamp(1.5rem,5svh,3.5rem)] pt-16">
          {heading}
          <div className="grid w-full grid-cols-[minmax(0,5fr)_minmax(0,6fr)] items-center gap-20">
            <ol>
              {STEPS.map((step, i) => {
                const on = i === active;
                return (
                  <li key={step.title} className={cn("border-l-[3px] pl-6 transition-colors duration-quick", on ? "border-primary" : "border-border")}>
                    <button
                      type="button"
                      aria-current={on ? "step" : undefined}
                      onClick={() => goTo(i)}
                      className={cn(
                        "block w-full py-2.5 text-left font-serif text-[1.85rem] leading-tight transition-colors duration-quick focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        on ? "text-foreground" : "text-foreground-secondary/55 hover:text-foreground",
                      )}
                    >
                      {step.title}
                    </button>
                    <div className={cn("grid transition-[grid-template-rows,opacity] duration-panel", on ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}>
                      <p className="overflow-hidden">
                        <span className="block max-w-[40ch] pb-4 text-body text-foreground-secondary">{step.text}</span>
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>

            <Card step={STEPS[active]}>
              <div className="relative mx-auto aspect-[739/1000] w-[min(16rem,58%,calc(44svh*0.739))]">
                {STEPS.map((step, i) => (
                  <div
                    key={step.title}
                    aria-hidden={i !== active}
                    className={cn(
                      "absolute inset-0 overflow-hidden rounded-t-[2.2rem] bg-night px-2 pt-2 shadow-2xl shadow-night/25 transition-[opacity,transform] duration-panel",
                      i === active ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0",
                    )}
                  >
                    <img
                      src={step.picture.src}
                      alt={i === active ? step.picture.alt : ""}
                      width={step.picture.width}
                      height={step.picture.height}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full rounded-t-[1.8rem] object-cover object-top"
                    />
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      </div>
    </>
  );
}
