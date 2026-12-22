import { NavLink } from "react-router-dom";
import { MessageCircle } from "lucide-react";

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
          "relative flex h-11 items-center gap-3 rounded-full text-subhead transition-colors duration-quick focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring [@media(max-height:740px)]:h-9",
          collapsed ? "w-11 justify-center" : "px-4",
          isActive
            ? "bg-sidebar-primary font-semibold text-sidebar-primary-foreground"
            : "font-medium text-foreground-secondary hover:bg-sidebar-accent hover:text-foreground",
        )
      }
    >
      <Icon className="h-5 w-5 shrink-0" strokeWidth={1.8} />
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

/** The navigation from tablet up: a light panel floating beside the tiles. */
export function SideNav({ navigation, groups, collapsed, counts, onAskClick }: SideNavProps) {
  return (
    <aside
      className={cn(
        "sticky top-4 my-4 ml-4 hidden h-[calc(100dvh-2rem)] shrink-0 flex-col rounded-3xl bg-sidebar text-sidebar-foreground transition-[width] duration-fold ease-ios-smooth md:flex",
        collapsed ? "w-[4.5rem] items-center" : "w-[15rem]",
      )}
    >
      <NavLink
        to={navigation.home}
        className={cn(
          "flex shrink-0 items-center gap-2.5 rounded-xl py-6 text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
          !collapsed && "px-6",
        )}
      >
        <Logo alt={collapsed ? "Prakriva" : ""} className={collapsed ? "h-7" : "h-8"} />
        {!collapsed && <Logo variant="wordmark" alt="Prakriva" className="h-[1.4rem]" />}
      </NavLink>

      <nav
        aria-label="Main"
        className="flex min-h-0 w-full flex-1 flex-col gap-4 overflow-y-auto px-3 pb-3 pt-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {groups.map((group) => (
          <div key={group.label} className={cn(collapsed && "flex flex-col items-center")}>
            <p className={collapsed ? "sr-only" : "px-4 pb-1 text-caption1 font-medium text-foreground-tertiary"}>
              {group.label}
            </p>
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

      <button
        type="button"
        onClick={onAskClick}
        aria-label="Ask Prakriva"
        title={collapsed ? "Ask Prakriva" : undefined}
        className={cn(
          "press m-3 flex h-12 shrink-0 items-center rounded-full bg-secondary text-sm font-bold transition-colors hover:bg-tile-rose focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
          collapsed ? "w-12 justify-center self-center" : "gap-3 px-4",
        )}
      >
        <MessageCircle className="h-5 w-5 shrink-0" strokeWidth={1.9} />
        {!collapsed && "Ask Prakriva"}
      </button>
    </aside>
  );
}
