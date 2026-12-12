"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { ImageUploader } from "@/components/admin/ImageUploader";

interface BrandRow {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  tagline: string | null;
  showInMarquee: boolean;
  sortOrder: number;
  isActive: boolean;
  _count?: { products: number };
}

export default function AdminBrandsPage() {
  const [brands, setBrands] = useState<BrandRow[]>([]);
  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [showInMarquee, setShowInMarquee] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch("/api/brands");
    const data = await res.json();
    setBrands(data.brands || []);
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const res = await fetch("/api/brands", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        tagline,
        logoUrl: logoUrl || null,
        showInMarquee,
        sortOrder: brands.length + 1,
        isActive: true,
      }),
    });
    if (res.ok) {
      setName("");
      setTagline("");
      setLogoUrl("");
      setMsg("Brand added.");
      load();
    }
  };

  const toggleMarquee = async (b: BrandRow) => {
    await fetch(`/api/brands/${b.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ showInMarquee: !b.showInMarquee }),
    });
    load();
  };

  const deleteBrand = async (id: string) => {
    const res = await fetch(`/api/brands/${id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) setMsg(data.error || "Cannot delete brand");
    else load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-bold text-2xl text-bre-ink">Brands & Loop Marquee</h1>
        <p className="text-xs text-bre-muted">
          Manage the brands you sell and control which appear in the infinite homepage brand loop.
        </p>
      </div>

      {msg && (
        <div className="px-4 py-2.5 rounded-lg bg-blue-50 border border-blue-200 text-xs font-semibold text-bre-blue">
          {msg}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleCreate}
          className="lg:col-span-4 bg-white border border-bre-border rounded-2xl p-5 space-y-3 text-xs"
        >
          <h2 className="font-display font-bold text-base text-bre-ink">Add Brand</h2>
          <div>
            <label className="block font-semibold mb-1">Brand Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. LG / Hitachi"
              className="w-full h-9 px-3 rounded-lg border border-bre-border"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Tagline</label>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="e.g. Official Inverter Cooling"
              className="w-full h-9 px-3 rounded-lg border border-bre-border"
            />
          </div>
          <ImageUploader label="Optional Brand Logo" value={logoUrl} onChange={setLogoUrl} />
          <label className="flex items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={showInMarquee}
              onChange={(e) => setShowInMarquee(e.target.checked)}
            />
            <span>Show in Homepage Loop Animation</span>
          </label>
          <button
            type="submit"
            className="w-full h-9 rounded-lg bg-bre-red text-white font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Add Brand</span>
          </button>
        </form>

        <div className="lg:col-span-8 grid sm:grid-cols-2 gap-3">
          {brands.map((b) => (
            <div
              key={b.id}
              className="bg-white border border-bre-border rounded-xl p-4 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="font-display font-bold text-sm text-bre-ink">{b.name}</p>
                {b.tagline && <p className="text-[11px] text-bre-muted truncate">{b.tagline}</p>}
                <p className="text-[11px] text-bre-muted mt-0.5">
                  {b._count?.products ?? 0} product(s)
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0 text-xs">
                <button
                  type="button"
                  onClick={() => toggleMarquee(b)}
                  className={`px-2.5 py-1 rounded border font-semibold ${
                    b.showInMarquee
                      ? "border-bre-blue bg-blue-50 text-bre-blue"
                      : "border-bre-border text-bre-muted"
                  }`}
                >
                  {b.showInMarquee ? "In Loop" : "Off Loop"}
                </button>
                <button
                  type="button"
                  onClick={() => deleteBrand(b.id)}
                  className="p-1.5 rounded border border-red-200 text-bre-red hover:bg-red-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
