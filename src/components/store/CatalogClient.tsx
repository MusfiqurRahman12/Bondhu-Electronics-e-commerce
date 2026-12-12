"use client";

import React, { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal, X, Search } from "lucide-react";
import { ProductCard } from "./ProductCard";
import type { ProductQuickViewData } from "@/components/CartContext";

interface CategoryNode {
  id: string;
  name: string;
  slug: string;
  children: Array<{ id: string; name: string; slug: string }>;
}

interface BrandItem {
  id: string;
  name: string;
  slug: string;
}

export function CatalogClient({
  initialProducts,
  categories,
  brands,
}: {
  initialProducts: ProductQuickViewData[];
  categories: CategoryNode[];
  brands: BrandItem[];
}) {
  const router = useRouter();
  const sp = useSearchParams();

  const [categorySlug, setCategorySlug] = useState(sp.get("category") || "");
  const [subcategorySlug, setSubcategorySlug] = useState(sp.get("subcategory") || "");
  const [brandSlug, setBrandSlug] = useState(sp.get("brand") || "");
  const [query, setQuery] = useState(sp.get("q") || "");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState<string>("");
  const [sort, setSort] = useState("featured");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const selectedParentCat = categories.find((c) => c.slug === categorySlug);

  const filtered = useMemo(() => {
    let list = [...initialProducts];
    if (categorySlug) {
      list = list.filter(
        (p) =>
          p.category.slug === categorySlug ||
          (p as unknown as { subcategory?: { slug: string } | null }).subcategory?.slug === categorySlug
      );
    }
    if (subcategorySlug) {
      list = list.filter(
        (p) =>
          (p as unknown as { subcategory?: { slug: string } | null }).subcategory?.slug === subcategorySlug
      );
    }
    if (brandSlug) {
      list = list.filter((p) => p.brand.slug === brandSlug);
    }
    if (query.trim()) {
      const q = query.toLowerCase().trim();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.name.toLowerCase().includes(q) ||
          p.shortDescription.toLowerCase().includes(q)
      );
    }
    if (inStockOnly) {
      list = list.filter((p) => p.stock > 0 || p.variants.some((v) => v.stock > 0));
    }
    if (maxPrice && Number(maxPrice) > 0) {
      const cap = Number(maxPrice);
      list = list.filter((p) => p.price <= cap);
    }

    if (sort === "price_asc") list.sort((a, b) => a.price - b.price);
    else if (sort === "price_desc") list.sort((a, b) => b.price - a.price);
    else if (sort === "rating") list.sort((a, b) => b.ratingAvg - a.ratingAvg);

    return list;
  }, [initialProducts, categorySlug, subcategorySlug, brandSlug, query, inStockOnly, maxPrice, sort]);

  const clearAll = () => {
    setCategorySlug("");
    setSubcategorySlug("");
    setBrandSlug("");
    setQuery("");
    setInStockOnly(false);
    setMaxPrice("");
    setSort("featured");
    router.replace("/products");
  };

  const FilterBody = (
    <div className="space-y-5">
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-bre-ink mb-2">
          Search
        </label>
        <div className="relative">
          <Search className="w-4 h-4 text-bre-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Model, brand, tonnage..."
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-bre-border text-xs focus:outline-none focus:border-bre-blue"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-bre-ink mb-2">
          Category
        </label>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => {
              setCategorySlug("");
              setSubcategorySlug("");
            }}
            className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium ${
              !categorySlug ? "bg-bre-blue text-white" : "hover:bg-bre-surface text-bre-ink"
            }`}
          >
            All Categories
          </button>
          {categories.map((c) => (
            <div key={c.id}>
              <button
                type="button"
                onClick={() => {
                  setCategorySlug(c.slug);
                  setSubcategorySlug("");
                }}
                className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium ${
                  categorySlug === c.slug ? "bg-bre-blue text-white" : "hover:bg-bre-surface text-bre-ink"
                }`}
              >
                {c.name}
              </button>
              {categorySlug === c.slug && c.children.length > 0 && (
                <div className="ml-3 mt-1 space-y-1 border-l border-bre-border pl-2">
                  {c.children.map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => setSubcategorySlug(sub.slug === subcategorySlug ? "" : sub.slug)}
                      className={`w-full text-left px-2 py-1 rounded text-[11px] ${
                        subcategorySlug === sub.slug
                          ? "bg-red-50 text-bre-red font-semibold"
                          : "text-bre-muted hover:text-bre-ink"
                      }`}
                    >
                      {sub.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-bre-ink mb-2">
          Brand
        </label>
        <div className="flex flex-wrap gap-1.5">
          {brands.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => setBrandSlug(brandSlug === b.slug ? "" : b.slug)}
              className={`px-2.5 py-1 rounded-md border text-xs font-medium ${
                brandSlug === b.slug
                  ? "border-bre-red bg-red-50 text-bre-red font-semibold"
                  : "border-bre-border bg-white text-bre-ink hover:bg-bre-surface"
              }`}
            >
              {b.name}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-bre-ink mb-2">
          Max Budget (BDT ৳)
        </label>
        <input
          type="number"
          value={maxPrice}
          onChange={(e) => setMaxPrice(e.target.value)}
          placeholder="e.g. 65000"
          className="w-full h-9 px-3 rounded-lg border border-bre-border text-xs focus:outline-none focus:border-bre-blue tabular-nums"
        />
      </div>

      <label className="flex items-center gap-2 text-xs font-medium text-bre-ink cursor-pointer">
        <input
          type="checkbox"
          checked={inStockOnly}
          onChange={(e) => setInStockOnly(e.target.checked)}
          className="rounded border-bre-border text-bre-blue focus:ring-bre-blue"
        />
        <span>In Stock Only</span>
      </label>

      <button
        type="button"
        onClick={clearAll}
        className="w-full h-9 rounded-lg border border-bre-border text-xs font-semibold text-bre-muted hover:text-bre-ink hover:bg-bre-surface"
      >
        Reset Filters
      </button>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      {/* Header & Sort bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-bre-border">
        <div>
          <h1 className="font-display font-bold text-xl sm:text-2xl text-bre-ink">
            {selectedParentCat ? selectedParentCat.name : "All Electronics & Appliances"}
          </h1>
          <p className="text-xs text-bre-muted mt-0.5">
            Showing {filtered.length} product{filtered.length === 1 ? "" : "s"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden h-9 px-3 rounded-lg border border-bre-border text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Filters</span>
          </button>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="h-9 px-3 rounded-lg border border-bre-border bg-white text-xs font-medium focus:outline-none focus:border-bre-blue"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Top Rated</option>
          </select>
        </div>
      </div>

      <div className="pt-6 grid lg:grid-cols-12 gap-6">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3">
          <div className="sticky top-20 bg-white border border-bre-border rounded-xl p-4">
            {FilterBody}
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {filtered.length === 0 ? (
            <div className="bg-bre-surface border border-bre-border rounded-xl p-10 text-center">
              <p className="font-display font-bold text-base text-bre-ink">
                No products match your selected filters
              </p>
              <p className="text-xs text-bre-muted mt-1">
                Try clearing filters or searching a different brand or appliance type.
              </p>
              <button
                type="button"
                onClick={clearAll}
                className="mt-4 h-9 px-4 rounded-lg bg-bre-red text-white text-xs font-semibold"
              >
                Show All Products
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
              {filtered.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/40" onClick={() => setMobileFiltersOpen(false)} />
          <div className="relative z-10 w-80 max-w-full bg-white h-full overflow-y-auto p-4">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-bre-border">
              <h3 className="font-display font-bold text-sm">Filter Products</h3>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="p-1 rounded-lg hover:bg-bre-surface"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {FilterBody}
          </div>
        </div>
      )}
    </div>
  );
}
