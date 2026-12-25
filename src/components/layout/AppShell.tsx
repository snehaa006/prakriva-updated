import { Suspense, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { ChevronDown, PanelLeft, Settings, User } from "@/components/ui/icons";

import Assistant from "@/components/chat/Assistant";
import { LanguageSwitcher } from "@/components/LanguageSelect";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Logo } from "@/components/ui/logo";
import { LoadingState } from "@/components/ui/state";
import { useApp } from "@/context/AppContext";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { readCache, writeCache } from "@/lib/localCache";
import { initialsOf } from "@/services/avatarService";
import { BottomNav } from "./BottomNav";
import { SideNav } from "./SideNav";
import { visibleGroups, type NavEntry, type RoleNavigation } from "./navigation";

const COLLAPSED_KEY = "sidebar-collapsed";

export interface AppShellProps {
  navigation: RoleNavigation;
  /** Which assistant answers: the one for patients or the clinical one. */
  chatMode: "patient" | "doctor";
  caption: string;
  counts?: Partial<Record<NonNullable<NavEntry["count"]>, number>>;
}

/**
 * The frame around every signed-in page, for both roles.
 *
 *   phone    brand bar on top, tab bar at the bottom
 *   tablet   a rail of icons, so the content keeps the width it needs
 *   desktop  the full sidebar, which can be folded to the rail
 *
 * The assistant opens from the foot of the sidebar or the middle of the tab bar,
 * never from a button floating over the page.
 */
export function AppShell({ navigation, chatMode, caption, counts }: AppShellProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, healthTracks } = useApp();
  const wide = useMediaQuery("(min-width: 1100px)");
  const [folded, setFolded] = useState(() => readCache<boolean>(COLLAPSED_KEY) === true);
  const [moreOpen, setMoreOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);

  const groups = visibleGroups(navigation.groups, healthTracks);
  const toggleFolded = () =>
    setFolded((current) => {
      writeCache(COLLAPSED_KEY, !current);
      return !current;
    });

  return (
    <div className="flex min-h-dvh w-full bg-background">
      <a
        href="#content"
        className="sr-only z-50 rounded-lg bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        Skip to content
      </a>

      <SideNav
        navigation={navigation}
        groups={groups}
        collapsed={!wide || folded}
        counts={counts}
        onAskClick={() => setChatOpen(true)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-1.5 bg-background/95 px-page-x md:h-[4.5rem]">
          <NavLink to={navigation.home} className="flex items-center gap-2 text-primary md:hidden">
            <Logo size="sm" alt="" />
            <Logo variant="wordmark" alt="Prakriva" className="h-[1.15rem]" />
          </NavLink>
          {wide && (
            <Button
              variant="ghost"
              size="icon"
              className="-ml-2.5"
              onClick={toggleFolded}
              aria-label={folded ? "Widen the menu" : "Fold the menu"}
            >
              <PanelLeft className="!size-[18px]" />
            </Button>
          )}

          <div className="flex-1" />

          <LanguageSwitcher />
          {user && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Your account"
                  className="press flex h-11 min-w-0 items-center gap-2.5 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:bg-card md:py-1 md:pl-1 md:pr-3.5"
                >
                  <Avatar className="h-9 w-9 shrink-0 bg-tile-rose">
                    {user.avatar && <AvatarImage src={user.avatar} alt="" />}
                    <AvatarFallback className="bg-transparent text-caption1 font-bold text-foreground">
                      {initialsOf(user.name)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="hidden min-w-0 max-w-[13rem] text-left md:block">
                    <span className="block truncate text-sm font-bold leading-tight text-foreground">{user.name}</span>
                    <span className="block truncate text-caption2 text-foreground-secondary">{caption}</span>
                  </span>
                  <ChevronDown aria-hidden className="hidden h-4 w-4 shrink-0 text-foreground-secondary md:block" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuItem onClick={() => navigate(navigation.profile)} className="gap-2.5 py-2.5">
                  <User className="h-4 w-4" /> Profile
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate(navigation.settings)} className="gap-2.5 py-2.5">
                  <Settings className="h-4 w-4" /> Settings
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </header>

        {/* Keyed on the path so a route change replays the entrance. */}
        <main
          key={pathname}
          id="content"
          tabIndex={-1}
          className="flex min-w-0 flex-1 animate-page-in flex-col overflow-x-clip px-page-x pb-[calc(var(--bottom-nav)+2rem)] outline-none md:pb-8"
        >
          <Suspense fallback={<LoadingState label="Opening the page" />}>
            <Outlet />
          </Suspense>
        </main>
      </div>

      <BottomNav
        navigation={navigation}
        groups={groups}
        counts={counts}
        moreOpen={moreOpen}
        onMoreOpenChange={setMoreOpen}
        onAskClick={() => setChatOpen(true)}
      />
      <Assistant mode={chatMode} open={chatOpen} onOpenChange={setChatOpen} />
    </div>
  );
}
