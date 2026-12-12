"use client";

import React from "react";
import Link from "next/link";
import { Eye, ShoppingBag, Star, ShieldCheck } from "lucide-react";
import { useCart, type ProductQuickViewData } from "@/components/CartContext";
import { calcDiscountPercent, calcMonthlyEmi, formatBDT } from "@/lib/format";

export function ProductCard({ product }: { product: ProductQuickViewData }) {
  const { addItem, openQuickView } = useCart();

  const defaultVariant =
    product.variants.find((v) => v.isActive && v.stock > 0) || product.variants[0] || null;
  const price = defaultVariant ? defaultVariant.price : product.price;
  const compareAt = defaultVariant ? defaultVariant.compareAtPrice : product.compareAtPrice;
  const stock = defaultVariant ? defaultVariant.stock : product.stock;
  const discount = calcDiscountPercent(price, compareAt);
  const imageUrl =
    product.images.find((i) => i.isPrimary)?.url ||
    product.images[0]?.url ||
    "/images/products/ac-gree.svg";

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    addItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      brandName: product.brand.name,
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
    <div className="group bg-white border border-bre-border rounded-xl overflow-hidden flex flex-col hover:border-bre-blue/50 hover:shadow-md transition-all">
      {/* Image area */}
      <div className="relative bg-bre-surface aspect-[4/3] p-4 flex items-center justify-center overflow-hidden">
        <Link href={`/products/${product.slug}`} className="w-full h-full flex items-center justify-center">
          <img
            src={imageUrl}
            alt={product.name}
            className="max-h-full w-auto object-contain group-hover:scale-[1.03] transition-transform duration-300"
          />
        </Link>

        {discount > 0 && (
          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-bre-red text-white text-[10px] font-bold tracking-wide">
            -{discount}%
          </span>
        )}

        <button
          type="button"
          onClick={() => openQuickView(product)}
          aria-label={`Quick preview ${product.name}`}
          className="absolute top-2.5 right-2.5 w-8 h-8 rounded-lg bg-white/95 border border-bre-border text-bre-ink hover:text-bre-blue flex items-center justify-center shadow-sm"
          title="Quick Preview"
        >
          <Eye className="w-4 h-4" />
        </button>
      </div>

      {/* Details */}
      <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
        <div>
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-bold uppercase tracking-wider text-bre-blue">
              {product.brand.name}
            </span>
            <span className="inline-flex items-center gap-0.5 text-bre-muted font-medium">
              <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
              {product.ratingAvg.toFixed(1)}
            </span>
          </div>

          <Link
            href={`/products/${product.slug}`}
            className="mt-1 block font-display font-semibold text-sm text-bre-ink hover:text-bre-blue line-clamp-2 leading-snug"
          >
            {product.name}
          </Link>

          {product.variants.length > 0 && (
            <p className="mt-1 text-[11px] text-bre-muted">
              {product.variants.filter((v) => v.isActive).length} options ({defaultVariant?.label})
            </p>
          )}
        </div>

        <div className="space-y-2 pt-1 border-t border-bre-border/70">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <span className="font-display font-bold text-base text-bre-ink tabular-nums">
                {formatBDT(price)}
              </span>
              {compareAt && compareAt > price && (
                <span className="ml-1.5 text-xs text-bre-muted line-through tabular-nums">
                  {formatBDT(compareAt)}
                </span>
              )}
              {product.emiEligible && (
                <p className="text-[10px] text-bre-muted tabular-nums">
                  EMI from {formatBDT(calcMonthlyEmi(price, product.emiMonths))}/mo
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1 text-[10px] text-emerald-700 font-medium truncate">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{product.warrantyText}</span>
          </div>

          <div className="grid grid-cols-[1fr_auto] gap-1.5 pt-0.5">
            <button
              type="button"
              onClick={handleQuickAdd}
              disabled={stock <= 0}
              className="h-9 rounded-lg bg-bre-ink hover:bg-bre-red text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors disabled:bg-gray-300"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>{stock > 0 ? "Add to Cart" : "Sold Out"}</span>
            </button>
            <button
              type="button"
              onClick={() => openQuickView(product)}
              className="h-9 px-2.5 rounded-lg border border-bre-border text-xs font-semibold text-bre-ink hover:bg-bre-surface"
            >
              Specs
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
