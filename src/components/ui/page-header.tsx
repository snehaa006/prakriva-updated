import * as React from "react";

import { cn } from "@/lib/utils";

export type PhotoName = "garden" | "meadow" | "lavender";

/** A flower photograph behind a hero, shaded so white type reads on it. The parent needs `relative isolate overflow-hidden`. */
export const PagePhoto = ({ photo, className }: { photo: PhotoName; className?: string }) => (
  <>
    <div
      aria-hidden
      className={cn("absolute inset-0 -z-10 bg-cover bg-center", className)}
      style={{ backgroundImage: `url('/photos/${photo}.webp')` }}
    />
    <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-night/75 via-night/45 to-night/30" />
  </>
);

export interface PageHeaderProps extends Omit<React.HTMLAttributes<HTMLElement>, "title"> {
  title: React.ReactNode;
  /** One plain sentence on what this page is for. */
  description?: React.ReactNode;
  /** Buttons. Beside the title on a wide screen, under it on a phone. */
  actions?: React.ReactNode;
  /** One short button: keep it beside the title on a phone too. */
  oneAction?: boolean;
  /** Opens the page on one of the flower photographs. */
  photo?: PhotoName;
  /** Up to four readings, as see-through tiles on the photograph. */
  stats?: { label: string; value: React.ReactNode }[];
}

/**
 * The top of every signed-in page.
 *
 * One component so the title is always in the same place, at the same size,
 * with the page's main action in the same corner. With `photo` it becomes the
 * garden window: the photograph full-bleed, the page's headline readings in
 * glass along the bottom.
 */
export const PageHeader = ({
  title,
  description,
  actions,
  oneAction = false,
  photo,
  stats,
  className,
  children,
  ...props
}: PageHeaderProps) => {
  if (!photo) {
    return (
      <header
        className={cn("flex px-1 md:flex-row md:flex-nowrap md:items-end md:justify-between md:gap-8", oneAction ? "flex-wrap items-center gap-x-4 gap-y-1.5" : "flex-col gap-4", className)}
        {...props}
      >
        <div className={cn("min-w-0 max-w-[62ch]", oneAction && "max-md:contents")}>
          <h1 className={cn("text-page text-foreground", oneAction && "max-md:flex-1")}>{title}</h1>
          {description && <p className={cn("mt-1.5 text-subhead text-foreground-secondary", oneAction && "max-md:order-last max-md:mt-0 max-md:basis-full")}>{description}</p>}
          {children}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2 md:shrink-0 md:justify-end">{actions}</div>}
      </header>
    );
  }

  return (
    <header
      className={cn("relative isolate overflow-hidden rounded-3xl bg-night p-5 text-white sm:p-7 lg:p-8", className)}
      {...props}
    >
      <PagePhoto photo={photo} />
      <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between md:gap-8">
        <div className="min-w-0 max-w-[56ch]">
          <h1 className="font-airy text-display-sm">{title}</h1>
          {description && <p className="mt-2 text-subhead text-white/90">{description}</p>}
          {children}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2 md:shrink-0 md:justify-end">{actions}</div>}
      </div>
      {stats && stats.length > 0 && (
        <dl className="mt-8 grid grid-cols-2 gap-2.5 sm:mt-12 sm:flex sm:flex-wrap">
          {stats.map((stat) => (
            <div key={stat.label} className="tile-glass flex min-w-0 flex-col-reverse justify-end gap-1 rounded-2xl px-4 py-3 sm:min-w-[9.5rem]">
              <dt className="text-footnote text-white/90">{stat.label}</dt>
              <dd className="break-words text-title2 tabular-nums">{stat.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </header>
  );
};

/** Button colours for use on a photograph. */
export const ON_PHOTO = {
  solid: "bg-white text-night hover:bg-rose-100",
  ghost: "border border-white/50 bg-night/25 text-white hover:bg-white/20 hover:text-white",
} as const;
