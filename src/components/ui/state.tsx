import * as React from "react";

import { Leaf } from "lucide-react";

import { cn } from "@/lib/utils";

export interface EmptyStateProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  title: React.ReactNode;
  description?: React.ReactNode;
  /** The way out: normally one button. */
  action?: React.ReactNode;
  /** Replaces the leaf, e.g. with a piece of line art. */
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
    {art ?? (
      <span aria-hidden className="grid h-16 w-16 place-items-center rounded-full bg-secondary text-primary">
        <Leaf className="h-7 w-7" strokeWidth={1.6} />
      </span>
    )}
    <div className="max-w-sm space-y-1">
      <h3 className="text-headline text-foreground">{title}</h3>
      {description && <p className="text-footnote text-foreground-secondary">{description}</p>}
    </div>
    {action}
  </div>
);

/** Waiting on data: three dots rising in turn. */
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
    <span aria-hidden className="flex h-8 items-center gap-1.5">
      {[0, 160, 320].map((delay) => (
        <span key={delay} className="h-2.5 w-2.5 rounded-full bg-primary motion-safe:animate-bounce" style={{ animationDelay: `${delay}ms` }} />
      ))}
    </span>
    <p className="text-footnote text-foreground-secondary">{label}</p>
  </div>
);
