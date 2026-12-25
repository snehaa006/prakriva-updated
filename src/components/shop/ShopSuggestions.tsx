import { Link } from "react-router-dom";

import { ProductImage } from "@/components/shop/ProductImage";
import { Tile } from "@/components/ui/tile";
import { SHOP_CATALOGUE } from "@/data/shopCatalogue";
import { usePatientStage } from "@/hooks/usePatientStage";
import { recommendProducts } from "@/lib/shop/recommendations";
import { formatPrice } from "@/lib/shop/retailers";
import { lowestPrice } from "@/lib/shop/search";

/**
 * The shop's side door on the Today page. Short on purpose: each row says why
 * it is there, and none of them says to buy anything.
 */
export function ShopSuggestions({ limit = 3, className }: { limit?: number; className?: string }) {
  const { lifeStage, trimester, tracks } = usePatientStage();
  const suggestions = recommendProducts(SHOP_CATALOGUE, { lifeStage, trimester, tracks }, limit);
  if (suggestions.length === 0) return null;

  return (
    <Tile
      title="Things you might need"
      aside={
        <Link to="/patient/shop" className="inline-flex min-h-9 items-center rounded-full bg-secondary px-4 text-footnote font-semibold transition-colors hover:bg-tile-rose focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          Browse the shop
        </Link>
      }
      className={className}
    >
      <ul className="grid gap-3 md:grid-cols-3">
        {suggestions.map(({ product, reason }) => {
          const low = lowestPrice(product);
          return (
            <li key={product.id}>
              <Link
                to={`/patient/shop/${product.id}`}
                className="press flex h-full items-center gap-4 rounded-2xl bg-secondary p-2.5 pr-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [@media(hover:hover)]:hover:bg-tile-rose"
              >
                <ProductImage product={product} className="aspect-square h-24 w-24 shrink-0 rounded-xl xl:h-28 xl:w-28" sizes="112px" />
                <span className="min-w-0">
                  <span className="line-clamp-2 text-headline">{product.title}</span>
                  <span className="mt-0.5 block text-footnote text-foreground-secondary">{reason}</span>
                  {low !== undefined && <span className="mt-2 block text-title3 tabular-nums">{formatPrice(low)}</span>}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </Tile>
  );
}
