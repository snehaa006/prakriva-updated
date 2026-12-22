import * as React from "react";

import { cn } from "@/lib/utils";

/** Milliseconds between successive items in a revealed group. */
export const REVEAL_STAGGER_MS = 40;

export interface RevealProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Position in a staggered group. `0` is the first item and has no delay. */
  index?: number;
  /** Extra delay in ms, applied before the stagger. */
  delay?: number;
  /** Render as a different element: `section`, `li`, and so on. */
  as?: "div" | "section" | "li" | "article";
}

/**
 * Fades content in on mount, lightly staggered by `index`.
 *
 * A plain fade, deliberately: the route change already carries the one bit of
 * movement a new page gets, and content that also slides into place makes a
 * screen someone opens five times a day feel slow. Cap `index` at the call
 * site on long lists. Under `prefers-reduced-motion` the guard in index.css
 * collapses every delay and the whole group appears at once.
 */
export const Reveal = React.forwardRef<HTMLElement, RevealProps>(
  ({ index = 0, delay = 0, as: Tag = "div", className, style, ...props }, ref) => {
    // `as` is a closed union of intrinsic tags, but TS still can't line up the
    // ref type across them; the cast is confined to this one line.
    const Component = Tag as React.ElementType;
    return (
      <Component
        ref={ref}
        className={cn("animate-fade-in", className)}
        style={{ animationDelay: `${delay + index * REVEAL_STAGGER_MS}ms`, ...style }}
        {...props}
      />
    );
  },
);
Reveal.displayName = "Reveal";
