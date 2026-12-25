// The tile: what every dashboard in Prakriva is built from.
//
// Put tiles inside a `.bento` grid and give each one a span. Most tiles are
// white. One or two a page take a soft wash of colour, for the thing that page is
// most about, and at most one is `night`. The strong pastels are for what is drawn
// on a tile: bars, marks and people. Hues keep their meaning (README, "Color").

import * as React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "@/components/ui/icons";

import { cn } from "@/lib/utils";

export type TileTone = "white" | "rose" | "marigold" | "lilac" | "leaf" | "night" | "glass";

// `--track` is the empty part of a chart: the groove a bar or arc fills.
// `--bar` is a bar that isn't the one being pointed out: the tile's own hue, deeper.
const WASH = "text-foreground [--track:hsl(var(--card)/.75)]";
const tones: Record<TileTone, string> = {
  white: "bg-card text-foreground [--track:hsl(var(--secondary))] [--bar:hsl(var(--mark-white))]",
  rose: `bg-wash-rose ${WASH} [--bar:hsl(var(--mark-rose))]`,
  marigold: `bg-wash-marigold ${WASH} [--bar:hsl(var(--mark-marigold))]`,
  lilac: `bg-wash-lilac ${WASH} [--bar:hsl(var(--mark-lilac))]`,
  leaf: `bg-wash-leaf ${WASH} [--bar:hsl(var(--mark-leaf))]`,
  night: "bg-night text-night-foreground [--track:rgb(255_255_255/.14)] [--bar:hsl(var(--mark-night))]",
  glass: "tile-glass [--track:rgb(255_255_255/.25)] [--bar:rgb(255_255_255/.6)]",
};

export interface TileProps extends Omit<React.HTMLAttributes<HTMLElement>, "title"> {
  tone?: TileTone;
  title?: React.ReactNode;
  /** Small line under the title. */
  note?: React.ReactNode;
  /** Top right: a control, or a figure that belongs to the title. */
  aside?: React.ReactNode;
  /** Makes the whole tile a link, with an arrow to say so. */
  to?: string;
  /** Fills the tile with one of the flower photographs, words in white. */
  photo?: string;
  as?: "section" | "div" | "li" | "article";
}

export const Tile = React.forwardRef<HTMLElement, TileProps>(
  ({ tone = "white", title, note, aside, to, photo, as = "section", className, children, ...props }, ref) => {
    const Component = as as React.ElementType;
    return (
      <Component
        ref={ref}
        className={cn(
          "relative flex min-w-0 flex-col gap-4 rounded-3xl p-card",
          photo ? "isolate overflow-hidden bg-night text-white" : tones[tone],
          to && "group/tile",
          className,
        )}
        {...props}
      >
        {photo && (
          <>
            <span
              aria-hidden
              className="absolute inset-0 -z-10 bg-cover bg-center"
              style={{ backgroundImage: `url('${photo}')` }}
            />
            <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-night/85 via-night/45 to-night/45" />
          </>
        )}
        {(title || aside || to) && (
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              {title && (
                <h2 className="text-headline">
                  {to ? (
                    // The pseudo-element stretches the link over the tile.
                    <Link
                      to={to}
                      className="outline-none after:absolute after:inset-0 after:rounded-3xl focus-visible:after:ring-2 focus-visible:after:ring-ring"
                    >
                      {title}
                    </Link>
                  ) : (
                    title
                  )}
                </h2>
              )}
              {note && <p className="mt-0.5 text-footnote opacity-75">{note}</p>}
            </div>
            {aside && <div className="shrink-0">{aside}</div>}
            {to && !aside && (
              <span
                aria-hidden
                className={cn(
                  "-mr-1.5 -mt-1.5 grid h-10 w-10 shrink-0 place-items-center rounded-full transition-colors duration-quick",
                  photo || tone === "night"
                    ? "bg-white/15 group-hover/tile:bg-white group-hover/tile:text-night"
                    : cn("group-hover/tile:bg-night group-hover/tile:text-night-foreground", tone === "white" ? "bg-secondary" : "bg-white/55"),
                )}
              >
                <ArrowUpRight className="h-4 w-4" />
              </span>
            )}
          </div>
        )}
        {children}
      </Component>
    );
  },
);
Tile.displayName = "Tile";

/** The number a tile is about, with its unit and what it means. */
export const Figure = ({
  value,
  unit,
  caption,
  size = "lg",
  className,
}: {
  value: React.ReactNode;
  unit?: React.ReactNode;
  caption?: React.ReactNode;
  size?: "lg" | "sm";
  className?: string;
}) => (
  <div className={cn("mt-auto min-w-0", className)}>
    <p className={cn("tabular-nums", size === "lg" ? "text-figure" : "text-figure-sm")}>
      {value}
      {unit && <span className="ml-1.5 text-title3 tracking-normal">{unit}</span>}
    </p>
    {caption && <p className="mt-2 text-footnote opacity-80">{caption}</p>}
  </div>
);
