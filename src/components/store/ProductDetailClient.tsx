"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Star,
  ShieldCheck,
  Truck,
  Wrench,
  Plus,
  Minus,
  ShoppingBag,
  CheckCircle2,
  ChevronRight,
} from "lucide-react";
import { useCart } from "@/components/CartContext";
import { calcDiscountPercent, calcMonthlyEmi, extractYoutubeId, formatBDT, safeJsonParse } from "@/lib/format";
import { YouTubeVideoCard } from "./YouTubeVideoCard";

interface ProductDetailProps {
  product: {
    id: string;
    name: string;
    slug: string;
    sku: string;
    shortDescription: string;
    description: string;
    price: number;
    compareAtPrice: number | null;
    stock: number;
    warrantyText: string;
    emiEligible: boolean;
    emiMonths: number;
    specsJson: string;
    videoUrl: string | null;
    videoPosterUrl: string | null;
    ratingAvg: number;
    reviewCount: number;
    brand: { id: string; name: string; slug: string };
    category: { id: string; name: string; slug: string };
    subcategory: { id: string; name: string; slug: string } | null;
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
    reviews: Array<{
      id: string;
      authorName: string;
      rating: number;
      title: string;
      comment: string;
      isVerifiedPurchase: boolean;
      adminReply: string | null;
      createdAt: string;
    }>;
  };
}

export function ProductDetailClient({ product }: ProductDetailProps) {
  const router = useRouter();
  const { addItem } = useCart();

  const activeVariants = product.variants.filter((v) => v.isActive);
  const defaultVariant = activeVariants.find((v) => v.stock > 0) || activeVariants[0] || null;
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(defaultVariant?.id ?? null);
  const [activeImage, setActiveImage] = useState<string>(
    product.images.find((i) => i.isPrimary)?.url || product.images[0]?.url || "/images/products/ac-gree.svg"
  );
  const [quantity, setQuantity] = useState(1);

  // Review form state
  const [reviews, setReviews] = useState(product.reviews);
  const [ratingAvg, setRatingAvg] = useState(product.ratingAvg);
  const [reviewCount, setReviewCount] = useState(product.reviewCount);
  const [revName, setRevName] = useState("");
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState("");
  const [revComment, setRevComment] = useState("");
  const [revBusy, setRevBusy] = useState(false);
  const [revMsg, setRevMsg] = useState<string | null>(null);

  const selectedVariant = activeVariants.find((v) => v.id === selectedVariantId) || null;
  const effectivePrice = selectedVariant ? selectedVariant.price : product.price;
  const effectiveCompare = selectedVariant ? selectedVariant.compareAtPrice : product.compareAtPrice;
  const effectiveStock = selectedVariant ? selectedVariant.stock : product.stock;
  const effectiveSku = selectedVariant ? selectedVariant.sku : product.sku;
  const displayImage = selectedVariant?.imageUrl || activeImage;
  const discount = calcDiscountPercent(effectivePrice, effectiveCompare);
  const specs = safeJsonParse<Array<{ label: string; value: string }>>(product.specsJson, []);
  const youtubeId = product.videoUrl ? extractYoutubeId(product.videoUrl) : null;

  const handleAddToCart = (goCheckout = false) => {
    addItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      brandName: product.brand.name,
      variantId: selectedVariant?.id ?? null,
      variantLabel: selectedVariant ? `${selectedVariant.attributeName}: ${selectedVariant.label}` : null,
      price: effectivePrice,
      compareAtPrice: effectiveCompare ?? null,
      imageUrl: displayImage,
      maxStock: effectiveStock,
      quantity,
    });
    if (goCheckout) {
      router.push("/checkout");
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setRevBusy(true);
    setRevMsg(null);
    try {
      const res = await fetch(`/api/products/${product.id}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          authorName: revName,
          rating: revRating,
          title: revTitle,
          comment: revComment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRevMsg(data.error || "Could not submit review");
        return;
      }
      const nextReviews = [
        { ...data.review, createdAt: new Date().toISOString() },
        ...reviews,
      ];
      setReviews(nextReviews);
      const nextCount = nextReviews.length;
      const nextAvg = Number(
        (nextReviews.reduce((s, r) => s + r.rating, 0) / Math.max(1, nextCount)).toFixed(1)
      );
      setReviewCount(nextCount);
      setRatingAvg(nextAvg);
      setRevName("");
      setRevTitle("");
      setRevComment("");
      setRevMsg("Thank you! Your review has been published.");
    } finally {
      setRevBusy(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-10 pb-24 md:pb-12">
      {/* Breadcrumb */}
      <nav className="flex flex-wrap items-center gap-1.5 text-xs text-bre-muted">
        <Link href="/" className="hover:text-bre-blue">
          Home
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link href={`/products?category=${product.category.slug}`} className="hover:text-bre-blue">
          {product.category.name}
        </Link>
        {product.subcategory && (
          <>
            <ChevronRight className="w-3.5 h-3.5" />
            <Link
              href={`/products?category=${product.category.slug}&subcategory=${product.subcategory.slug}`}
              className="hover:text-bre-blue"
            >
              {product.subcategory.name}
            </Link>
          </>
        )}
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-bre-ink font-medium truncate">{product.name}</span>
      </nav>

      {/* Main Product Grid */}
      <div className="grid lg:grid-cols-12 gap-8">
        {/* Gallery */}
        <div className="lg:col-span-6 space-y-3">
          <div className="bg-bre-surface border border-bre-border rounded-2xl p-6 aspect-[4/3] flex items-center justify-center relative">
            <img src={displayImage} alt={product.name} className="max-h-80 w-auto object-contain" />
            {discount > 0 && (
              <span className="absolute top-4 left-4 px-2.5 py-1 rounded bg-bre-red text-white text-xs font-bold">
                SAVE {discount}%
              </span>
            )}
          </div>
          {product.images.length > 1 && (
            <div className="flex gap-2.5 overflow-x-auto no-scrollbar">
              {product.images.map((img) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImage(img.url)}
                  className={`w-20 h-16 rounded-lg border p-1.5 bg-bre-surface shrink-0 ${
                    displayImage === img.url ? "border-bre-blue" : "border-bre-border"
                  }`}
                >
                  <img src={img.url} alt={img.alt} className="w-full h-full object-contain" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info & Buy box */}
        <div className="lg:col-span-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <Link
              href={`/products?brand=${product.brand.slug}`}
              className="px-2.5 py-1 rounded bg-bre-blue text-white text-[11px] font-bold uppercase tracking-wider"
            >
              {product.brand.name}
            </Link>
            <span className="text-xs text-bre-muted font-mono">SKU: {effectiveSku}</span>
          </div>

          <h1 className="font-display font-bold text-2xl sm:text-3xl text-bre-ink leading-tight">
            {product.name}
          </h1>

          <div className="flex items-center gap-3 text-xs">
            <div className="inline-flex items-center gap-1 font-semibold text-amber-600">
              <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
              <span>{ratingAvg.toFixed(1)}</span>
            </div>
            <a href="#reviews" className="text-bre-muted hover:underline">
              {reviewCount} customer review{reviewCount === 1 ? "" : "s"}
            </a>
            <span className="text-bre-muted">•</span>
            <span className={effectiveStock > 0 ? "text-emerald-700 font-semibold" : "text-bre-red font-semibold"}>
              {effectiveStock > 0 ? `In Stock (${effectiveStock} units)` : "Out of Stock"}
            </span>
          </div>

          <div className="p-4 rounded-xl bg-bre-surface border border-bre-border space-y-1.5">
            <div className="flex items-baseline gap-3">
              <span className="font-display font-bold text-3xl text-bre-ink tabular-nums">
                {formatBDT(effectivePrice)}
              </span>
              {effectiveCompare && effectiveCompare > effectivePrice && (
                <span className="text-base text-bre-muted line-through tabular-nums">
                  {formatBDT(effectiveCompare)}
                </span>
              )}
            </div>
            {product.emiEligible && (
              <p className="text-xs font-medium text-bre-blue">
                Bank Card EMI available from{" "}
                <span className="font-bold tabular-nums">
                  {formatBDT(calcMonthlyEmi(effectivePrice, product.emiMonths))}/month
                </span>{" "}
                ({product.emiMonths} months)
              </p>
            )}
          </div>

          {/* Interactive Product Variations */}
          {activeVariants.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-bre-ink">
                Choose {activeVariants[0].attributeName}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {activeVariants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVariantId(v.id)}
                    className={`p-2.5 rounded-xl border text-left transition-colors ${
                      selectedVariantId === v.id
                        ? "border-bre-blue bg-blue-50/50 ring-1 ring-bre-blue"
                        : "border-bre-border bg-white hover:bg-bre-surface"
                    }`}
                  >
                    <p className="text-xs font-bold text-bre-ink">{v.label}</p>
                    <p className="text-[11px] font-semibold text-bre-blue tabular-nums mt-0.5">
                      {formatBDT(v.price)}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          <p className="text-sm text-bre-muted leading-relaxed">{product.description}</p>

          {/* Quantity + Add to Cart / Buy Now */}
          <div className="pt-2 flex flex-col sm:flex-row gap-3">
            <div className="inline-flex items-center border border-bre-border rounded-lg h-11 self-start">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="w-10 h-full flex items-center justify-center hover:bg-bre-surface"
                aria-label="Decrease quantity"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-10 text-center text-sm font-bold tabular-nums">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(Math.max(1, effectiveStock), q + 1))}
                className="w-10 h-full flex items-center justify-center hover:bg-bre-surface"
                aria-label="Increase quantity"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleAddToCart(false)}
              disabled={effectiveStock <= 0}
              className="flex-1 h-11 px-5 rounded-lg bg-bre-ink hover:bg-bre-blue text-white text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:bg-gray-300"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Add to Cart</span>
            </button>

            <button
              type="button"
              onClick={() => handleAddToCart(true)}
              disabled={effectiveStock <= 0}
              className="flex-1 h-11 px-5 rounded-lg bg-bre-red hover:bg-bre-redHover text-white text-sm font-semibold inline-flex items-center justify-center disabled:bg-gray-300"
            >
              Buy Now
            </button>
          </div>

          {/* Trust assurances */}
          <div className="grid sm:grid-cols-3 gap-2.5 pt-2 text-xs">
            <div className="p-3 rounded-lg border border-bre-border bg-bre-surface flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <span>{product.warrantyText}</span>
            </div>
            <div className="p-3 rounded-lg border border-bre-border bg-bre-surface flex items-start gap-2">
              <Truck className="w-4 h-4 text-bre-blue shrink-0 mt-0.5" />
              <span>Same-Day Dhaka Delivery & Nationwide Courier</span>
            </div>
            <div className="p-3 rounded-lg border border-bre-border bg-bre-surface flex items-start gap-2">
              <Wrench className="w-4 h-4 text-bre-red shrink-0 mt-0.5" />
              <span>BRE Mirpur Installation & Servicing Support</span>
            </div>
          </div>
        </div>
      </div>

      {/* Technical Specs & Video */}
      <div className="grid lg:grid-cols-12 gap-8 pt-6 border-t border-bre-border">
        <div className={youtubeId ? "lg:col-span-7" : "lg:col-span-12"}>
          <h2 className="font-display font-bold text-lg text-bre-ink mb-3">
            Technical Specifications
          </h2>
          {specs.length > 0 ? (
            <div className="border border-bre-border rounded-xl overflow-hidden divide-y divide-bre-border">
              {specs.map((s) => (
                <div key={s.label} className="grid grid-cols-2 px-4 py-3 text-xs sm:text-sm">
                  <span className="text-bre-muted font-medium">{s.label}</span>
                  <span className="text-bre-ink font-semibold">{s.value}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-bre-muted">Official specifications available at showroom.</p>
          )}
        </div>

        {youtubeId && (
          <div className="lg:col-span-5">
            <h2 className="font-display font-bold text-lg text-bre-ink mb-3">
              Product Demo & Servicing Video
            </h2>
            <YouTubeVideoCard
              title={`${product.name} — Overview`}
              youtubeId={youtubeId}
              posterImageUrl={product.videoPosterUrl}
              categoryLabel={product.brand.name}
            />
          </div>
        )}
      </div>

      {/* Customer Reviews */}
      <section id="reviews" className="pt-8 border-t border-bre-border grid lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-4">
          <div>
            <h2 className="font-display font-bold text-lg text-bre-ink">Customer Reviews</h2>
            <p className="text-xs text-bre-muted mt-0.5">
              Average {ratingAvg.toFixed(1)} out of 5 based on {reviewCount} review(s)
            </p>
          </div>

          <form onSubmit={handleSubmitReview} className="bg-bre-surface border border-bre-border rounded-xl p-4 space-y-3">
            <h3 className="font-display font-bold text-sm text-bre-ink">Write a Review</h3>
            <div>
              <label className="block text-xs font-medium text-bre-ink mb-1">Your Name</label>
              <input
                type="text"
                required
                value={revName}
                onChange={(e) => setRevName(e.target.value)}
                placeholder="e.g. Tanvir Ahmed"
                className="w-full h-9 px-3 rounded-lg bg-white border border-bre-border text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-bre-ink mb-1">Rating</label>
              <select
                value={revRating}
                onChange={(e) => setRevRating(Number(e.target.value))}
                className="w-full h-9 px-3 rounded-lg bg-white border border-bre-border text-xs"
              >
                <option value={5}>5 Stars — Excellent</option>
                <option value={4}>4 Stars — Very Good</option>
                <option value={3}>3 Stars — Average</option>
                <option value={2}>2 Stars — Below Average</option>
                <option value={1}>1 Star — Poor</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-bre-ink mb-1">Headline</label>
              <input
                type="text"
                value={revTitle}
                onChange={(e) => setRevTitle(e.target.value)}
                placeholder="Summary of your experience"
                className="w-full h-9 px-3 rounded-lg bg-white border border-bre-border text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-bre-ink mb-1">Review</label>
              <textarea
                required
                rows={3}
                value={revComment}
                onChange={(e) => setRevComment(e.target.value)}
                placeholder="Cooling performance, delivery, warranty support..."
                className="w-full p-3 rounded-lg bg-white border border-bre-border text-xs"
              />
            </div>
            {revMsg && <p className="text-xs font-medium text-emerald-700">{revMsg}</p>}
            <button
              type="submit"
              disabled={revBusy}
              className="w-full h-9 rounded-lg bg-bre-blue hover:bg-bre-blueDark text-white text-xs font-semibold disabled:opacity-60"
            >
              {revBusy ? "Publishing..." : "Submit Review"}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-3">
          {reviews.length === 0 ? (
            <p className="text-sm text-bre-muted">No reviews yet. Be the first to review this appliance.</p>
          ) : (
            reviews.map((r) => (
              <div key={r.id} className="p-4 rounded-xl border border-bre-border bg-white space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-bre-ink">{r.authorName}</span>
                    {r.isVerifiedPurchase && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-semibold">
                        <CheckCircle2 className="w-3 h-3" /> Verified Buyer
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-0.5 text-amber-500">
                    {Array.from({ length: r.rating }).map((_, idx) => (
                      <Star key={idx} className="w-3.5 h-3.5 fill-amber-500" />
                    ))}
                  </div>
                </div>
                {r.title && <p className="text-xs font-bold text-bre-ink">{r.title}</p>}
                <p className="text-xs text-bre-muted leading-relaxed">{r.comment}</p>
                {r.adminReply && (
                  <div className="mt-2 p-2.5 rounded-lg bg-bre-surface border-l-2 border-bre-blue text-xs">
                    <span className="font-bold text-bre-blue">BRE Showroom Reply: </span>
                    <span className="text-bre-ink">{r.adminReply}</span>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </section>

      {/* Mobile Sticky Bottom Action Bar */}
      <div className="md:hidden fixed bottom-14 left-0 right-0 z-30 bg-white border-t border-bre-border px-3 py-2 flex items-center gap-2.5 shadow-lg">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] text-bre-muted truncate">{selectedVariant?.label || product.brand.name}</p>
          <p className="font-display font-bold text-base text-bre-ink tabular-nums">
            {formatBDT(effectivePrice)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => handleAddToCart(false)}
          disabled={effectiveStock <= 0}
          className="h-10 px-4 rounded-lg bg-bre-ink text-white text-xs font-semibold"
        >
          Add to Cart
        </button>
        <button
          type="button"
          onClick={() => handleAddToCart(true)}
          disabled={effectiveStock <= 0}
          className="h-10 px-4 rounded-lg bg-bre-red text-white text-xs font-semibold"
        >
          Buy Now
        </button>
      </div>
    </div>
  );
}
