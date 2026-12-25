import { Zap } from "@/components/ui/icons";

import { RETAILERS, type RetailerKind } from "@/lib/shop/retailers";
import { cn } from "@/lib/utils";
import type { RetailerId } from "@/types/shop";

/**
 * Tinted by what kind of storefront it is, not by the seller's brand colour:
 * what separates these rows is whether the thing arrives tonight or on Thursday.
 */
const KIND_TINT: Record<RetailerKind, string> = {
  "quick-commerce": "bg-tile-marigold",
  marketplace: "bg-tile-lilac",
  brand: "bg-tile-rose",
};

/** A seller's initials. We have no licence to their logos. */
export function RetailerChip({ retailer, className }: { retailer: RetailerId; className?: string }) {
  const { monogram, kind } = RETAILERS[retailer];
  return (
    <span aria-hidden className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-footnote font-bold capitalize text-foreground", KIND_TINT[kind], className)}>
      {monogram}
    </span>
  );
}

/** Why a ten-minute app can be the right answer while being the dearest one. */
export function QuickDeliveryBadge({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full bg-tile-marigold px-2.5 py-1 text-caption1 font-semibold text-foreground", className)}>
      <Zap className="h-3 w-3" aria-hidden />
      In minutes
    </span>
  );
}
