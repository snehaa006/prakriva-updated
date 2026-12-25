// Compare what different shops charge for things people commonly need at each
// stage. Prakriva holds no stock and takes no payment: every way out of here
// ends at a retailer's own product page.

import { useMemo, useState } from "react";
import { Search, X, Zap } from "@/components/ui/icons";

import { CATEGORY_ICONS } from "@/components/shop/categoryIcons";
import { FeaturedProduct, ProductCard } from "@/components/shop/ProductCard";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmptyState } from "@/components/ui/state";
import { SHOP_CATALOGUE, SHOP_CATEGORIES } from "@/data/shopCatalogue";
import { usePatientStage } from "@/hooks/usePatientStage";
import { recommendProducts, suggestedCategoryOrder } from "@/lib/shop/recommendations";
import { PRICE_CHECKED_ON, RETAILERS, RETAILER_IDS, formatPrice } from "@/lib/shop/retailers";
import { searchProducts, suggestQueries } from "@/lib/shop/search";
import { cn } from "@/lib/utils";
import type { RetailerId, ShopCategory, ShopSort } from "@/types/shop";

const ANY = "any";
const PRICE_CAPS = [500, 1000, 2000, 5000];
const SORTS: { value: ShopSort; label: string }[] = [
  { value: "relevance", label: "Most relevant" },
  { value: "price-asc", label: "Lowest price first" },
  { value: "price-desc", label: "Highest price first" },
  { value: "rating", label: "Best rated first" },
];
const checkedOn = new Date(PRICE_CHECKED_ON).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
const PILL = "h-11 w-auto shrink-0 gap-2 rounded-full border-transparent bg-card px-4 text-footnote font-semibold";
/** Where each of the four picks sits in the bento, largest first. */
const SHELF = [
  "col-span-2 md:col-span-6 xl:row-span-2",
  "col-span-1 md:col-span-2 xl:col-span-3",
  "col-span-1 md:col-span-2 xl:col-span-3",
  "col-span-2 md:col-span-2 xl:col-span-6",
];

const Shop = () => {
  const { lifeStage, trimester, tracks } = usePatientStage();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<ShopCategory | "all">("all");
  const [retailer, setRetailer] = useState<RetailerId | "all">("all");
  const [cap, setCap] = useState<number | undefined>();
  const [inStockOnly, setInStockOnly] = useState(false);
  const [quickDeliveryOnly, setQuickDeliveryOnly] = useState(false);
  const [sort, setSort] = useState<ShopSort>("relevance");

  const searching = query.trim().length > 0;
  const filtered = category !== "all" || retailer !== "all" || inStockOnly || quickDeliveryOnly || cap !== undefined;

  const results = useMemo(
    () =>
      searchProducts(SHOP_CATALOGUE, {
        query,
        sort,
        // Only breaks ties, so an unsearched shop opens on the shelves that
        // matter at this stage.
        categoryPriority: suggestedCategoryOrder({ lifeStage }),
        filters: { category, retailer, inStockOnly, quickDeliveryOnly, maxPrice: cap },
      }),
    [query, sort, lifeStage, category, retailer, inStockOnly, quickDeliveryOnly, cap],
  );
  const suggestions = useMemo(
    () => recommendProducts(SHOP_CATALOGUE, { lifeStage, trimester, tracks }, 4),
    [lifeStage, trimester, tracks],
  );
  const didYouMean = results.length === 0 && searching ? suggestQueries(SHOP_CATALOGUE, query) : [];

  const reset = () => {
    setCategory("all");
    setRetailer("all");
    setCap(undefined);
    setInStockOnly(false);
    setQuickDeliveryOnly(false);
  };

  return (
    <div className="page">
      <PageHeader
        title="Shop"
        description="See what each shop charges, then buy wherever suits you."
        className="md:items-center"
        actions={
          <div className="relative w-full md:w-96">
            <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-secondary" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Pregnancy pillow, stretch marks" aria-label="Search products" className="rounded-full border-transparent px-11" />
            {searching && (
              <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="absolute right-0 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        }
      />

      {!searching && !filtered && suggestions.length > 0 && (
        <section className="space-y-4">
          <div className="px-1">
            <h2 className="text-title2">Suggested for you</h2>
          </div>
          <div className="bento">
            {suggestions.map(({ product, reason }, index) => (
              <FeaturedProduct key={product.id} product={product} reason={reason} large={index === 0} className={SHELF[index]} />
            ))}
          </div>
        </section>
      )}

      <section className="space-y-4 pt-4">
        <div role="group" aria-label="Shelves" className="scroll-row gap-1.5">
          <Chip on={category === "all"} className={cn(category !== "all" && "bg-card")} onClick={() => setCategory("all")}>
            All
          </Chip>
          {SHOP_CATEGORIES.map(({ id, label }) => {
            const Icon = CATEGORY_ICONS[id];
            return (
              <Chip key={id} on={category === id} className={cn("whitespace-nowrap", category !== id && "bg-card")} onClick={() => setCategory(id)}>
                <Icon aria-hidden />
                {label}
              </Chip>
            );
          })}
        </div>

        <div className="flex flex-col gap-3 pt-2 xl:flex-row xl:items-center xl:justify-between">
          <h2 className="px-1 text-title2">
            {searching ? `Results for “${query.trim()}”` : "Everything in the shop"}{" "}
            <span className="whitespace-nowrap text-footnote font-normal tabular-nums text-foreground-secondary">
              {results.length} {results.length === 1 ? "item" : "items"}
            </span>
          </h2>
          <div role="group" aria-label="Filters" className="scroll-row gap-1.5">
            {filtered && (
              <Button variant="ghost" onClick={reset}>
                Reset
              </Button>
            )}
            <Chip on={quickDeliveryOnly} className={cn("whitespace-nowrap", !quickDeliveryOnly && "bg-card")} onClick={() => setQuickDeliveryOnly(!quickDeliveryOnly)}>
              <Zap aria-hidden /> Delivers in minutes
            </Chip>
            <Chip on={inStockOnly} className={cn("whitespace-nowrap", !inStockOnly && "bg-card")} onClick={() => setInStockOnly(!inStockOnly)}>
              In stock
            </Chip>
            <Select value={retailer} onValueChange={(v) => setRetailer(v as RetailerId | "all")}>
              <SelectTrigger aria-label="Filter by seller" className={PILL}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Any seller</SelectItem>
                {RETAILER_IDS.map((id) => (
                  <SelectItem key={id} value={id}>
                    {RETAILERS[id].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={cap ? String(cap) : ANY} onValueChange={(v) => setCap(v === ANY ? undefined : Number(v))}>
              <SelectTrigger aria-label="Filter by price" className={PILL}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ANY}>Any price</SelectItem>
                {PRICE_CAPS.map((price) => (
                  <SelectItem key={price} value={String(price)}>
                    Up to {formatPrice(price)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={sort} onValueChange={(v) => setSort(v as ShopSort)}>
              <SelectTrigger aria-label="Sort results" className={PILL}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SORTS.map(({ value, label }) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {results.length === 0 ? (
          <div className="rounded-3xl bg-card">
            <EmptyState
              title="Nothing matched that"
              description={filtered ? "Try fewer filters, or search for something else." : "We keep a short list, so we may not cover this yet."}
              action={
                filtered ? (
                  <Button variant="outline" onClick={reset}>
                    Clear the filters
                  </Button>
                ) : (
                  didYouMean.length > 0 && (
                    <div className="flex flex-wrap justify-center gap-1.5">
                      {didYouMean.map((suggestion) => (
                        <Chip key={suggestion} on={false} onClick={() => setQuery(suggestion)}>
                          {suggestion}
                        </Chip>
                      ))}
                    </div>
                  )
                )
              }
            />
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-stack md:grid-cols-3 xl:grid-cols-4">
            {results.map((product) => (
              <li key={product.id} className="min-w-0">
                <ProductCard product={product} />
              </li>
            ))}
          </ul>
        )}
      </section>
      <p className="max-w-prose px-1 text-footnote text-foreground-secondary">
        Prakriva doesn't sell any of it. Prices are a guide, last checked on {checkedOn}, and photos show the kind of thing rather than the exact item.
      </p>
    </div>
  );
};

export default Shop;
