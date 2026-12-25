// Prakriva as one kolam: the four things it does sit in the four end loops of a
// single ribbon, and the one being read about has its arm in colour.

import { forwardRef } from "react";

import { Dumbbell, HeartPulse, Stethoscope, Utensils } from "@/components/ui/icons";
import { KolamRibbon, TIPS, type KolamRibbonHandle } from "@/components/ui/kolam-ribbon";
import type { Dot } from "@/lib/kolam";
import { cn } from "@/lib/utils";

import { LOOKS_AFTER } from "./landingContent";

const ICONS = [Utensils, HeartPulse, Stethoscope, Dumbbell];

/** More than the kolam's five, so it can swing without touching the edge. */
const CELLS = 5.6;
const place = ([x, y]: Dot) => ({ left: `${50 + (x / CELLS) * 100}%`, top: `${50 + (y / CELLS) * 100}%` });

interface WordKolamProps {
  share: number;
  chosen?: string;
  onPoint: (id: string | null) => void;
  onPress: (id: string) => void;
  className?: string;
}

export const WordKolam = forwardRef<KolamRibbonHandle, WordKolamProps>(function WordKolam({ share, chosen, onPoint, onPress, className }, ref) {
  return (
    <div className={cn("relative aspect-square", className)}>
      <KolamRibbon ref={ref} share={share} lit={LOOKS_AFTER.find((w) => w.id === chosen)?.tone} cells={CELLS} className="h-full w-full" />
      <ul aria-label="What Prakriva does">
        {LOOKS_AFTER.map((word, i) => {
          const Icon = ICONS[i];
          return (
            <li key={word.id}>
              <button
                type="button"
                aria-label={word.title}
                aria-pressed={word.id === chosen}
                onPointerEnter={(e) => e.pointerType === "mouse" && onPoint(word.id)}
                onPointerLeave={(e) => e.pointerType === "mouse" && onPoint(null)}
                onClick={() => onPress(word.id)}
                className="absolute grid aspect-square w-[16%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white"
                style={place(TIPS[i])}
              >
                <Icon className="h-[38%] w-[38%]" />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
});
