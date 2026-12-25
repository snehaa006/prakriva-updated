import { Link } from "react-router-dom";
import { Star } from "@/components/ui/icons";

import { categoryLabel } from "@/data/shopCatalogue";
import { bestOffer, hasQuickDelivery, lowestPrice } from "@/lib/shop/search";
import { RETAILERS, formatPrice } from "@/lib/shop/retailers";
import { cn } from "@/lib/utils";
import type { ShopProduct } from "@/types/shop";

import { ProductImage } from "./ProductImage";
import { QuickDeliveryBadge } from "./RetailerChip";

const FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";
const ZOOM = "transition-transform duration-sweep ease-ios-smooth [@media(hover:hover)]:group-hover:scale-[1.03]";

/** "4 sellers, lowest at Amazon" */
const sellersLine = (product: ShopProduct) => {
  const count = product.offers.length;
  const best = bestOffer(product);
  const sellers = count === 1 ? "1 seller" : `${count} sellers`;
  if (!product.offers.some((offer) => offer.inStock)) return `${sellers}, out of stock`;
  return best ? `${sellers}, lowest at ${RETAILERS[best.retailer].label}` : sellers;
};

/**
 * One item on the shelf. It opens the comparison rather than a retailer, so
 * every seller's price is seen before anyone leaves the app.
 */
export function ProductCard({ product }: { product: ShopProduct }) {
  const low = lowestPrice(product);
  return (
    <Link to={`/patient/shop/${product.id}`} className={cn("press group flex h-full min-w-0 flex-col overflow-hidden rounded-3xl bg-card text-left", FOCUS)}>
      <div className="relative">
        <ProductImage product={product} imgClassName={ZOOM} sizes="(min-width: 1180px) 18rem, (min-width: 768px) 30vw, 45vw" />
        {hasQuickDelivery(product) && <QuickDeliveryBadge className="absolute bottom-2 left-2" />}
      </div>
      <div className="flex flex-1 flex-col p-4 md:p-5">
        <h3 className="line-clamp-3 text-subhead font-semibold md:line-clamp-2">{product.title}</h3>
        <p className="mt-1 text-footnote text-foreground-secondary">{product.clinicianAdvised ? "Ask your doctor first" : categoryLabel(product.category)}</p>
        <div className="mt-auto flex flex-wrap items-baseline justify-between gap-x-3 pt-4">
          <span className="text-title3 tabular-nums">{low !== undefined ? formatPrice(low) : "No price"}</span>
          {product.rating !== undefined && (
            <span className="inline-flex items-center gap-1 text-footnote tabular-nums">
              <Star aria-hidden className="h-3.5 w-3.5 fill-marigold text-marigold" />
              {product.rating.toFixed(1)}
              <span className="sr-only"> out of 5</span>
            </span>
          )}
        </div>
        <p className="text-footnote text-foreground-secondary">{sellersLine(product)}</p>
      </div>
    </Link>
  );
}

/** An item picked for this person: the photograph fills the tile and says why it's here. */
export function FeaturedProduct({ product, reason, large = false, className }: { product: ShopProduct; reason: string; large?: boolean; className?: string }) {
  const low = lowestPrice(product);
  return (
    <Link
      to={`/patient/shop/${product.id}`}
      className={cn("press group relative isolate flex min-h-52 min-w-0 flex-col justify-end overflow-hidden rounded-3xl bg-night p-4 text-white md:p-5", large && "min-h-80 lg:p-7", FOCUS, className)}
    >
      <ProductImage product={product} className="absolute inset-0 -z-10 aspect-auto h-full" imgClassName={ZOOM} sizes={large ? "(min-width: 1180px) 40rem, 100vw" : "(min-width: 1180px) 20rem, 50vw"} />
      <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-night/90 via-night/45 via-45% to-night/5" />
      <h3 className={cn(large ? "max-w-[18ch] font-airy text-display-sm" : "line-clamp-3 text-headline")}>{product.title}</h3>
      <p className="mt-1.5 text-footnote text-white/90">{reason}</p>
      {low !== undefined && <p className="mt-1 text-footnote font-bold tabular-nums">From {formatPrice(low)}</p>}
    </Link>
  );
}
