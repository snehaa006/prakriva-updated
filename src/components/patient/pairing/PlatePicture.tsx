import { X } from "@/components/ui/icons";

import type { Finding, PlateFood } from "@/lib/foodPairing";

const R = 31;
/** Where each food sits, evenly round the plate from the top. */
const seat = (index: number, count: number) => {
  const angle = (index / Math.max(count, 2)) * Math.PI * 2 - Math.PI / 2;
  return { x: 50 + R * Math.cos(angle), y: 50 + R * Math.sin(angle) };
};
const TONES = ["bg-tile-rose", "bg-tile-marigold", "bg-tile-lilac", "bg-tile-leaf", "bg-white"];

/**
 * The plate itself. Foods that help each other are joined by a solid green
 * line, foods that clash by a dashed amber one. The findings beside it say the
 * same in words, so the lines are hidden from screen readers.
 */
export function PlatePicture({
  foods,
  findings,
  onRemove,
}: {
  foods: PlateFood[];
  findings: Finding[];
  onRemove: (id: string) => void;
}) {
  const at = new Map(foods.map((food, index) => [food.name, seat(index, foods.length)]));
  // One line per pair; a clash wins over a help between the same two foods.
  const lines = new Map<string, { from: string; to: string; kind: Finding["kind"] }>();
  for (const { pairs, kind } of findings)
    for (const [from, to] of pairs) if (!lines.has(`${from}|${to}`)) lines.set(`${from}|${to}`, { from, to, kind });

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[23rem]">
      <div aria-hidden className="absolute inset-0 rounded-full bg-white/95 shadow-[inset_0_0_0_1.25rem_rgb(255_255_255),inset_0_0_0_calc(1.25rem+1.5px)_hsl(var(--border))]" />
      <svg aria-hidden viewBox="0 0 100 100" className="absolute inset-0 h-full w-full">
        {[...lines.values()].map(({ from, to, kind }) => {
          const a = at.get(from);
          const b = at.get(to);
          return (
            a &&
            b && (
              <line
                key={`${from}${to}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                strokeWidth={kind === "clashes" ? 1.4 : 1.1}
                strokeLinecap="round"
                strokeDasharray={kind === "clashes" ? "0.1 3" : undefined}
                stroke={kind === "clashes" ? "hsl(var(--mark-clash))" : "hsl(var(--mark-good))"}
              />
            )
          );
        })}
      </svg>
      {foods.length === 0 ? (
        <p className="absolute inset-0 flex items-center justify-center px-16 text-center text-subhead text-foreground-secondary">
          Your plate is empty. Add two or more foods.
        </p>
      ) : (
        <ul aria-label="On your plate">
          {foods.map((food, index) => {
            const { x, y } = seat(index, foods.length);
            return (
              <li key={food.id} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${x}%`, top: `${y}%` }}>
                <button
                  type="button"
                  onClick={() => onRemove(food.id)}
                  aria-label={`Take ${food.name} off the plate`}
                  className={`press group relative flex h-[5.25rem] w-[5.25rem] items-center justify-center rounded-full p-2 text-center text-caption1 font-semibold leading-tight text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-24 sm:w-24 ${TONES[index % TONES.length]} ${index % TONES.length === 4 ? "ring-2 ring-inset ring-border" : ""}`}
                >
                  <span className="line-clamp-3">{food.name}</span>
                  <span className="absolute -right-0.5 -top-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-night text-white">
                    <X aria-hidden className="h-3.5 w-3.5" />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
