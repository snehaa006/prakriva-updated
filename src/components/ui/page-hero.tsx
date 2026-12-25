import * as React from "react";

import { HeroFigure } from "@/components/ui/hero-figure";
import type { PhotoName } from "@/components/ui/page-header";
import { cn } from "@/lib/utils";

/*
 * The top of a page: one card in two halves.
 *
 *   ┌──────────────────────────┬───────────────┐
 *   │ context                  │               │
 *   │ Title                    │   photograph  │
 *   │                          │               │
 *   │ [figure] unit            │  kicker       │
 *   │ statement                │  Window title │
 *   │                          │  body         │
 *   │ breakdown                │  [actions]    │
 *   └──────────────────────────┴───────────────┘
 *
 * On a phone it stacks: context and title, the photo window, then the figure
 * and breakdown. Every page uses the same padding, so the halves line up the
 * same way everywhere: 20px on a phone, 28px from `sm`, 36px from `lg`
 * (32px inside the window, whose type sits on the photo's dark foot).
 */

export interface HeroWindowContent {
  /** Pinned to the top of the window, e.g. a profile picture. */
  top?: React.ReactNode;
  /** A short line in marigold above the window title. */
  kicker?: React.ReactNode;
  title?: React.ReactNode;
  body?: React.ReactNode;
  /** Buttons, normally styled with `ON_PHOTO`. */
  actions?: React.ReactNode;
  children?: React.ReactNode;
}

export interface PageHeroProps extends Omit<React.HTMLAttributes<HTMLElement>, "title"> {
  /** A short line above the title: the date, the patient, the stage. */
  context?: React.ReactNode;
  title: React.ReactNode;
  /** The page's own heading is an h1; use h2 when the page already has one. */
  titleAs?: "h1" | "h2";
  /** Under the title: a paragraph and buttons, on the landing page. */
  intro?: React.ReactNode;
  /** "display" is the landing page's larger cut of the same card. */
  size?: "page" | "display";
  /** Put the window on the left from `lg`, to vary a run of these cards. */
  flip?: boolean;
  photo: PhotoName;
  /** The number that matters on this page, filled to its share. */
  figure?: { value: string; share: number; label: string; unit?: React.ReactNode };
  /** A drawing in the figure's place, for a page whose reading isn't a number. */
  lead?: { art: React.ReactNode; caption?: React.ReactNode };
  /** One plain sentence under the figure. */
  statement?: React.ReactNode;
  /** A calm row along the bottom of the left half. */
  breakdown?: React.ReactNode;
  /** Leave the breakdown out on a phone, when the page repeats it just below. */
  breakdownFromTablet?: boolean;
  window: HeroWindowContent;
}

export function PageHero({
  context,
  title,
  titleAs: Title = "h1",
  intro,
  size = "page",
  flip = false,
  photo,
  figure,
  lead,
  statement,
  breakdown,
  breakdownFromTablet = false,
  window: win,
  className,
  children,
  ...props
}: PageHeroProps) {
  const big = size === "display";
  return (
    <section
      className={cn("grid min-w-0 overflow-hidden bg-card lg:grid-cols-12 lg:grid-rows-[auto_1fr]", big ? "rounded-[2rem] lg:rounded-[2.5rem]" : "rounded-3xl", className)}
      {...props}
    >
      <header className={cn("min-w-0 px-5 pb-5 pt-6 sm:px-7 sm:pb-6 sm:pt-7 lg:col-span-7 lg:pb-0", flip && "lg:col-start-6", big ? "sm:pt-9 lg:px-12 lg:pt-12" : "lg:px-9 lg:pt-9")}>
        {context && <p className={cn("text-foreground-secondary", big ? "text-subhead" : "text-footnote")}>{context}</p>}
        <Title
          className={cn(
            "text-balance",
            big ? "text-[clamp(2.25rem,1.3rem+3.2vw,4rem)] font-bold leading-[1.03] tracking-[-0.035em]" : "text-title2 sm:text-title1",
            context && (big ? "mt-3" : "mt-1"),
          )}
        >
          {title}
        </Title>
        {intro}
      </header>

      <div
        className={cn(
          "relative isolate flex min-h-[14rem] min-w-0 flex-col justify-end px-5 pb-6 pt-14 text-white sm:min-h-[16rem] sm:px-7 sm:pb-7 lg:col-span-5 lg:row-span-2 lg:row-start-1",
          flip ? "lg:col-start-1" : "lg:col-start-8",
          big ? "sm:min-h-[20rem] lg:min-h-[38rem] lg:px-10 lg:pb-12" : "lg:min-h-[28rem] lg:px-8 lg:pb-9",
        )}
      >
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-cover bg-center"
          style={{ backgroundImage: `url('/photos/${photo}.webp')` }}
        />
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-b from-night/20 via-night/10 to-night/80" />
        {win.top && <div className="mb-auto pb-8">{win.top}</div>}
        {win.kicker && <p className="text-footnote font-semibold text-marigold">{win.kicker}</p>}
        {win.title && <p className={cn("max-w-[22ch] text-balance text-title2 lg:text-title1", win.kicker && "mt-1.5")}>{win.title}</p>}
        {win.body && <p className="mt-2 max-w-[40ch] text-subhead text-white/85">{win.body}</p>}
        {win.children}
        {win.actions && <div className="mt-5 flex flex-wrap gap-2">{win.actions}</div>}
      </div>

      <div
        className={cn(
          "flex min-w-0 flex-col px-5 pb-6 pt-6 sm:px-7 sm:pb-7 sm:pt-7 lg:col-span-7 lg:row-start-2",
          flip && "lg:col-start-6",
          big ? "lg:px-12 lg:pb-12 lg:pt-10" : "lg:px-9 lg:pb-9 lg:pt-8",
        )}
      >
        {figure && (
          <div className="flex min-w-0 items-end gap-4 sm:gap-5">
            <HeroFigure
              value={figure.value}
              share={figure.share}
              photo={photo}
              label={figure.label}
              className={cn("max-w-[70%]", big ? "h-[6.5rem] sm:h-[8.5rem] lg:h-[10rem] xl:h-[12rem]" : "h-[5.5rem] sm:h-[7rem] lg:h-[8.5rem] xl:h-[10rem]")}
            />
            {figure.unit && (
              <p aria-hidden className="-mb-1.5 min-w-0 text-title3 text-foreground-secondary sm:text-title2">
                {figure.unit}
              </p>
            )}
          </div>
        )}
        {!figure && lead && (
          <div className="flex min-w-0 items-end gap-4 sm:gap-5">
            <div className="h-[5.5rem] shrink-0 sm:h-[7rem] lg:h-[8.5rem] xl:h-[10rem] [&>svg]:h-full [&>svg]:w-auto">{lead.art}</div>
            {lead.caption && <p className="-mb-1 min-w-0 text-title3 text-foreground-secondary sm:text-title2">{lead.caption}</p>}
          </div>
        )}
        {statement && (
          <p className={cn("max-w-[46ch] text-subhead text-foreground-secondary sm:text-body", (figure || lead) && "mt-5")}>{statement}</p>
        )}
        {children}
        {breakdown && <div className={cn("mt-7 min-w-0 lg:mt-auto lg:pt-9", breakdownFromTablet && "max-sm:hidden")}>{breakdown}</div>}
      </div>
    </section>
  );
}

/** A thin bar for a share, on a light card. */
export const HeroTrack = ({ share, tone = "night", className }: { share: number; tone?: "night" | "marigold"; className?: string }) => (
  <span aria-hidden className={cn("block h-[3px] overflow-hidden rounded-full bg-[hsl(var(--foreground)/0.1)]", className)}>
    <span
      className={cn("block h-full rounded-full", tone === "night" ? "bg-night" : "bg-marigold")}
      style={{ width: `${Math.round(Math.min(1, Math.max(0, share)) * 100)}%` }}
    />
  </span>
);

/** Three or four readings along the bottom of the hero. */
export const HeroStats = ({ items, className }: { items: { label: string; value: React.ReactNode; share?: number }[]; className?: string }) => (
  <dl
    className={cn("grid gap-x-4 gap-y-4", items.length === 3 ? "grid-cols-3" : "grid-cols-2", "sm:grid-cols-[repeat(var(--n),minmax(0,1fr))] sm:gap-x-6", className)}
    style={{ "--n": items.length } as React.CSSProperties}
  >
    {items.map((item) => (
      <div key={item.label} className="flex min-w-0 flex-col">
        <dt className="truncate text-caption1 text-foreground-secondary">{item.label}</dt>
        <dd className="mt-0.5 truncate text-headline tabular-nums">{item.value}</dd>
        {item.share !== undefined && <HeroTrack share={item.share} className="mt-2" />}
      </div>
    ))}
  </dl>
);
