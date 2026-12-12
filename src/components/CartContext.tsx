"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

export interface CartLineItem {
  key: string; // `${itemType}::${productId}::${variantId || 'base'}`
  itemType?: "NEW" | "USED";
  productId: string;
  usedProductId?: string | null;
  slug: string;
  name: string;
  brandName: string;
  variantId: string | null;
  variantLabel: string | null;
  price: number;
  compareAtPrice: number | null;
  imageUrl: string;
  maxStock: number;
  quantity: number;
  selected: boolean; // Include or exclude from checkout
}

export interface ProductQuickViewData {
  id: string;
  name: string;
  slug: string;
  sku: string;
  shortDescription: string;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  warrantyText: string;
  emiEligible: boolean;
  emiMonths: number;
  ratingAvg: number;
  reviewCount: number;
  specsJson: string;
  brand: { id: string; name: string; slug: string };
  category: { id: string; name: string; slug: string };
  images: Array<{ id: string; url: string; alt: string; isPrimary: boolean }>;
  variants: Array<{
    id: string;
    attributeName: string;
    label: string;
    sku: string;
    price: number;
    compareAtPrice: number | null;
    stock: number;
    imageUrl: string | null;
    isActive: boolean;
  }>;
}

interface CartContextValue {
  items: CartLineItem[];
  selectedItems: CartLineItem[];
  totalCount: number;
  selectedCount: number;
  selectedSubtotal: number;
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  quickViewProduct: ProductQuickViewData | null;
  openQuickView: (p: ProductQuickViewData) => void;
  closeQuickView: () => void;
  addItem: (item: Omit<CartLineItem, "key" | "selected">) => void;
  updateQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  toggleSelected: (key: string) => void;
  toggleSelectAll: (selected: boolean) => void;
  clearSelected: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "bre_cart_v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartLineItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<ProductQuickViewData | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CartLineItem[];
        if (Array.isArray(parsed)) setItems(parsed);
      }
    } catch {
      // ignore storage errors
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage errors
    }
  }, [items, hydrated]);

  const addItem = (incoming: Omit<CartLineItem, "key" | "selected">) => {
    const itemType = incoming.itemType ?? "NEW";
    const key = `${itemType}::${incoming.productId}::${incoming.variantId || "base"}`;
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.key === key);
      if (idx >= 0) {
        const next = [...prev];
        const existing = next[idx];
        next[idx] = {
          ...existing,
          quantity: Math.min(incoming.maxStock || 99, existing.quantity + incoming.quantity),
          selected: true,
        };
        return next;
      }
      return [
        ...prev,
        {
          ...incoming,
          itemType,
          usedProductId: itemType === "USED" ? (incoming.usedProductId ?? incoming.productId) : null,
          key,
          quantity: Math.min(incoming.maxStock || 99, Math.max(1, incoming.quantity)),
          selected: true,
        },
      ];
    });
    setIsDrawerOpen(true);
  };

  const updateQuantity = (key: string, quantity: number) => {
    setItems((prev) =>
      prev
        .map((item) => {
          if (item.key !== key) return item;
          const clamped = Math.max(1, Math.min(item.maxStock || 99, quantity));
          return { ...item, quantity: clamped };
        })
    );
  };

  const removeItem = (key: string) => {
    setItems((prev) => prev.filter((item) => item.key !== key));
  };

  const toggleSelected = (key: string) => {
    setItems((prev) =>
      prev.map((item) => (item.key === key ? { ...item, selected: !item.selected } : item))
    );
  };

  const toggleSelectAll = (selected: boolean) => {
    setItems((prev) => prev.map((item) => ({ ...item, selected })));
  };

  const clearSelected = () => {
    setItems((prev) => prev.filter((item) => !item.selected));
  };

  const value = useMemo<CartContextValue>(() => {
    const selectedItems = items.filter((i) => i.selected);
    const totalCount = items.reduce((sum, i) => sum + i.quantity, 0);
    const selectedCount = selectedItems.reduce((sum, i) => sum + i.quantity, 0);
    const selectedSubtotal = selectedItems.reduce((sum, i) => sum + i.price * i.quantity, 0);

    return {
      items,
      selectedItems,
      totalCount,
      selectedCount,
      selectedSubtotal,
      isDrawerOpen,
      openDrawer: () => setIsDrawerOpen(true),
      closeDrawer: () => setIsDrawerOpen(false),
      quickViewProduct,
      openQuickView: (p) => setQuickViewProduct(p),
      closeQuickView: () => setQuickViewProduct(null),
      addItem,
      updateQuantity,
      removeItem,
      toggleSelected,
      toggleSelectAll,
      clearSelected,
    };
  }, [items, isDrawerOpen, quickViewProduct]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
