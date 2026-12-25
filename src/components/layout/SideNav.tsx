import { useLayoutEffect, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { MessageCircle } from "@/components/ui/icons";

import { Logo } from "@/components/ui/logo";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { NavEntry, NavGroup, RoleNavigation } from "./navigation";

export interface SideNavProps {
  navigation: RoleNavigation;
  groups: NavGroup[];
  /** Icons only. Forced on tablets, optional on a desktop. */
  collapsed: boolean;
  counts?: Partial<Record<NonNullable<NavEntry["count"]>, number>>;
  onAskClick: () => void;
}

function Item({
  title,
  url,
  icon: Icon,
  collapsed,
  count,
}: Pick<NavEntry, "title" | "url" | "icon"> & { collapsed: boolean; count?: number }) {
  const link = (
    <NavLink
      to={url}
      aria-label={collapsed ? title : undefined}
      className={({ isActive }) =>
        cn(
          "group relative flex h-12 items-center rounded-full text-subhead transition-colors duration-quick focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring [@media(max-height:800px)]:h-10",
          collapsed ? "w-12 justify-center [@media(max-height:800px)]:w-10" : "gap-2.5 pl-1.5 pr-3",
          isActive ? "is-active font-bold text-foreground" : "font-medium text-foreground-secondary hover:text-foreground",
        )
      }
    >
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full transition-colors duration-quick group-hover:bg-card group-[.is-active]:bg-primary group-[.is-active]:text-primary-foreground [@media(max-height:800px)]:h-8 [@media(max-height:800px)]:w-8">
        <Icon className="h-[1.3rem] w-[1.3rem]" />
      </span>
      {!collapsed && <span className="min-w-0 flex-1 truncate">{title}</span>}
      {!!count && (
        <span
          className={cn(
            "rounded-full bg-marigold text-center font-bold tabular-nums text-night",
            collapsed
              ? "absolute -right-0.5 -top-0.5 h-[18px] min-w-[18px] px-1 text-[11px] leading-[18px]"
              : "min-w-6 px-2 text-caption1 leading-6",
          )}
        >
          {count}
        </span>
      )}
    </NavLink>
  );

  if (!collapsed) return <li>{link}</li>;
  return (
    <li>
      <Tooltip>
        <TooltipTrigger asChild>{link}</TooltipTrigger>
        <TooltipContent side="right">{title}</TooltipContent>
      </Tooltip>
    </li>
  );
}

/**
 * The navigation from tablet up. It sits straight on the page, so the tiles are
 * the only panels; where you are is the one thing on it that is one.
 */
export function SideNav({ navigation, groups, collapsed, counts, onAskClick }: SideNavProps) {
  const nav = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  const [mark, setMark] = useState<{ top: number; height: number } | null>(null);

  // One highlight that glides to the page you're on, rather than one on every item.
  useLayoutEffect(() => {
    const place = () => {
      const active = nav.current?.querySelector<HTMLElement>('[aria-current="page"]');
      const next = active ? { top: active.offsetTop, height: active.offsetHeight } : null;
      setMark((was) => (was?.top === next?.top && was?.height === next?.height ? was : next));
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [pathname, groups, collapsed]);

  return (
    <aside
      className={cn(
        "sticky top-0 hidden h-dvh shrink-0 flex-col pb-4 pl-3 text-sidebar-foreground transition-[width] duration-fold ease-ios-smooth md:flex",
        collapsed ? "w-[4.75rem] items-center" : "w-[15.5rem]",
      )}
    >
      <NavLink
        to={navigation.home}
        className={cn(
          "flex shrink-0 items-center gap-2.5 rounded-xl py-6 text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
          !collapsed && "px-3.5",
        )}
      >
        <Logo alt={collapsed ? "Prakriva" : ""} className={collapsed ? "h-7" : "h-8"} />
        {!collapsed && <Logo variant="wordmark" alt="Prakriva" className="h-[1.4rem]" />}
      </NavLink>

      <nav
        ref={nav}
        aria-label="Main"
        className="relative flex min-h-0 w-full flex-1 flex-col overflow-y-auto px-1 pb-3 pt-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {mark && (
          <span
            aria-hidden
            className={cn("absolute top-0 rounded-full bg-card transition-transform duration-300 ease-ios motion-reduce:transition-none", collapsed ? "inset-x-0 mx-auto w-12 [@media(max-height:800px)]:w-10" : "inset-x-1")}
            style={{ height: mark.height, transform: `translateY(${mark.top}px)` }}
          />
        )}
        {groups.map((group, i) => (
          <div key={group.label} className={cn(collapsed && "flex flex-col items-center", i > 0 && "mt-3 border-t-2 border-foreground/[0.07] pt-3")}>
            <h2 className="sr-only">{group.label}</h2>
            <ul className="flex flex-col gap-0.5">
              {group.items.map((item) => (
                <Item
                  key={item.url}
                  {...item}
                  collapsed={collapsed}
                  count={item.count ? counts?.[item.count] : undefined}
                />
              ))}
            </ul>
          </div>
        ))}
      </nav>

      {/* Shaped like the box it opens: somewhere to type a question. */}
      <button
        type="button"
        onClick={onAskClick}
        aria-label="Ask Prakriva"
        title={collapsed ? "Ask Prakriva" : undefined}
        className={cn(
          "press group flex h-14 shrink-0 items-center rounded-full bg-card text-subhead text-foreground-secondary transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
          collapsed ? "w-14 justify-center" : "mx-1 justify-between pl-5 pr-1.5",
        )}
      >
        {!collapsed && "Ask Prakriva"}
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-tile-rose text-night transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
          <MessageCircle className="h-5 w-5" />
        </span>
      </button>
    </aside>
  );
}
