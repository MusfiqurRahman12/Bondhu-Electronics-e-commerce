"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ImagePlus, X, CheckCircle2, ArrowRight } from "lucide-react";

export function SellUsedForm({
  categories,
  defaultName = "",
  defaultPhone = "",
}: {
  categories: Array<{ id: string; name: string }>;
  defaultName?: string;
  defaultPhone?: string;
}) {
  const router = useRouter();

  const [productName, setProductName] = useState("");
  const [modelName, setModelName] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id || "");
  const [conditionGrade, setConditionGrade] = useState<"Like New" | "Good" | "Fair" | "Needs Minor Repair">("Good");
  const [conditionDescription, setConditionDescription] = useState("");
  const [askingPrice, setAskingPrice] = useState("");
  const [isNegotiable, setIsNegotiable] = useState(true);
  const [sellerName, setSellerName] = useState(defaultName);
  const [sellerPhone, setSellerPhone] = useState(defaultPhone);
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdSlug, setCreatedSlug] = useState<string | null>(null);

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setError(null);

    const remainingSlots = 3 - images.length;
    if (remainingSlots <= 0) {
      setError("Maximum 3 images allowed per second-hand listing.");
      return;
    }

    const toUpload = files.slice(0, remainingSlots);
    setUploading(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of toUpload) {
        const form = new FormData();
        form.append("file", file);
        const res = await fetch("/api/second-hand/upload", { method: "POST", body: form });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Image upload failed");
          continue;
        }
        uploadedUrls.push(data.url);
      }
      if (uploadedUrls.length > 0) {
        setImages((prev) => [...prev, ...uploadedUrls].slice(0, 3));
      }
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (images.length < 1 || images.length > 3) {
      setError("Please upload 1 to 3 clear photos of your used product.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/second-hand", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productName,
          modelName,
          categoryId,
          conditionGrade,
          conditionDescription,
          askingPrice: Number(askingPrice),
          isNegotiable,
          sellerName,
          sellerPhone,
          images,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not publish listing");
        return;
      }
      setCreatedSlug(data.item.id);
      router.refresh();
    } catch {
      setError("Network error while submitting your request");
    } finally {
      setSubmitting(false);
    }
  };

  if (createdSlug) {
    return (
      <div className="bg-white border border-blue-200 rounded-2xl p-6 sm:p-8 text-center space-y-4">
        <CheckCircle2 className="w-12 h-12 text-bre-blue mx-auto" />
        <h2 className="font-display font-bold text-xl text-bre-ink">
          Sell Request Submitted for Review!
        </h2>
        <p className="text-sm text-bre-muted max-w-md mx-auto leading-relaxed">
          Thank you! Your second-hand product request has been sent to Bondhu Refrigeration & Electronics. Our Manager/Admin will inspect your details, contact you on{" "}
          <span className="font-semibold text-bre-ink">{sellerPhone}</span>, and approve or adjust pricing before publishing it to the live store.
        </p>
        <div className="inline-block px-4 py-2 rounded-lg bg-bre-surface border border-bre-border text-xs font-semibold text-bre-blue">
          Status: Pending Admin / Manager Approval
        </div>
        <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
          <Link
            href="/second-hand"
            className="h-10 px-5 rounded-lg bg-bre-blue text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <span>Browse Second-Hand Market</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <button
            type="button"
            onClick={() => {
              setCreatedSlug(null);
              setProductName("");
              setModelName("");
              setConditionDescription("");
              setAskingPrice("");
              setImages([]);
            }}
            className="h-10 px-5 rounded-lg border border-bre-border text-xs font-semibold inline-flex items-center justify-center"
          >
            Submit Another Request
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white border border-bre-border rounded-2xl p-4 sm:p-7 space-y-5">
      <div>
        <h2 className="font-display font-bold text-lg text-bre-ink">Upload Second-Hand Product</h2>
        <p className="text-xs text-bre-muted mt-0.5">
          Upload 1 to 3 clear photos, model details, condition description, asking price & contact number.
        </p>
      </div>

      {/* 1 to 3 Images Uploader */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold text-bre-ink">
            Product Photos (1 to 3 images) *
          </label>
          <span className="text-[11px] text-bre-muted">{images.length} / 3 uploaded</span>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {images.map((url, idx) => (
            <div
              key={url}
              className="relative aspect-square rounded-xl border border-bre-border bg-bre-surface p-1.5 flex items-center justify-center overflow-hidden"
            >
              <img src={url} alt={`Upload ${idx + 1}`} className="w-full h-full object-contain" />
              <button
                type="button"
                onClick={() => setImages(images.filter((_, i) => i !== idx))}
                aria-label="Remove image"
                className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/75 text-white flex items-center justify-center"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}

          {images.length < 3 && (
            <label className="aspect-square rounded-xl border-2 border-dashed border-bre-border hover:border-bre-blue bg-bre-surface flex flex-col items-center justify-center gap-1.5 cursor-pointer text-center p-2">
              <ImagePlus className="w-6 h-6 text-bre-blue" />
              <span className="text-[11px] font-semibold text-bre-ink">
                {uploading ? "Uploading..." : "Add Photo"}
              </span>
              <span className="text-[10px] text-bre-muted">JPG / PNG</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                disabled={uploading}
                onChange={handleFilePick}
                className="hidden"
              />
            </label>
          )}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-bre-ink mb-1">Product Name *</label>
          <input
            type="text"
            required
            value={productName}
            onChange={(e) => setProductName(e.target.value)}
            placeholder="e.g. Used Gree 1.5 Ton Inverter AC"
            className="w-full h-11 sm:h-10 px-3 rounded-lg border border-bre-border text-base sm:text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-bre-ink mb-1">Model Name / Number *</label>
          <input
            type="text"
            required
            value={modelName}
            onChange={(e) => setModelName(e.target.value)}
            placeholder="e.g. GS-18XFV32"
            className="w-full h-11 sm:h-10 px-3 rounded-lg border border-bre-border text-base sm:text-sm font-mono"
          />
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold text-bre-ink mb-1">Category *</label>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="w-full h-11 sm:h-10 px-3 rounded-lg border border-bre-border text-base sm:text-sm bg-white"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-bre-ink mb-1">Condition Grade *</label>
          <select
            value={conditionGrade}
            onChange={(e) =>
              setConditionGrade(e.target.value as "Like New" | "Good" | "Fair" | "Needs Minor Repair")
            }
            className="w-full h-11 sm:h-10 px-3 rounded-lg border border-bre-border text-base sm:text-sm bg-white"
          >
            <option value="Like New">Like New</option>
            <option value="Good">Good</option>
            <option value="Fair">Fair</option>
            <option value="Needs Minor Repair">Needs Minor Repair</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-bre-ink mb-1">Asking Price (BDT ৳) *</label>
          <input
            type="number"
            inputMode="numeric"
            required
            min={100}
            value={askingPrice}
            onChange={(e) => setAskingPrice(e.target.value)}
            placeholder="e.g. 32000"
            className="w-full h-11 sm:h-10 px-3 rounded-lg border border-bre-border text-base sm:text-sm tabular-nums"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-bre-ink mb-1">Condition Description *</label>
        <textarea
          required
          rows={3}
          value={conditionDescription}
          onChange={(e) => setConditionDescription(e.target.value)}
          placeholder="How old is it? Any repairs done, accessories included, scratches, or warranty remaining?"
          className="w-full p-3 rounded-lg border border-bre-border text-base sm:text-sm"
        />
      </div>

      <label className="flex items-center justify-between p-3.5 rounded-xl bg-bre-surface border border-bre-border cursor-pointer">
        <div>
          <p className="text-xs font-bold text-bre-ink">Price Negotiable</p>
          <p className="text-[11px] text-bre-muted">Allow buyers to contact and negotiate the asking price</p>
        </div>
        <input
          type="checkbox"
          checked={isNegotiable}
          onChange={(e) => setIsNegotiable(e.target.checked)}
          className="w-4 h-4 accent-bre-blue"
        />
      </label>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-bre-ink mb-1">Your Name *</label>
          <input
            type="text"
            required
            value={sellerName}
            onChange={(e) => setSellerName(e.target.value)}
            placeholder="Contact person name"
            className="w-full h-11 sm:h-10 px-3 rounded-lg border border-bre-border text-base sm:text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-bre-ink mb-1">Contact Phone Number *</label>
          <input
            type="tel"
            inputMode="tel"
            required
            value={sellerPhone}
            onChange={(e) => setSellerPhone(e.target.value)}
            placeholder="01XXXXXXXXX"
            className="w-full h-11 sm:h-10 px-3 rounded-lg border border-bre-border text-base sm:text-sm"
          />
        </div>
      </div>

      {error && <p className="text-xs font-semibold text-bre-red">{error}</p>}

      <button
        type="submit"
        disabled={submitting || uploading}
        className="w-full h-11 rounded-lg bg-bre-red hover:bg-bre-redHover text-white text-sm font-semibold disabled:opacity-60"
      >
        {submitting ? "Submitting Request..." : "Submit Sell Request for Approval"}
      </button>
    </form>
  );
}
