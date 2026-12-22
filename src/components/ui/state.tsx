import * as React from "react";

import { Bloom } from "@/components/illustrations/Bloom";
import { cn } from "@/lib/utils";

export interface EmptyStateProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  title: React.ReactNode;
  description?: React.ReactNode;
  /** The way out: normally one button. */
  action?: React.ReactNode;
  /** Replaces the resting flower, e.g. with a piece of line art. */
  art?: React.ReactNode;
}

/** Nothing here yet: says so plainly and offers the next step. */
export const EmptyState = ({
  title,
  description,
  action,
  art,
  className,
  ...props
}: EmptyStateProps) => (
  <div
    className={cn("flex flex-col items-center gap-4 px-4 py-10 text-center sm:py-14", className)}
    {...props}
  >
    {art ?? <Bloom petals={5} className="h-20 w-20" aria-hidden />}
    <div className="max-w-sm space-y-1">
      <h3 className="text-headline text-foreground">{title}</h3>
      {description && <p className="text-footnote text-foreground-secondary">{description}</p>}
    </div>
    {action}
  </div>
);

/** Waiting on data: a flower opening one petal at a time. */
export const LoadingState = ({
  label = "Loading…",
  className,
}: {
  label?: string;
  className?: string;
}) => (
  <div
    role="status"
    className={cn("flex min-h-[50vh] flex-col items-center justify-center gap-3", className)}
  >
    <Bloom petals={5} loading className="h-16 w-16" aria-hidden />
    <p className="text-footnote text-foreground-secondary">{label}</p>
  </div>
);
