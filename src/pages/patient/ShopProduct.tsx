// One product, every seller's price, and the way out to whichever suits.

import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowLeft, Star } from "@/components/ui/icons";

import { PriceComparison } from "@/components/shop/PriceComparison";
import { ProductCard } from "@/components/shop/ProductCard";
import { ProductImage } from "@/components/shop/ProductImage";
import { Button } from "@/components/ui/button";
import { SHOP_CATALOGUE, categoryLabel, findProduct } from "@/data/shopCatalogue";
import { usePatientStage } from "@/hooks/usePatientStage";
import { recommendProducts } from "@/lib/shop/recommendations";
import { formatPrice } from "@/lib/shop/retailers";
import { lowestPrice } from "@/lib/shop/search";

const ShopProduct = () => {
  const { productId } = useParams<{ productId: string }>();
  const product = productId ? findProduct(productId) : undefined;
  const { lifeStage, trimester, tracks } = usePatientStage();

  // An unknown id is a stale link, not an error worth a page of its own.
  if (!product) return <Navigate to="/patient/shop" replace />;

  const low = lowestPrice(product);
  // The same rules as the suggestions, rather than a second opinion here.
  const reason = recommendProducts([product], { lifeStage, trimester, tracks })[0]?.reason;
  const related = SHOP_CATALOGUE.filter((p) => p.category === product.category && p.id !== product.id).slice(0, 4);

  return (
    <div className="page">
      <div>
        <Button asChild variant="ghost" className="-ml-2">
          <Link to="/patient/shop">
            <ArrowLeft /> Shop
          </Link>
        </Button>
      </div>

      <div className="bento">
        <ProductImage product={product} className="col-span-2 rounded-3xl md:col-span-6 xl:col-span-5 xl:aspect-auto xl:h-full" sizes="(min-width: 1180px) 34rem, 100vw" eager />
        <div className="col-span-2 flex min-w-0 flex-col justify-between gap-8 rounded-3xl bg-tile-rose p-card md:col-span-6 xl:col-span-7 xl:min-h-96 xl:p-8">
          <div>
            <p className="text-footnote">
              {product.brand}, {categoryLabel(product.category).toLowerCase()}
            </p>
            <h1 className="mt-2 text-balance text-title1 lg:text-large-title">{product.title}</h1>
            <p className="mt-3 max-w-prose text-subhead">{product.blurb}</p>
            {reason && <p className="mt-4 inline-flex rounded-full bg-white/70 px-3.5 py-1.5 text-footnote font-semibold">{reason}</p>}
          </div>
          <div className="flex flex-wrap items-end justify-between gap-4">
            {low !== undefined && (
              <p className="text-figure-sm tabular-nums">
                <span className="mr-2 text-title3 tracking-normal">from</span>
                {formatPrice(low)}
              </p>
            )}
            {product.rating !== undefined && (
              <p className="inline-flex items-center gap-1.5 text-footnote">
                <Star aria-hidden className="h-4 w-4 fill-foreground" />
                <span className="font-bold tabular-nums">{product.rating.toFixed(1)}</span>
                {product.reviewCount !== undefined && <span>from {product.reviewCount.toLocaleString("en-IN")} ratings</span>}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Full width rather than fine print: a food app should not be the reason
          someone starts a supplement alone. */}
      {product.clinicianAdvised && (
        <div className="rounded-3xl bg-tile-marigold p-card">
          <h2 className="text-headline">Check with your doctor first</h2>
          <p className="mt-1 max-w-prose text-subhead">
            A dose that suits one person can be unsafe for another, especially during pregnancy, and some supplements interact
            with prescriptions. Bring this to your next visit before you start it.
          </p>
        </div>
      )}

      <PriceComparison product={product} />

      {related.length > 0 && (
        <section className="space-y-4 pt-4">
          <h2 className="px-1 text-title2">More in {categoryLabel(product.category).toLowerCase()}</h2>
          <ul className="grid grid-cols-2 gap-stack md:grid-cols-3 xl:grid-cols-4">
            {related.map((p) => (
              <li key={p.id} className="min-w-0">
                <ProductCard product={p} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};

export default ShopProduct;
