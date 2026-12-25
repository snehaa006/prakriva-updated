import { ArrowUpRight } from "@/components/ui/icons";

import { Button } from "@/components/ui/button";
import {
  OUTBOUND_LINK_REL,
  PRICE_CHECKED_ON,
  RETAILERS,
  formatPrice,
  isQuickCommerce,
  offerDelivery,
  offerUrl,
} from "@/lib/shop/retailers";
import { cn } from "@/lib/utils";
import type { RetailerOffer, ShopProduct } from "@/types/shop";

import { RetailerChip } from "./RetailerChip";

const checkedOn = new Date(PRICE_CHECKED_ON).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

/** Cheapest first; out-of-stock listings sink below in-stock ones at any price. */
const rankOffers = (offers: RetailerOffer[]): RetailerOffer[] =>
  [...offers].sort((a, b) => Number(b.inStock) - Number(a.inStock) || a.price - b.price);

const Tag = ({ className, children }: { className: string; children: string }) => (
  <span className={cn("rounded-full px-2.5 py-0.5 text-caption1 font-semibold text-foreground", className)}>{children}</span>
);

/**
 * Every seller of one product, on the two questions that matter: what it costs
 * and when it arrives. Prices are dated and indicative, and each button names
 * the seller it opens.
 */
export function PriceComparison({ product }: { product: ShopProduct }) {
  const offers = rankOffers(product.offers);
  const inStock = offers.filter((o) => o.inStock);
  const best = inStock[0];
  // Already cheapest first, so this is the cheapest way to have it soon.
  const fastest = inStock.find(isQuickCommerce);
  const spread = inStock.length > 1 ? inStock[inStock.length - 1].price - inStock[0].price : 0;

  if (offers.length === 0) return <p className="rounded-3xl bg-card p-card text-subhead">Nobody sells this one yet.</p>;

  return (
    <section aria-labelledby="compare-heading" className="rounded-3xl bg-card p-card">
      <h2 id="compare-heading" className="text-title2">
        Compare {offers.length === 1 ? "seller" : `${offers.length} sellers`}
      </h2>
      <p className="mt-1 text-footnote text-foreground-secondary">
        {spread > 0 && (
          <>
            Choosing well saves up to <span className="font-bold tabular-nums text-foreground">{formatPrice(spread)}</span>.{" "}
          </>
        )}
        Prices checked {checkedOn}.
      </p>

      <ul className="mt-4 divide-y divide-border">
        {offers.map((offer) => {
          const retailer = RETAILERS[offer.retailer];
          const was = offer.listPrice && offer.listPrice > offer.price ? offer.listPrice : undefined;
          return (
            <li key={offer.retailer} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 py-4 md:grid-cols-[auto_minmax(0,1fr)_8rem_13rem]">
              <RetailerChip retailer={offer.retailer} />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="text-headline">{retailer.label}</span>
                  {offer === best && <Tag className="bg-tile-leaf">Lowest price</Tag>}
                  {offer === fastest && offer !== best && <Tag className="bg-tile-marigold">Fastest</Tag>}
                  {!offer.inStock && <Tag className="bg-secondary">Out of stock</Tag>}
                </div>
                <p className="text-footnote text-foreground-secondary">{offerDelivery(offer)}</p>
              </div>
              <div className="text-right">
                <p className={cn("text-title3 tabular-nums", !offer.inStock && "text-foreground-secondary")}>{formatPrice(offer.price)}</p>
                {was && (
                  <p className="text-caption1 tabular-nums text-foreground-secondary">
                    <span className="sr-only">was </span>
                    <s>{formatPrice(was)}</s>
                  </p>
                )}
              </div>
              <Button asChild variant={offer === best ? "default" : "outline"} className="col-span-3 w-full md:col-span-1">
                {/* Leaves the app: a new tab, no way back through window.opener, and
                    declared as a referral. */}
                <a
                  href={offerUrl(product, offer)}
                  target="_blank"
                  rel={OUTBOUND_LINK_REL}
                  aria-label={`View ${product.title} on ${retailer.label} (opens in a new tab)`}
                >
                  View on {retailer.label}
                  <ArrowUpRight aria-hidden />
                </a>
              </Button>
            </li>
          );
        })}
      </ul>

      <p className="mt-3 max-w-prose text-footnote text-foreground-secondary">
        Prakriva doesn't sell these products and doesn't take a cut. Prices change often, and the ten-minute apps go by
        your pin code, so trust the price on the seller's own page.
      </p>
    </section>
  );
}
