import { NavLink, useLocation } from "react-router-dom";
import { LayoutGrid, MessageCircle, Settings, User } from "lucide-react";

import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import type { NavEntry, NavGroup, RoleNavigation } from "./navigation";

const tabClass = (active: boolean) =>
  cn(
    "flex h-full min-w-0 flex-1 flex-col items-center justify-center gap-1 text-caption2 font-medium transition-colors duration-quick focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
    active ? "font-bold text-foreground" : "text-foreground-secondary",
  );

const iconClass = (active: boolean) =>
  cn(
    "relative flex h-8 w-12 items-center justify-center rounded-full transition-colors duration-quick",
    active && "bg-night text-night-foreground",
  );

function Tab({ title, url, icon: Icon }: RoleNavigation["tabs"][number]) {
  return (
    <NavLink to={url} className={({ isActive }) => tabClass(isActive)}>
      {({ isActive }) => (
        <>
          <span className={iconClass(isActive)}>
            <Icon className="h-5 w-5" strokeWidth={1.9} />
          </span>
          <span className="max-w-full truncate">{title}</span>
        </>
      )}
    </NavLink>
  );
}

export interface BottomNavProps {
  navigation: RoleNavigation;
  groups: NavGroup[];
  counts?: Partial<Record<NonNullable<NavEntry["count"]>, number>>;
  moreOpen: boolean;
  onMoreOpenChange: (open: boolean) => void;
  onAskClick: () => void;
}

/**
 * The phone's navigation: five tabs floating above the
 * bottom edge. Whatever isn't a tab is in "More", which opens as a sheet from the
 * same edge with every destination named and explained, so nothing is hidden
 * behind a menu icon at the far corner of the screen.
 */
export function BottomNav({ navigation, groups, counts, moreOpen, onMoreOpenChange, onAskClick }: BottomNavProps) {
  const { pathname } = useLocation();
  const tabUrls = navigation.tabs.map((tab) => tab.url);
  const rest = groups.flatMap((group) => group.items).filter((item) => !tabUrls.includes(item.url));
  const account = [
    { title: "Profile", hint: "Your details", url: navigation.profile, icon: User },
    { title: "Settings", hint: "Language, sign out", url: navigation.settings, icon: Settings },
  ];
  const inMore = [...rest, ...account].some((item) => pathname.startsWith(item.url));
  const waiting = rest.reduce((sum, item) => sum + (item.count ? counts?.[item.count] ?? 0 : 0), 0);
  const [first, second, third] = navigation.tabs;

  return (
    <>
      <nav
        aria-label="Main"
        className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-30 mx-auto max-w-md rounded-3xl bg-card shadow-lg md:hidden"
      >
        <div className="flex h-[4.25rem] items-stretch px-1.5">
          <Tab {...first} />
          <Tab {...second} />
          <button type="button" onClick={onAskClick} aria-haspopup="dialog" aria-label="Ask Prakriva" className={tabClass(false)}>
            <span className={iconClass(false)}>
              <MessageCircle className="h-5 w-5" strokeWidth={1.9} />
            </span>
            Ask
          </button>
          <Tab {...third} />
          <button
            type="button"
            onClick={() => onMoreOpenChange(true)}
            aria-haspopup="dialog"
            aria-expanded={moreOpen}
            className={tabClass(inMore)}
          >
            <span className={iconClass(inMore)}>
              <LayoutGrid className="h-5 w-5" strokeWidth={1.9} />
              {waiting > 0 && (
                <span className="absolute right-0.5 -top-1 h-4 min-w-4 rounded-full bg-marigold px-1 text-center text-[11px] font-semibold leading-4 text-night">
                  {waiting}
                </span>
              )}
            </span>
            More
          </button>
        </div>
      </nav>

      <Sheet open={moreOpen} onOpenChange={onMoreOpenChange}>
        <SheetContent
          side="bottom"
          className="max-h-[85dvh] overflow-y-auto rounded-t-3xl border-0 bg-background p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))]"
        >
          <SheetTitle className="mb-4 text-title2">Everything else</SheetTitle>
          <ul className="grid grid-cols-2 gap-2.5">
            {[...rest, ...account].map(({ title, hint, url, icon: Icon, ...item }) => {
              const count = "count" in item && item.count ? counts?.[item.count as "requests"] : undefined;
              return (
                <li key={url}>
                  <NavLink
                    to={url}
                    onClick={() => onMoreOpenChange(false)}
                    className={({ isActive }) =>
                      cn(
                        "flex h-full flex-col justify-between gap-5 rounded-2xl bg-card p-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        isActive ? "bg-night text-night-foreground" : "active:bg-secondary",
                      )
                    }
                  >
                    <span className="flex items-center justify-between">
                      <Icon className="h-5 w-5" strokeWidth={1.9} />
                      {!!count && (
                        <span className="rounded-full bg-marigold px-2 text-caption1 font-semibold text-night">{count}</span>
                      )}
                    </span>
                    <span>
                      <span className="block text-sm font-bold">{title}</span>
                      <span className="block text-caption1 opacity-75">{hint}</span>
                    </span>
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </SheetContent>
      </Sheet>
    </>
  );
}
