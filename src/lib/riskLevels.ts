// Presentation for the screening risk levels, shared by the patient and doctor
// views. Kept out of the component files so the styles can be imported without
// dragging a component along.

import { RiskLevel } from "@/types/diseaseDetection";

/**
 * Risk is the one place in the app where colour has to work hardest, so the
 * three levels escalate in *intensity* as well as hue: the palette's leaf, then
 * its marigold, then a solid red that appears nowhere else. That ordering
 * survives being read quickly or printed in greyscale.
 *
 * Every consumer renders `label` alongside the colour, so the level is always
 * stated in words too — colour is reinforcement, never the only carrier.
 */
export const RISK_STYLES: Record<
  RiskLevel,
  { badge: string; bar: string; label: string }
> = {
  low: {
    badge: "bg-tile-leaf text-foreground border-transparent",
    bar: "bg-[hsl(var(--mark-leaf))]",
    label: "Low risk",
  },
  moderate: {
    badge: "bg-tile-marigold text-foreground border-transparent",
    bar: "bg-[hsl(var(--mark-marigold))]",
    label: "Moderate risk",
  },
  // High risk is the one state that must never be mistaken for the one below
  // it, so it is the only *filled* badge — tint-vs-tint is too subtle once
  // every level lives in the same hue family.
  high: {
    badge: "bg-red-700 text-white border-transparent",
    bar: "bg-red-700",
    label: "High risk",
  },
};
