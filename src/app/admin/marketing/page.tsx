"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2, Star } from "lucide-react";

interface ReviewRow {
  id: string;
  authorName: string;
  rating: number;
  title: string;
  comment: string;
  adminReply: string | null;
  isApproved: boolean;
  product: { name: string };
}

interface CouponRow {
  id: string;
  code: string;
  discountType: string;
  discountValue: number;
  minOrderAmount: number;
  maxDiscount: number | null;
  isActive: boolean;
}

export default function AdminMarketingPage() {
  const [reviews, setReviews] = useState<ReviewRow[]>([]);
  const [coupons, setCoupons] = useState<CouponRow[]>([]);
  const [replyMap, setReplyMap] = useState<Record<string, string>>({});

  // Coupon form
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"PERCENT" | "FIXED">("PERCENT");
  const [discountValue, setDiscountValue] = useState(10);
  const [minOrderAmount, setMinOrderAmount] = useState(5000);

  const load = async () => {
    const [rRes, cRes] = await Promise.all([fetch("/api/reviews"), fetch("/api/coupons")]);
    const [rData, cData] = await Promise.all([rRes.json(), cRes.json()]);
    setReviews(rData.reviews || []);
    setCoupons(cData.coupons || []);
  };

  useEffect(() => {
    load();
  }, []);

  const replyReview = async (id: string) => {
    await fetch(`/api/reviews/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ adminReply: replyMap[id] ?? "" }),
    });
    load();
  };

  const createCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code,
        discountType,
        discountValue: Number(discountValue),
        minOrderAmount: Number(minOrderAmount),
      }),
    });
    if (res.ok) {
      setCode("");
      load();
    }
  };

  const toggleCoupon = async (c: CouponRow) => {
    await fetch(`/api/coupons/${c.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !c.isActive }),
    });
    load();
  };

  const deleteCoupon = async (id: string) => {
    await fetch(`/api/coupons/${id}`, { method: "DELETE" });
    load();
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display font-bold text-2xl text-bre-ink">Reviews & Promo Coupons</h1>
        <p className="text-xs text-bre-muted">Reply to customer reviews and manage checkout discount codes.</p>
      </div>

      {/* Coupons */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={createCoupon}
          className="lg:col-span-4 bg-white border border-bre-border rounded-2xl p-5 space-y-3 text-xs"
        >
          <h2 className="font-display font-bold text-base text-bre-ink">Create Coupon</h2>
          <input
            type="text"
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="Code (e.g. EID2026)"
            className="w-full h-9 px-3 rounded-lg border border-bre-border font-mono uppercase"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value as "PERCENT" | "FIXED")}
              className="h-9 px-2 rounded-lg border border-bre-border bg-white"
            >
              <option value="PERCENT">% Off</option>
              <option value="FIXED">Flat ৳ Off</option>
            </select>
            <input
              type="number"
              min={1}
              value={discountValue}
              onChange={(e) => setDiscountValue(Number(e.target.value))}
              className="h-9 px-3 rounded-lg border border-bre-border tabular-nums"
            />
          </div>
          <input
            type="number"
            min={0}
            value={minOrderAmount}
            onChange={(e) => setMinOrderAmount(Number(e.target.value))}
            placeholder="Min Order (৳)"
            className="w-full h-9 px-3 rounded-lg border border-bre-border tabular-nums"
          />
          <button
            type="submit"
            className="w-full h-9 rounded-lg bg-bre-red text-white font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Create Coupon
          </button>
        </form>

        <div className="lg:col-span-8 bg-white border border-bre-border rounded-2xl p-5 space-y-3">
          <h2 className="font-display font-bold text-base text-bre-ink">Active Promo Codes</h2>
          <div className="divide-y divide-bre-border text-xs">
            {coupons.map((c) => (
              <div key={c.id} className="py-2.5 flex items-center justify-between gap-3">
                <div>
                  <span className="font-mono font-bold text-sm text-bre-blue">{c.code}</span>
                  <span className="ml-2 text-bre-muted">
                    {c.discountType === "PERCENT" ? `${c.discountValue}% off` : `৳${c.discountValue} off`} • Min ৳
                    {c.minOrderAmount}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleCoupon(c)}
                    className={`px-2.5 py-1 rounded border font-semibold ${
                      c.isActive ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "text-bre-muted border-bre-border"
                    }`}
                  >
                    {c.isActive ? "Active" : "Paused"}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteCoupon(c.id)}
                    className="p-1.5 rounded border border-red-200 text-bre-red"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Reviews */}
      <div className="bg-white border border-bre-border rounded-2xl p-5 space-y-3">
        <h2 className="font-display font-bold text-base text-bre-ink">Customer Reviews ({reviews.length})</h2>
        <div className="space-y-3">
          {reviews.map((r) => (
            <div key={r.id} className="p-3.5 rounded-xl border border-bre-border space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-bold text-bre-ink">{r.authorName}</span>
                  <span className="ml-2 text-bre-muted">on {r.product.name}</span>
                </div>
                <span className="inline-flex items-center gap-1 text-amber-600 font-bold">
                  <Star className="w-3.5 h-3.5 fill-amber-500" /> {r.rating}/5
                </span>
              </div>
              <p className="text-bre-ink">{r.comment}</p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={replyMap[r.id] ?? r.adminReply ?? ""}
                  onChange={(e) => setReplyMap({ ...replyMap, [r.id]: e.target.value })}
                  placeholder="Write official BRE showroom reply..."
                  className="flex-1 h-8 px-3 rounded border border-bre-border"
                />
                <button
                  type="button"
                  onClick={() => replyReview(r.id)}
                  className="h-8 px-3 rounded bg-bre-blue text-white font-semibold"
                >
                  Save Reply
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
