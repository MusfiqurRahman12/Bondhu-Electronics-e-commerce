"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ShoppingBag, ShieldCheck, ArrowRight, Eye } from "lucide-react";
import { useCart, type ProductQuickViewData } from "@/components/CartContext";
import { calcDiscountPercent, calcMonthlyEmi, formatBDT } from "@/lib/format";
import type { SliderConfigData } from "./HeroSlider";

export function FeaturedProductSlider({
  products,
  config,
}: {
  products: ProductQuickViewData[];
  config: SliderConfigData;
}) {
  const { addItem, openQuickView } = useCart();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const count = products.length;

  useEffect(() => {
    if (!config.autoRotate || count <= 1 || (config.pauseOnHover && paused)) return;
    const timer = setInterval(() => {
      setIndex((prev) => {
        if (prev + 1 < count) return prev + 1;
        return config.loop ? 0 : prev;
      });
    }, Math.max(1500, config.intervalMs));
    return () => clearInterval(timer);
  }, [config.autoRotate, config.intervalMs, config.loop, config.pauseOnHover, count, paused]);

  if (count === 0) return null;

  const active = products[index % count];
  const defaultVariant =
    active.variants.find((v) => v.isActive && v.stock > 0) || active.variants[0] || null;
  const price = defaultVariant ? defaultVariant.price : active.price;
  const compareAt = defaultVariant ? defaultVariant.compareAtPrice : active.compareAtPrice;
  const stock = defaultVariant ? defaultVariant.stock : active.stock;
  const discount = calcDiscountPercent(price, compareAt);
  const imageUrl =
    active.images.find((i) => i.isPrimary)?.url ||
    active.images[0]?.url ||
    "/images/products/ac-gree.svg";

  const handleAdd = () => {
    addItem({
      productId: active.id,
      slug: active.slug,
      name: active.name,
      brandName: active.brand.name,
      variantId: defaultVariant?.id ?? null,
      variantLabel: defaultVariant ? `${defaultVariant.attributeName}: ${defaultVariant.label}` : null,
      price,
      compareAtPrice: compareAt ?? null,
      imageUrl,
      maxStock: stock,
      quantity: 1,
    });
  };

  return (
    <section
      className="py-10 bg-white border-b border-bre-border"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-end justify-between gap-4 mb-5">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-bre-red">
              Featured Appliance Spotlight
            </span>
            <h2 className="font-display font-bold text-xl sm:text-2xl text-bre-ink">
              Top Picks in Mirpur Showroom
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline text-xs text-bre-muted tabular-nums">
              {index + 1} / {count}
            </span>
            <button
              type="button"
              onClick={() => setIndex((prev) => (prev - 1 + count) % count)}
              aria-label="Previous featured product"
              className="w-9 h-9 rounded-lg border border-bre-border flex items-center justify-center hover:border-bre-blue text-bre-ink"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setIndex((prev) => (prev + 1) % count)}
              aria-label="Next featured product"
              className="w-9 h-9 rounded-lg border border-bre-border flex items-center justify-center hover:border-bre-blue text-bre-ink"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main featured card */}
        <div
          style={{ transitionDuration: `${config.transitionDurationMs}ms` }}
          className="bg-bre-surface border border-bre-border rounded-2xl p-5 sm:p-8 grid md:grid-cols-12 gap-6 items-center transition-all"
        >
          <div className="md:col-span-5 bg-white border border-bre-border rounded-xl p-5 aspect-[4/3] flex items-center justify-center relative">
            <img
              src={imageUrl}
              alt={active.name}
              className="max-h-60 w-auto object-contain"
            />
            {discount > 0 && (
              <span className="absolute top-3 left-3 px-2.5 py-1 rounded bg-bre-red text-white text-xs font-bold">
                SAVE {discount}%
              </span>
            )}
          </div>

          <div className="md:col-span-7 space-y-3.5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2.5 py-0.5 rounded bg-bre-blue text-white font-semibold uppercase tracking-wider text-[10px]">
                {active.brand.name}
              </span>
              <span className="text-bre-muted">{active.category.name}</span>
              <span className="text-bre-muted">•</span>
              <span className="text-emerald-700 font-semibold">
                {stock > 0 ? `In Stock (${stock})` : "Out of Stock"}
              </span>
            </div>

            <Link
              href={`/products/${active.slug}`}
              className="block font-display font-bold text-xl sm:text-2xl text-bre-ink hover:text-bre-blue leading-snug"
            >
              {active.name}
            </Link>

            <p className="text-sm text-bre-muted leading-relaxed max-w-2xl">
              {active.shortDescription}
            </p>

            {active.variants.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {active.variants
                  .filter((v) => v.isActive)
                  .map((v) => (
                    <span
                      key={v.id}
                      className="px-2.5 py-1 rounded-md bg-white border border-bre-border text-xs font-medium text-bre-ink"
                    >
                      {v.label} — {formatBDT(v.price)}
                    </span>
                  ))}
              </div>
            )}

            <div className="flex flex-wrap items-baseline gap-3 pt-1">
              <span className="font-display font-bold text-2xl sm:text-3xl text-bre-ink tabular-nums">
                {formatBDT(price)}
              </span>
              {compareAt && compareAt > price && (
                <span className="text-base text-bre-muted line-through tabular-nums">
                  {formatBDT(compareAt)}
                </span>
              )}
              {active.emiEligible && (
                <span className="text-xs font-medium text-bre-blue">
                  EMI from {formatBDT(calcMonthlyEmi(price, active.emiMonths))}/mo
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 text-xs text-emerald-700 font-medium">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>{active.warrantyText}</span>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleAdd}
                disabled={stock <= 0}
                className="h-10 px-5 rounded-lg bg-bre-red hover:bg-bre-redHover text-white text-xs font-semibold inline-flex items-center gap-2 disabled:bg-gray-300"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Add to Cart</span>
              </button>
              <button
                type="button"
                onClick={() => openQuickView(active)}
                className="h-10 px-4 rounded-lg bg-white border border-bre-border hover:border-bre-blue text-xs font-semibold text-bre-ink inline-flex items-center gap-1.5"
              >
                <Eye className="w-4 h-4" />
                <span>Quick Preview</span>
              </button>
              <Link
                href={`/products/${active.slug}`}
                className="h-10 px-4 rounded-lg text-xs font-semibold text-bre-blue hover:underline inline-flex items-center gap-1"
              >
                <span>Full Details</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* Selector pills for featured rotation */}
        {count > 1 && (
          <div className="mt-4 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {products.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setIndex(idx)}
                className={`shrink-0 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                  idx === index
                    ? "border-bre-red bg-red-50 text-bre-red font-semibold"
                    : "border-bre-border bg-white text-bre-muted hover:text-bre-ink"
                }`}
              >
                {idx + 1}. {item.brand.name} — {item.name.split(" ").slice(0, 3).join(" ")}
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
