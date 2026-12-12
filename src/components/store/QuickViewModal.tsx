"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { X, ShieldCheck, Star, Plus, Minus, ShoppingBag, ArrowUpRight } from "lucide-react";
import { useCart } from "@/components/CartContext";
import { calcDiscountPercent, calcMonthlyEmi, formatBDT, safeJsonParse } from "@/lib/format";

export function QuickViewModal() {
  const { quickViewProduct, closeQuickView, addItem } = useCart();
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (quickViewProduct) {
      const firstActive = quickViewProduct.variants.find((v) => v.isActive && v.stock > 0) || quickViewProduct.variants[0];
      setSelectedVariantId(firstActive?.id ?? null);
      setQuantity(1);
    }
  }, [quickViewProduct]);

  if (!quickViewProduct) return null;

  const p = quickViewProduct;
  const activeVariants = p.variants.filter((v) => v.isActive);
  const activeVariant = activeVariants.find((v) => v.id === selectedVariantId) || null;
  const effectivePrice = activeVariant ? activeVariant.price : p.price;
  const effectiveCompare = activeVariant ? activeVariant.compareAtPrice : p.compareAtPrice;
  const effectiveStock = activeVariant ? activeVariant.stock : p.stock;
  const discount = calcDiscountPercent(effectivePrice, effectiveCompare);
  const primaryImage =
    activeVariant?.imageUrl || p.images.find((i) => i.isPrimary)?.url || p.images[0]?.url || "/images/products/ac-gree.svg";
  const specs = safeJsonParse<Array<{ label: string; value: string }>>(p.specsJson, []).slice(0, 4);

  const handleAdd = () => {
    addItem({
      productId: p.id,
      slug: p.slug,
      name: p.name,
      brandName: p.brand.name,
      variantId: activeVariant?.id ?? null,
      variantLabel: activeVariant ? `${activeVariant.attributeName}: ${activeVariant.label}` : null,
      price: effectivePrice,
      compareAtPrice: effectiveCompare ?? null,
      imageUrl: primaryImage,
      maxStock: effectiveStock,
      quantity,
    });
    closeQuickView();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
        onClick={closeQuickView}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-2xl bg-white rounded-2xl border border-bre-border shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-4 py-3 border-b border-bre-border flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-bre-blue">
            {p.brand.name} • Quick Preview
          </span>
          <button
            type="button"
            onClick={closeQuickView}
            aria-label="Close quick view"
            className="p-1 rounded-lg hover:bg-bre-surface text-bre-muted"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-4 sm:p-6 grid sm:grid-cols-2 gap-6">
          <div className="bg-bre-surface rounded-xl border border-bre-border p-4 flex items-center justify-center aspect-[4/3]">
            <img src={primaryImage} alt={p.name} className="max-h-56 w-auto object-contain" />
          </div>

          <div className="space-y-3.5">
            <div>
              <h3 className="font-display font-bold text-lg text-bre-ink leading-snug">{p.name}</h3>
              <div className="mt-1 flex items-center gap-2 text-xs text-bre-muted">
                <span className="inline-flex items-center gap-1 text-amber-600 font-semibold">
                  <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                  {p.ratingAvg.toFixed(1)}
                </span>
                <span>({p.reviewCount} reviews)</span>
                <span>•</span>
                <span className={effectiveStock > 0 ? "text-emerald-700 font-medium" : "text-bre-red font-medium"}>
                  {effectiveStock > 0 ? `${effectiveStock} in stock` : "Out of stock"}
                </span>
              </div>
            </div>

            <div className="flex items-baseline gap-2.5">
              <span className="font-display font-bold text-2xl text-bre-ink tabular-nums">
                {formatBDT(effectivePrice)}
              </span>
              {effectiveCompare && effectiveCompare > effectivePrice && (
                <>
                  <span className="text-sm text-bre-muted line-through tabular-nums">
                    {formatBDT(effectiveCompare)}
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-red-50 text-bre-red text-[11px] font-bold">
                    {discount}% OFF
                  </span>
                </>
              )}
            </div>

            {p.emiEligible && (
              <p className="text-xs text-bre-blue font-medium">
                EMI from {formatBDT(calcMonthlyEmi(effectivePrice, p.emiMonths))}/mo ({p.emiMonths} months)
              </p>
            )}

            {/* Variations */}
            {activeVariants.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-bre-ink mb-1.5">
                  Select {activeVariants[0].attributeName}:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {activeVariants.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVariantId(v.id)}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                        selectedVariantId === v.id
                          ? "border-bre-blue bg-bre-blue text-white"
                          : "border-bre-border bg-white text-bre-ink hover:bg-bre-surface"
                      }`}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <p className="text-xs text-bre-muted leading-relaxed">{p.shortDescription}</p>

            {specs.length > 0 && (
              <div className="border border-bre-border rounded-lg divide-y divide-bre-border text-xs">
                {specs.map((s) => (
                  <div key={s.label} className="px-2.5 py-1.5 flex justify-between gap-2">
                    <span className="text-bre-muted">{s.label}</span>
                    <span className="font-medium text-bre-ink text-right">{s.value}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center gap-1.5 text-xs text-emerald-700 font-medium">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>{p.warrantyText}</span>
            </div>

            <div className="pt-2 flex items-center gap-2.5">
              <div className="inline-flex items-center border border-bre-border rounded-lg h-10">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-9 h-full flex items-center justify-center hover:bg-bre-surface"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-9 text-center text-sm font-semibold tabular-nums">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, effectiveStock), q + 1))}
                  className="w-9 h-full flex items-center justify-center hover:bg-bre-surface"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
              <button
                type="button"
                onClick={handleAdd}
                disabled={effectiveStock <= 0}
                className="flex-1 h-10 rounded-lg bg-bre-red hover:bg-bre-redHover text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:bg-gray-300"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{effectiveStock > 0 ? "Add to Cart" : "Out of Stock"}</span>
              </button>
            </div>

            <Link
              href={`/products/${p.slug}`}
              onClick={closeQuickView}
              className="inline-flex items-center gap-1 text-xs font-semibold text-bre-blue hover:underline"
            >
              <span>View full specs, video & reviews</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
