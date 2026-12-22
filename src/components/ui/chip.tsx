import * as React from "react";

import { cn } from "@/lib/utils";

export interface ChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Whether it is chosen. Read out as a pressed button. */
  on: boolean;
}

/** One choice out of a short list, picked by tapping it. */
export const Chip = React.forwardRef<HTMLButtonElement, ChipProps>(({ on, className, ...props }, ref) => (
  <button
    ref={ref}
    type="button"
    aria-pressed={on}
    className={cn(
      "press inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-left text-footnote font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:h-4 [&_svg]:w-4 [&_svg]:shrink-0",
      on ? "bg-night text-night-foreground" : "bg-secondary text-foreground",
      className,
    )}
    {...props}
  />
));
Chip.displayName = "Chip";

/** A named set of chips. */
export const ChipGroup = ({ label, note, children }: { label: string; note?: string; children: React.ReactNode }) => (
  <fieldset>
    <legend className="text-sm font-medium">{label}</legend>
    {note && <p className="mt-0.5 text-caption1 text-foreground-secondary">{note}</p>}
    <div className="mt-2 flex flex-wrap gap-1.5">{children}</div>
  </fieldset>
);
