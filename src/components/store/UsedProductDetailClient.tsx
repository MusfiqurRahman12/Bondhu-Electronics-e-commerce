"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Phone, ShoppingBag, Clock, Banknote, ChevronRight, ShieldAlert } from "lucide-react";
import { useCart } from "@/components/CartContext";
import { formatBDT } from "@/lib/format";
import type { UsedListingItem } from "./SecondHandCatalogClient";

export function UsedProductDetailClient({ item }: { item: UsedListingItem }) {
  const router = useRouter();
  const { addItem } = useCart();
  const [activeImage, setActiveImage] = useState(
    item.images[0]?.url || "/images/products/ac-gree.svg"
  );

  const daysLeft = item.expiresAt
    ? Math.max(0, Math.ceil((new Date(item.expiresAt).getTime() - Date.now()) / 86_400_000))
    : null;

  const handleCart = (buyNow = false) => {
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
    if (buyNow) router.push("/checkout");
  };

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-6 sm:py-8 space-y-6 pb-24 md:pb-12">
      <nav className="flex flex-wrap items-center gap-1.5 text-xs text-bre-muted">
        <Link href="/" className="hover:text-bre-blue">Home</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link href="/second-hand" className="hover:text-bre-blue">Second-Hand Market</Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-bre-ink font-medium truncate">{item.productName}</span>
      </nav>

      <div className="grid lg:grid-cols-12 gap-7">
        {/* Image Gallery (1-3 images) */}
        <div className="lg:col-span-6 space-y-3">
          <div className="bg-bre-surface border border-bre-border rounded-2xl p-6 aspect-[4/3] flex items-center justify-center relative">
            <img src={activeImage} alt={item.productName} className="max-h-80 w-auto object-contain" />
            <span className="absolute top-3 left-3 px-2.5 py-1 rounded bg-bre-ink text-white text-xs font-bold">
              Condition: {item.conditionGrade}
            </span>
          </div>
          {item.images.length > 1 && (
            <div className="flex gap-2.5">
              {item.images.map((img) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImage(img.url)}
                  className={`w-20 h-16 rounded-lg border p-1.5 bg-bre-surface ${
                    activeImage === img.url ? "border-bre-blue ring-1 ring-bre-blue" : "border-bre-border"
                  }`}
                >
                  <img src={img.url} alt={item.productName} className="w-full h-full object-contain" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details & Purchase */}
        <div className="lg:col-span-6 space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="px-2.5 py-0.5 rounded bg-bre-blue text-white font-bold uppercase tracking-wider text-[10px]">
              {item.category.name}
            </span>
            <span
              className={`px-2.5 py-0.5 rounded font-bold text-[10px] uppercase tracking-wider ${
                item.isNegotiable
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-bre-surface border border-bre-border text-bre-ink"
              }`}
            >
              {item.isNegotiable ? "Negotiable Price" : "Fixed Price"}
            </span>
            {daysLeft !== null && (
              <span className="inline-flex items-center gap-1 text-bre-muted font-medium">
                <Clock className="w-3.5 h-3.5" /> Listed for {daysLeft} more day(s)
              </span>
            )}
          </div>

          <h1 className="font-display font-bold text-2xl sm:text-3xl text-bre-ink leading-tight">
            {item.productName}
          </h1>

          <p className="text-xs font-mono text-bre-muted">Model: {item.modelName}</p>

          <div className="p-4 rounded-xl bg-bre-surface border border-bre-border flex items-center justify-between">
            <div>
              <span className="text-[11px] uppercase tracking-wider text-bre-muted font-semibold">
                Asking Price
              </span>
              <p className="font-display font-bold text-3xl text-bre-red tabular-nums">
                {formatBDT(item.askingPrice)}
              </p>
            </div>
            <span className="px-3 py-1 rounded-lg bg-white border border-bre-border text-xs font-bold text-emerald-700">
              {item.stock > 0 ? `${item.stock} in stock` : "Sold Out"}
            </span>
          </div>

          <div className="p-4 rounded-xl border border-bre-border bg-white space-y-1.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-bre-ink">
              Condition Description
            </h2>
            <p className="text-sm text-bre-muted leading-relaxed whitespace-pre-line">
              {item.conditionDescription}
            </p>
          </div>

          {/* Seller Contact Card */}
          <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-200 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs">
              <p className="text-bre-muted">Seller / Contact Person</p>
              <p className="font-display font-bold text-sm text-bre-ink">{item.sellerName}</p>
              <p className="font-mono text-bre-blue font-semibold">{item.sellerPhone}</p>
            </div>
            <a
              href={`tel:${item.sellerPhone.replace(/[^0-9+]/g, "")}`}
              className="h-10 px-4 rounded-lg bg-bre-blue text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Phone className="w-4 h-4" />
              <span>Call Seller</span>
            </a>
          </div>

          {/* Purchase Buttons */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={() => handleCart(false)}
              disabled={item.stock <= 0}
              className="h-11 rounded-lg bg-bre-ink hover:bg-bre-blue text-white text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:bg-gray-300"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Add to Cart</span>
            </button>
            <button
              type="button"
              onClick={() => handleCart(true)}
              disabled={item.stock <= 0}
              className="h-11 rounded-lg bg-bre-red hover:bg-bre-redHover text-white text-sm font-semibold disabled:bg-gray-300"
            >
              Buy Now
            </button>
          </div>

          <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 flex items-start gap-2.5 text-xs">
            <Banknote className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <p className="text-bre-ink leading-relaxed">
              <strong>Cash on Delivery Policy:</strong> Confirm delivery with a{" "}
              <strong>10%–50% partial advance</strong> (VISA / MasterCard / Bangla QR), or pay 100% online.
            </p>
          </div>

          {item.stock <= 0 && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 flex items-center gap-2 text-xs text-bre-red font-semibold">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>This second-hand unit has been sold.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
