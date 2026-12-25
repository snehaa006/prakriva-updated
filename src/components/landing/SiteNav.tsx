// The landing page's bar. Over the hero it is only words on the photograph; once
// the page has covered the hero it turns solid and marks the section on screen.

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { LanguageSwitcher } from "@/components/LanguageSelect";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import { ON_PHOTO } from "@/components/ui/page-header";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const HEIGHT = 72;

/** Whether the bar has left the hero, and which section is under it. */
function usePlace(ids: readonly string[]) {
  const [place, setPlace] = useState<{ solid: boolean; at?: string }>({ solid: false });
  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const tops = ids.map((id) => ({ id, top: document.getElementById(id)?.getBoundingClientRect().top ?? Infinity }));
      // The hero stays put behind the page on a wide screen. On a narrow one it scrolls away under the bar.
      const held = window.innerWidth >= 1024;
      const solid = window.scrollY > 8 && (!held || Math.min(...tops.map((t) => t.top)) < HEIGHT);
      const passed = tops.filter((t) => t.top < window.innerHeight * 0.4).sort((a, b) => b.top - a.top)[0];
      const at = solid ? passed?.id : undefined;
      setPlace((was) => (was.solid === solid && was.at === at ? was : { solid, at }));
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(read);
    };
    read();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [ids]);
  return place;
}

export function SiteNav({ sections, ids }: { sections: readonly { id: string; label: string }[]; ids: readonly string[] }) {
  const { solid, at } = usePlace(ids);
  const [menu, setMenu] = useState(false);
  // The sheet holds the page still while it is open, so shut it first and then move.
  const goTo = (id: string) => {
    setMenu(false);
    window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView();
      window.history.replaceState(window.history.state, "", `#${id}`);
    }, 250);
  };
  return (
    <header className={cn("fixed inset-x-0 top-0 z-40 transition-colors duration-300", solid ? "bg-background/95 text-foreground backdrop-blur-md" : "text-white")}>
      <nav aria-label="Main" className={cn("mx-auto flex w-full max-w-[120rem] items-center px-page-x transition-[height] duration-300 sm:px-8 lg:px-12", solid ? "h-[4.5rem]" : "h-20 lg:h-24")}>
        <Link
          to="/"
          aria-label="Prakriva home"
          className={cn("flex shrink-0 items-center gap-2.5 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current", solid && "text-primary")}
        >
          <Logo alt="" className="h-8" />
          <Logo variant="wordmark" alt="" className="h-[1.35rem]" />
        </Link>
        <ul className="ml-auto mr-6 hidden items-center gap-8 xl:flex 2xl:gap-10">
          {sections.map(({ id, label }) => (
            <li key={id}>
              <a
                href={`#${id}`}
                aria-current={at === id ? "location" : undefined}
                className={cn(
                  "relative whitespace-nowrap rounded-md py-2 text-[1rem] font-medium transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current",
                  "after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:origin-left after:rounded-full after:bg-current after:transition-transform after:duration-300 hover:after:scale-x-100",
                  at === id ? "after:scale-x-100 after:bg-primary" : "after:scale-x-0",
                  solid && at !== id && "opacity-75 hover:opacity-100",
                )}
              >
                {label}
              </a>
            </li>
          ))}
        </ul>
        <div className="ml-auto flex shrink-0 items-center gap-1 xl:ml-0">
          <LanguageSwitcher className={cn("hidden md:inline-flex", !solid && "text-white hover:bg-white/15 hover:text-white")} />
          <Button asChild variant="ghost" className={cn("text-[1rem]", solid && "max-sm:hidden", !solid && "text-white hover:bg-white/15 hover:text-white")}>
            <Link to="/auth/patient">Sign in</Link>
          </Button>
          <Button asChild className={cn("ml-2", !solid && "hidden sm:inline-flex", !solid && ON_PHOTO.solid)}>
            <Link to="/auth/patient?mode=signup">Start your plan</Link>
          </Button>
          <Button variant="ghost" size="icon" aria-label="Menu" aria-haspopup="dialog" className={cn("-mr-2 xl:hidden", !solid && "text-white hover:bg-white/15 hover:text-white")} onClick={() => setMenu(true)}>
            <svg aria-hidden viewBox="0 0 24 24" className="!h-6 !w-6" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round">
              <path d="M4 8.5h16M4 15.5h16" />
            </svg>
          </Button>
        </div>
      </nav>

      <Sheet open={menu} onOpenChange={setMenu}>
        <SheetContent side="bottom" className="rounded-t-3xl border-0 bg-background p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between pr-10">
            <SheetTitle className="text-title2">Menu</SheetTitle>
            <LanguageSwitcher named />
          </div>
          <ul className="mt-3 divide-y divide-border">
            {sections.map(({ id, label }) => (
              <li key={id}>
                <a href={`#${id}`} onClick={(event) => { event.preventDefault(); goTo(id); }} className="flex min-h-14 items-center rounded-lg text-title3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  {label}
                </a>
              </li>
            ))}
          </ul>
          <div className="mt-5 grid grid-cols-2 gap-2.5">
            <Button asChild size="lg" variant="secondary" className="bg-card">
              <Link to="/auth/patient">Sign in</Link>
            </Button>
            <Button asChild size="lg">
              <Link to="/auth/patient?mode=signup">Start your plan</Link>
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </header>
  );
}
