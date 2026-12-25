// The page round every signed-out form: the form on white, and beside it the
// landing page's ribbon, far larger than the frame, running over a photograph.
// It fills as the form does, and every key sets it swinging.

import { useRef } from "react";
import { Link } from "react-router-dom";

import { QuietFooter } from "@/components/landing/SiteFooter";
import { LanguageSwitcher } from "@/components/LanguageSelect";
import { KolamRibbon, TIPS, type KolamRibbonHandle } from "@/components/ui/kolam-ribbon";
import { Logo } from "@/components/ui/logo";
import type { PhotoName } from "@/components/ui/page-header";
import type { Dot } from "@/lib/kolam";
import { cn } from "@/lib/utils";

interface AuthShellProps {
  photo: PhotoName;
  /** How much of the form is done, 0 to 1. */
  progress: number;
  /** Said on the photograph. */
  line: string;
  detail: string;
  /** For the longer signup steps. */
  wide?: boolean;
  children: React.ReactNode;
}

/** Up and to the right, so its loops run off the frame and the words have the lower left. */
const CENTRE: Dot = [0.6, 0.36];

export const AuthShell = ({ photo, progress, line, detail, wide, children }: AuthShellProps) => {
  const kolam = useRef<KolamRibbonHandle>(null);
  const keys = useRef(0);
  return (
    <div
      className={cn(
        "grid min-h-svh grid-rows-[auto_1fr] bg-card text-foreground lg:grid-rows-1",
        wide ? "lg:grid-cols-[minmax(0,47rem)_minmax(0,1fr)]" : "lg:grid-cols-[minmax(0,42rem)_minmax(0,1fr)]",
      )}
    >
      {/* Sticky, so a long signup step scrolls beside a still picture. */}
      <aside className="relative isolate m-2.5 flex h-44 flex-col justify-end overflow-hidden rounded-[1.75rem] bg-night p-5 text-white sm:h-60 sm:p-8 lg:sticky lg:top-3 lg:order-last lg:m-3 lg:ml-0 lg:h-[calc(100svh-1.5rem)] lg:rounded-[2.5rem] lg:p-12">
        <div aria-hidden className="absolute inset-0 -z-20 bg-cover bg-center" style={{ backgroundImage: `url('/photos/${photo}.webp')` }} />
        <KolamRibbon ref={kolam} share={progress} cells={3.6} centre={CENTRE} tilt={-16} weight={0.19} className="absolute inset-0 -z-10 h-full w-full" />
        <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-3/5 bg-gradient-to-t from-night/90 via-night/55 to-transparent" />
        <p className="max-w-[16ch] text-balance text-title2 lg:text-[clamp(2.25rem,3.4vw,4.25rem)] lg:font-bold lg:leading-[0.98] lg:tracking-[-0.042em]">{line}</p>
        <p className="mt-1.5 text-subhead text-white/90 lg:mt-4 lg:text-[1.125rem]">{detail}</p>
      </aside>

      <div className="flex min-w-0 flex-col px-5 pb-4 pt-2 sm:px-9 lg:min-h-svh lg:px-12 lg:pb-7 lg:pt-7">
        <header className="-mr-2 flex items-center justify-between">
          <Link to="/" aria-label="Prakriva home" className="flex min-h-control items-center gap-2 rounded-full text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <Logo alt="" className="h-8" />
            <Logo variant="wordmark" alt="" className="h-[1.3rem]" />
          </Link>
          <LanguageSwitcher />
        </header>
        <main
          className={cn("m-auto w-full py-9", wide ? "max-w-[38rem]" : "max-w-[29rem]")}
          onInput={() => kolam.current?.pluck(...TIPS[keys.current++ % TIPS.length])}
        >
          {children}
        </main>
        <QuietFooter />
      </div>
    </div>
  );
};
