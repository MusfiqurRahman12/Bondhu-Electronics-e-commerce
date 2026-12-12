"use client";

import React from "react";
import Link from "next/link";
import { CheckSquare, Square, Minus, Plus, Trash2, ShoppingBag, ArrowRight } from "lucide-react";
import { useCart } from "@/components/CartContext";
import { formatBDT } from "@/lib/format";

export function CartPageClient() {
  const {
    items,
    selectedItems,
    selectedCount,
    selectedSubtotal,
    updateQuantity,
    removeItem,
    toggleSelected,
    toggleSelectAll,
  } = useCart();

  const allSelected = items.length > 0 && items.every((i) => i.selected);

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-5 sm:py-8 pb-28 lg:pb-10">
      <h1 className="font-display font-bold text-xl sm:text-2xl text-bre-ink mb-4 sm:mb-6">
        Shopping Cart ({items.length})
      </h1>

      {items.length === 0 ? (
        <div className="bg-bre-surface border border-bre-border rounded-2xl p-12 text-center">
          <ShoppingBag className="w-10 h-10 text-bre-muted mx-auto mb-3" />
          <p className="font-display font-bold text-lg text-bre-ink">Your cart is empty</p>
          <p className="text-sm text-bre-muted mt-1">
            Add ACs, Refrigerators, Smart TVs, or Kitchen Appliances to get started.
          </p>
          <Link
            href="/products"
            className="mt-5 inline-flex h-10 px-6 rounded-lg bg-bre-red text-white text-xs font-semibold items-center"
          >
            Browse Appliances
          </Link>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          <div className="lg:col-span-8 min-w-0 bg-white border border-bre-border rounded-2xl overflow-hidden">
            <div className="px-4 py-3 bg-bre-surface border-b border-bre-border flex flex-wrap items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={() => toggleSelectAll(!allSelected)}
                className="inline-flex items-center gap-2 font-semibold text-bre-ink hover:text-bre-blue"
              >
                {allSelected ? (
                  <CheckSquare className="w-4 h-4 text-bre-blue" />
                ) : (
                  <Square className="w-4 h-4 text-bre-muted" />
                )}
                <span>{allSelected ? "Uncheck All" : "Include All Items"}</span>
              </button>
              <span className="text-bre-muted">
                Uncheck any item to exclude it from this checkout without removing it
              </span>
            </div>

            <div className="divide-y divide-bre-border">
              {items.map((item) => (
                <div
                  key={item.key}
                  className={`p-4 flex flex-col sm:flex-row sm:items-center gap-4 ${
                    item.selected ? "bg-white" : "bg-gray-50/70 opacity-65"
                  }`}
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => toggleSelected(item.key)}
                      aria-label={item.selected ? "Exclude from checkout" : "Include in checkout"}
                      className="shrink-0"
                    >
                      {item.selected ? (
                        <CheckSquare className="w-5 h-5 text-bre-blue" />
                      ) : (
                        <Square className="w-5 h-5 text-bre-muted" />
                      )}
                    </button>

                    <Link
                      href={item.itemType === "USED" ? `/second-hand/${item.slug}` : `/products/${item.slug}`}
                      className="w-20 h-20 rounded-xl bg-bre-surface border border-bre-border p-2 shrink-0 flex items-center justify-center"
                    >
                      <img src={item.imageUrl} alt={item.name} className="w-full h-full object-contain" />
                    </Link>

                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-[11px] font-bold uppercase text-bre-blue">{item.brandName}</p>
                        {item.itemType === "USED" && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-bold uppercase">
                            Second-Hand
                          </span>
                        )}
                      </div>
                      <Link
                        href={item.itemType === "USED" ? `/second-hand/${item.slug}` : `/products/${item.slug}`}
                        className="font-display font-semibold text-sm text-bre-ink hover:text-bre-blue line-clamp-2"
                      >
                        {item.name}
                      </Link>
                      {item.variantLabel && (
                        <p className="text-xs text-bre-muted mt-0.5">{item.variantLabel}</p>
                      )}
                      <p className="text-xs font-semibold text-bre-ink mt-1 tabular-nums">
                        Unit Price: {formatBDT(item.price)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4">
                    <div className="inline-flex items-center border border-bre-border rounded-lg overflow-hidden">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.key, item.quantity - 1)}
                        disabled={item.quantity <= 1}
                        className="w-8 h-8 flex items-center justify-center hover:bg-bre-surface disabled:opacity-40"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-9 text-center text-xs font-bold tabular-nums">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.key, item.quantity + 1)}
                        disabled={item.quantity >= item.maxStock}
                        className="w-8 h-8 flex items-center justify-center hover:bg-bre-surface disabled:opacity-40"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-right min-w-[90px]">
                      <p className="font-display font-bold text-sm text-bre-ink tabular-nums">
                        {formatBDT(item.price * item.quantity)}
                      </p>
                      <p className="text-[10px] text-bre-muted">
                        {item.selected ? "Included" : "Excluded"}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItem(item.key)}
                      className="p-1.5 text-bre-muted hover:text-bre-red"
                      aria-label="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 min-w-0 bg-bre-surface border border-bre-border rounded-2xl p-4 sm:p-5 space-y-4">
            <h2 className="font-display font-bold text-base text-bre-ink">Checkout Summary</h2>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-bre-muted">Included Items</span>
                <span className="font-semibold text-bre-ink tabular-nums">
                  {selectedItems.length} line(s) • {selectedCount} unit(s)
                </span>
              </div>
              <div className="flex justify-between text-sm pt-2 border-t border-bre-border">
                <span className="font-semibold text-bre-ink">Subtotal</span>
                <span className="font-display font-bold text-lg text-bre-ink tabular-nums">
                  {formatBDT(selectedSubtotal)}
                </span>
              </div>
            </div>

            <Link
              href={selectedItems.length > 0 ? "/checkout" : "#"}
              className={`w-full h-11 rounded-lg flex items-center justify-center gap-2 text-sm font-semibold text-white ${
                selectedItems.length > 0
                  ? "bg-bre-red hover:bg-bre-redHover"
                  : "bg-gray-300 pointer-events-none"
              }`}
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Mobile Sticky Cart Bar */}
          <div className="lg:hidden fixed bottom-14 left-0 right-0 z-30 bg-white border-t border-bre-border px-3 py-2.5 flex items-center justify-between gap-3 shadow-lg">
            <div className="min-w-0">
              <p className="text-[11px] text-bre-muted">
                Selected ({selectedCount} {selectedCount === 1 ? "unit" : "units"})
              </p>
              <p className="font-display font-extrabold text-base text-bre-ink tabular-nums">
                {formatBDT(selectedSubtotal)}
              </p>
            </div>
            <Link
              href={selectedItems.length > 0 ? "/checkout" : "#"}
              className={`h-10 px-5 rounded-lg inline-flex items-center gap-1.5 text-xs font-semibold text-white shrink-0 ${
                selectedItems.length > 0 ? "bg-bre-red" : "bg-gray-300 pointer-events-none"
              }`}
            >
              <span>Checkout</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
