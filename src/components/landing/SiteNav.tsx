// The landing page's bar. Over the hero it is only words on the photograph; once
// the page has covered the hero it turns solid and marks the section on screen.

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { LanguageSwitcher } from "@/components/LanguageSelect";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import { ON_PHOTO } from "@/components/ui/page-header";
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
          <Button asChild variant="ghost" className={cn("text-[1rem]", !solid && "text-white hover:bg-white/15 hover:text-white")}>
            <Link to="/auth/patient">Sign in</Link>
          </Button>
          <Button asChild className={cn("ml-2 hidden sm:inline-flex", !solid && ON_PHOTO.solid)}>
            <Link to="/auth/patient?mode=signup">Start your plan</Link>
          </Button>
        </div>
      </nav>
    </header>
  );
}
