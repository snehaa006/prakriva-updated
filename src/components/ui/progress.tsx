import * as React from "react";

import { cn } from "@/lib/utils";

export interface ProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  value?: number;
  /** Overrides the filled bar's colour, e.g. a risk-level class. */
  indicatorClassName?: string;
}

const Progress = React.forwardRef<HTMLDivElement, ProgressProps>(
  ({ className, value, indicatorClassName, ...props }, ref) => (
    <div
      ref={ref}
      role="progressbar"
      aria-valuenow={value ?? 0}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn("relative h-2.5 w-full overflow-hidden rounded-full bg-secondary", className)}
      {...props}
    >
      <div
        // Only `width`: `transition-all` here also animated the gradient on
        // every re-render that changed the indicator's colour class. Slower
        // than the rest of the app on purpose — a bar sweeping to its value is
        // the animation, not a side effect of one.
        className={cn(
          "h-full flex-1 rounded-full bg-primary transition-[width] duration-sweep ease-ios-smooth",
          indicatorClassName,
        )}
        style={{ width: `${value || 0}%` }}
      />
    </div>
  ),
);
Progress.displayName = "Progress";

export { Progress };
