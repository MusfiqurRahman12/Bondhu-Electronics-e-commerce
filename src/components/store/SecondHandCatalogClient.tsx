"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Phone, PlusCircle, Search, ShoppingBag, Clock, Tag } from "lucide-react";
import { useCart } from "@/components/CartContext";
import { formatBDT } from "@/lib/format";

export interface UsedListingItem {
  id: string;
  productName: string;
  slug: string;
  modelName: string;
  conditionGrade: string;
  conditionDescription: string;
  askingPrice: number;
  isNegotiable: boolean;
  stock: number;
  sellerName: string;
  sellerPhone: string;
  expiresAt: string | null;
  category: { id: string; name: string; slug: string };
  images: Array<{ id: string; url: string; sortOrder: number }>;
}

function getDaysLeft(expiresAt: string | null): number | null {
  if (!expiresAt) return null;
  const diff = new Date(expiresAt).getTime() - Date.now();
  if (diff <= 0) return 0;
  return Math.ceil(diff / 86_400_000);
}

export function SecondHandCatalogClient({
  initialItems,
  categories,
}: {
  initialItems: UsedListingItem[];
  categories: Array<{ id: string; name: string; slug: string }>;
}) {
  const { addItem } = useCart();
  const [categorySlug, setCategorySlug] = useState("");
  const [query, setQuery] = useState("");
  const [onlyNegotiable, setOnlyNegotiable] = useState(false);
  const [sort, setSort] = useState<"newest" | "price_asc" | "price_desc">("newest");

  const filtered = useMemo(() => {
    let list = [...initialItems];
    if (categorySlug) {
      list = list.filter((i) => i.category.slug === categorySlug);
    }
    if (onlyNegotiable) {
      list = list.filter((i) => i.isNegotiable);
    }
    if (query.trim()) {
      const q = query.toLowerCase().trim();
      list = list.filter(
        (i) =>
          i.productName.toLowerCase().includes(q) ||
          i.modelName.toLowerCase().includes(q) ||
          i.conditionDescription.toLowerCase().includes(q)
      );
    }
    if (sort === "price_asc") list.sort((a, b) => a.askingPrice - b.askingPrice);
    else if (sort === "price_desc") list.sort((a, b) => b.askingPrice - a.askingPrice);
    return list;
  }, [initialItems, categorySlug, onlyNegotiable, query, sort]);

  const handleAddUsed = (item: UsedListingItem) => {
    addItem({
      itemType: "USED",
      productId: item.id,
      usedProductId: item.id,
      slug: item.slug,
      name: item.productName,
      brandName: "Second-Hand",
      variantId: null,
      variantLabel: `Model: ${item.modelName} • ${item.conditionGrade}`,
      price: item.askingPrice,
      compareAtPrice: null,
      imageUrl: item.images[0]?.url || "/images/products/ac-gree.svg",
      maxStock: item.stock,
      quantity: 1,
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Top Banner */}
      <div className="bg-bre-surface border border-bre-border rounded-2xl p-5 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <span className="inline-flex items-center px-2.5 py-0.5 rounded bg-bre-blue text-white text-[10px] font-bold uppercase tracking-wider">
            BRE Verified Second-Hand Market
          </span>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-bre-ink">
            Second-Hand & Pre-Owned Electronics
          </h1>
          <p className="text-xs sm:text-sm text-bre-muted max-w-2xl">
            Buy tested used ACs, Refrigerators, Smart TVs & Washers at second-hand pricing—or upload your own used appliance in under 60 seconds. Cash on Delivery available with 10%–50% advance.
          </p>
        </div>
        <Link
          href="/second-hand/sell"
          className="h-11 px-5 rounded-lg bg-bre-red hover:bg-bre-redHover text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Sell Your Used Product</span>
        </Link>
      </div>

      {/* Filters Bar */}
      <div className="bg-white border border-bre-border rounded-xl p-3.5 space-y-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-bre-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search model, product name, condition..."
              className="w-full h-10 pl-9 pr-3 rounded-lg border border-bre-border text-sm focus:outline-none focus:border-bre-blue"
            />
          </div>

          <label className="inline-flex items-center gap-2 h-10 px-3 rounded-lg border border-bre-border text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={onlyNegotiable}
              onChange={(e) => setOnlyNegotiable(e.target.checked)}
            />
            <span>Negotiable Only</span>
          </label>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as "newest" | "price_asc" | "price_desc")}
            className="h-10 px-3 rounded-lg border border-bre-border bg-white text-xs font-semibold"
          >
            <option value="newest">Newest Listed</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => setCategorySlug("")}
            className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold border ${
              !categorySlug
                ? "bg-bre-blue text-white border-bre-blue"
                : "bg-bre-surface text-bre-ink border-bre-border"
            }`}
          >
            All ({initialItems.length})
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategorySlug(c.slug === categorySlug ? "" : c.slug)}
              className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                categorySlug === c.slug
                  ? "bg-bre-blue text-white border-bre-blue"
                  : "bg-bre-surface text-bre-ink border-bre-border"
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>

      {/* Product Grid */}
      {filtered.length === 0 ? (
        <div className="bg-bre-surface border border-bre-border rounded-2xl p-10 text-center space-y-3">
          <p className="font-display font-bold text-base text-bre-ink">
            No matching second-hand items right now
          </p>
          <p className="text-xs text-bre-muted">
            Have an appliance to sell? Post it directly to our live inventory.
          </p>
          <Link
            href="/second-hand/sell"
            className="inline-flex h-10 px-5 rounded-lg bg-bre-red text-white text-xs font-semibold items-center"
          >
            Upload Used Product
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => {
            const daysLeft = getDaysLeft(item.expiresAt);
            const img = item.images[0]?.url || "/images/products/ac-gree.svg";
            return (
              <div
                key={item.id}
                className="bg-white border border-bre-border rounded-xl overflow-hidden flex flex-col hover:border-bre-blue/60 hover:shadow-md transition-all"
              >
                <Link
                  href={`/second-hand/${item.slug}`}
                  className="relative bg-bre-surface aspect-[4/3] p-4 flex items-center justify-center overflow-hidden"
                >
                  <img src={img} alt={item.productName} className="max-h-full w-auto object-contain" />
                  <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-bre-ink text-white text-[10px] font-bold">
                    {item.conditionGrade}
                  </span>
                  <span
                    className={`absolute top-2.5 right-2.5 px-2 py-0.5 rounded text-[10px] font-bold ${
                      item.isNegotiable
                        ? "bg-emerald-600 text-white"
                        : "bg-white border border-bre-border text-bre-ink"
                    }`}
                  >
                    {item.isNegotiable ? "Negotiable" : "Fixed Price"}
                  </span>
                  {item.images.length > 1 && (
                    <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded bg-black/65 text-white text-[10px] font-semibold">
                      {item.images.length} photos
                    </span>
                  )}
                </Link>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-bold uppercase tracking-wider text-bre-blue">
                        {item.category.name}
                      </span>
                      {daysLeft !== null && (
                        <span className="inline-flex items-center gap-1 text-bre-muted font-medium">
                          <Clock className="w-3 h-3" /> {daysLeft}d left
                        </span>
                      )}
                    </div>

                    <Link
                      href={`/second-hand/${item.slug}`}
                      className="block font-display font-bold text-sm text-bre-ink hover:text-bre-blue leading-snug"
                    >
                      {item.productName}
                    </Link>

                    <p className="text-[11px] font-mono text-bre-muted flex items-center gap-1">
                      <Tag className="w-3 h-3" /> Model: {item.modelName}
                    </p>

                    <p className="text-xs text-bre-muted line-clamp-2 leading-relaxed">
                      {item.conditionDescription}
                    </p>
                  </div>

                  <div className="space-y-2.5 pt-2 border-t border-bre-border">
                    <div className="flex items-baseline justify-between">
                      <div>
                        <span className="text-[10px] uppercase tracking-wider text-bre-muted block">
                          Asking Price
                        </span>
                        <span className="font-display font-bold text-lg text-bre-red tabular-nums">
                          {formatBDT(item.askingPrice)}
                        </span>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
                        {item.stock} available
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-bre-muted">
                      <span className="truncate">Seller: {item.sellerName}</span>
                      <a
                        href={`tel:${item.sellerPhone.replace(/[^0-9+]/g, "")}`}
                        className="inline-flex items-center gap-1 font-semibold text-bre-blue hover:underline shrink-0"
                      >
                        <Phone className="w-3 h-3" /> {item.sellerPhone}
                      </a>
                    </div>

                    <div className="grid grid-cols-[1fr_auto] gap-2">
                      <button
                        type="button"
                        onClick={() => handleAddUsed(item)}
                        disabled={item.stock <= 0}
                        className="h-9 rounded-lg bg-bre-ink hover:bg-bre-red text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors disabled:bg-gray-300"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>Add to Cart</span>
                      </button>
                      <Link
                        href={`/second-hand/${item.slug}`}
                        className="h-9 px-3 rounded-lg border border-bre-border text-xs font-semibold text-bre-ink hover:bg-bre-surface inline-flex items-center"
                      >
                        Details
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
