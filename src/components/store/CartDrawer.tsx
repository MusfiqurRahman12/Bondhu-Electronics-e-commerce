"use client";

import React from "react";
import Link from "next/link";
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight, CheckSquare, Square } from "lucide-react";
import { useCart } from "@/components/CartContext";
import { formatBDT } from "@/lib/format";

export function CartDrawer() {
  const {
    items,
    selectedItems,
    selectedCount,
    selectedSubtotal,
    isDrawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
    toggleSelected,
    toggleSelectAll,
  } = useCart();

  if (!isDrawerOpen) return null;

  const allSelected = items.length > 0 && items.every((i) => i.selected);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
        onClick={closeDrawer}
        aria-hidden="true"
      />

      <aside className="relative z-10 w-full max-w-md bg-white h-full flex flex-col shadow-2xl border-l border-bre-border">
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-bre-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-bre-blue" />
            <h2 className="font-display font-bold text-base text-bre-ink">
              Shopping Cart ({items.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close cart"
            className="p-1.5 rounded-lg hover:bg-bre-surface text-bre-muted hover:text-bre-ink"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Select / Exclude toolbar */}
        {items.length > 0 && (
          <div className="px-4 py-2.5 bg-bre-surface border-b border-bre-border flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={() => toggleSelectAll(!allSelected)}
              className="inline-flex items-center gap-1.5 font-semibold text-bre-ink hover:text-bre-blue"
            >
              {allSelected ? (
                <CheckSquare className="w-4 h-4 text-bre-blue" />
              ) : (
                <Square className="w-4 h-4 text-bre-muted" />
              )}
              <span>{allSelected ? "Uncheck All" : "Include All Items"}</span>
            </button>
            <span className="text-bre-muted">
              {selectedItems.length} of {items.length} included for checkout
            </span>
          </div>
        )}

        {/* Line items */}
        <div className="flex-1 overflow-y-auto divide-y divide-bre-border px-4">
          {items.length === 0 ? (
            <div className="py-16 text-center">
              <div className="w-12 h-12 rounded-full bg-bre-surface mx-auto flex items-center justify-center text-bre-muted mb-3">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <p className="font-display font-semibold text-bre-ink">Your cart is empty</p>
              <p className="text-xs text-bre-muted mt-1">
                Browse ACs, Refrigerators, Smart TVs, and Home Appliances.
              </p>
              <Link
                href="/products"
                onClick={closeDrawer}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-bre-red text-white text-xs font-semibold hover:bg-bre-redHover"
              >
                Explore Products
              </Link>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.key}
                className={`py-3.5 flex gap-3 transition-opacity ${
                  item.selected ? "opacity-100" : "opacity-55"
                }`}
              >
                {/* Include / Exclude checkbox */}
                <button
                  type="button"
                  onClick={() => toggleSelected(item.key)}
                  aria-label={item.selected ? "Exclude from checkout" : "Include in checkout"}
                  className="pt-1 shrink-0 text-bre-blue"
                  title={item.selected ? "Included in checkout (click to exclude)" : "Excluded from checkout (click to include)"}
                >
                  {item.selected ? (
                    <CheckSquare className="w-4 h-4 text-bre-blue" />
                  ) : (
                    <Square className="w-4 h-4 text-bre-muted" />
                  )}
                </button>

                <Link
                  href={item.itemType === "USED" ? `/second-hand/${item.slug}` : `/products/${item.slug}`}
                  onClick={closeDrawer}
                  className="w-16 h-16 rounded-lg bg-bre-surface border border-bre-border p-1.5 shrink-0 flex items-center justify-center"
                >
                  <img src={item.imageUrl} alt={item.name} className="w-full h-full object-contain" />
                </Link>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={item.itemType === "USED" ? `/second-hand/${item.slug}` : `/products/${item.slug}`}
                      onClick={closeDrawer}
                      className="text-xs font-semibold text-bre-ink hover:text-bre-blue line-clamp-2"
                    >
                      {item.itemType === "USED" && (
                        <span className="mr-1 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-bold uppercase">
                          Used
                        </span>
                      )}
                      {item.name}
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeItem(item.key)}
                      aria-label="Remove product"
                      className="text-bre-muted hover:text-bre-red p-0.5 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {item.variantLabel && (
                    <p className="text-[11px] text-bre-muted mt-0.5">{item.variantLabel}</p>
                  )}

                  <div className="mt-2 flex items-center justify-between">
                    <div className="inline-flex items-center border border-bre-border rounded-lg overflow-hidden">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.key, item.quantity - 1)}
                        disabled={item.quantity <= 1}
                        className="w-7 h-7 flex items-center justify-center hover:bg-bre-surface disabled:opacity-40"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-8 text-center text-xs font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.key, item.quantity + 1)}
                        disabled={item.quantity >= item.maxStock}
                        className="w-7 h-7 flex items-center justify-center hover:bg-bre-surface disabled:opacity-40"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    <div className="text-right">
                      <p className="text-xs font-bold text-bre-ink tabular-nums">
                        {formatBDT(item.price * item.quantity)}
                      </p>
                      {!item.selected && (
                        <span className="text-[10px] font-medium text-amber-700">Excluded</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="p-4 border-t border-bre-border bg-white space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-bre-muted">
                Selected Subtotal ({selectedCount} {selectedCount === 1 ? "unit" : "units"})
              </span>
              <span className="font-display font-bold text-lg text-bre-ink tabular-nums">
                {formatBDT(selectedSubtotal)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <Link
                href="/cart"
                onClick={closeDrawer}
                className="h-10 rounded-lg border border-bre-border flex items-center justify-center text-xs font-semibold text-bre-ink hover:bg-bre-surface"
              >
                View Full Cart
              </Link>
              <Link
                href={selectedItems.length > 0 ? "/checkout" : "/cart"}
                onClick={closeDrawer}
                className={`h-10 rounded-lg flex items-center justify-center gap-1.5 text-xs font-semibold text-white ${
                  selectedItems.length > 0
                    ? "bg-bre-red hover:bg-bre-redHover"
                    : "bg-gray-300 pointer-events-none"
                }`}
              >
                <span>Checkout</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
