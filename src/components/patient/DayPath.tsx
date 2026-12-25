// The day as one winding path. What happens sits at each bend, in order, and the
// path is coloured in as far as the clock has got. It runs across the tile from
// edge to edge where there is room, and down the side of the list on a phone.

import type { ComponentType, SVGProps } from "react";

import { useMediaQuery } from "@/hooks/useMediaQuery";
import { clock, dayProgress, type DayItem } from "@/lib/reminders";
import { cn } from "@/lib/utils";

/** One bend, drawn in a 100 by 100 box. Neighbouring bends meet at the same slope, so the line reads as one. */
const bend = (up: boolean, down: boolean) => {
  const reach = up ? 14 : 86;
  const lead = 50 + (reach - 50) * 0.7;
  const points = [[0, 50], [16, lead], [28, reach], [50, reach], [72, reach], [84, lead], [100, 50]].map(([along, across]) => (down ? `${across} ${along}` : `${along} ${across}`));
  return `M${points[0]}C${points.slice(1, 4).join(" ")} ${points.slice(4).join(" ")}`;
};

function Bend({ up, down, share }: { up: boolean; down: boolean; share: number }) {
  const line = (className: string, clipPath?: string) => (
    <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className={cn("absolute inset-0 h-full w-full overflow-visible", className)} style={{ clipPath }}>
      <path d={bend(up, down)} fill="none" stroke="currentColor" strokeWidth={10} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
  const rest = `${(1 - share) * 100}%`;
  return (
    <>
      {line("text-secondary")}
      {share > 0 && line("text-primary", down ? `inset(-10px -10px ${share === 1 ? "-10px" : rest} -10px)` : `inset(-10px ${share === 1 ? "-10px" : rest} -10px -10px)`)}
    </>
  );
}

export function DayPath({
  items,
  now,
  nextId,
  icons,
  fills,
}: {
  items: DayItem[];
  /** Minutes after midnight. */
  now: number;
  nextId?: string;
  icons: Record<DayItem["kind"], ComponentType<SVGProps<SVGSVGElement>>>;
  fills: Record<DayItem["kind"], string>;
}) {
  const wide = useMediaQuery("(min-width: 1180px)");
  const middle = useMediaQuery("(min-width: 768px)");
  const down = !middle;
  const most = wide ? 6 : 3;
  const across = down ? 1 : Math.ceil(items.length / Math.ceil(items.length / most));
  const reached = dayProgress(items, now);

  return (
    <ol
      className={cn("-mx-card", down ? "px-card" : "grid gap-y-6")}
      style={down ? undefined : { gridTemplateColumns: `repeat(${across}, minmax(0, 1fr))` }}
    >
      {items.map((item, i) => {
        const Icon = icons[item.kind];
        const up = (down ? i : i % across) % 2 === 0;
        const share = Math.min(1, Math.max(0, reached - i + 0.5));
        const due = item.id === nextId;
        const mark = (
          <span
            className={cn(
              "absolute grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full ring-[6px] ring-card",
              down ? "h-12 w-12" : "h-16 w-16",
              due ? "bg-night text-night-foreground" : item.done ? "bg-secondary text-foreground-secondary" : fills[item.kind],
            )}
            style={down ? { left: up ? "14%" : "86%", top: "50%" } : { left: "50%", top: up ? "14%" : "86%" }}
          >
            <Icon aria-hidden className={down ? "h-5 w-5" : "h-6 w-6"} />
          </span>
        );
        const words = (
          <>
            <p className={cn("text-footnote tabular-nums", due ? "font-bold text-primary" : "text-foreground-secondary")}>
              {clock(item.at)}
              {due && ", next"}
            </p>
            <p className={cn("mt-0.5 line-clamp-3 text-headline", item.done && "text-foreground-secondary")}>{item.title}</p>
            {item.note && <p className="mt-0.5 text-footnote text-foreground-secondary">{item.note}</p>}
          </>
        );
        return down ? (
          <li key={item.id} className="grid min-h-28 grid-cols-[6.5rem_minmax(0,1fr)] gap-x-6">
            <div className="relative mx-3">
              <Bend up={up} down share={share} />
              {mark}
            </div>
            <div className="self-center py-3">{words}</div>
          </li>
        ) : (
          <li key={item.id} className="relative h-72">
            <Bend up={up} down={false} share={share} />
            {mark}
            {/* Tucked into the bend: under the top of one, over the bottom of the next. */}
            <div className={cn("absolute inset-x-[17%] text-center", up ? "top-[31%]" : "bottom-[31%]")}>{words}</div>
          </li>
        );
      })}
    </ol>
  );
}
