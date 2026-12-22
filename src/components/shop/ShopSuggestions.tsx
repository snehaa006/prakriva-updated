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
export function ShopSuggestions({ limit = 3 }: { limit?: number }) {
  const { lifeStage, trimester, tracks } = usePatientStage();
  const suggestions = recommendProducts(SHOP_CATALOGUE, { lifeStage, trimester, tracks }, limit);
  if (suggestions.length === 0) return null;

  return (
    <Tile title="Things you might need">
      <ul className="space-y-1">
        {suggestions.map(({ product, reason }) => {
          const low = lowestPrice(product);
          return (
            <li key={product.id}>
              <Link
                to={`/patient/shop/${product.id}`}
                className="press -mx-2 flex items-center gap-3 rounded-2xl p-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [@media(hover:hover)]:hover:bg-secondary"
              >
                <ProductImage product={product} className="aspect-square h-14 w-14 shrink-0 rounded-2xl" sizes="56px" />
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 text-footnote font-semibold">{product.title}</span>
                  <span className="block text-caption1 text-foreground-secondary">{reason}</span>
                </span>
                {low !== undefined && <span className="shrink-0 text-footnote font-bold tabular-nums">{formatPrice(low)}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
      <Link to="/patient/shop" className="inline-flex min-h-10 items-center text-footnote font-semibold underline underline-offset-4">
        Browse the shop
      </Link>
    </Tile>
  );
}
