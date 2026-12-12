"use client";

import React, { useEffect, useState } from "react";
import { ArrowUp, ArrowDown, Plus, Trash2, Save, CheckCircle2 } from "lucide-react";
import { ImageUploader } from "@/components/admin/ImageUploader";
import { formatBDT } from "@/lib/format";

interface SliderConfigItem {
  key: "HERO_SLIDER" | "FEATURED_SLIDER";
  autoRotate: boolean;
  intervalMs: number;
  transitionType: "slide" | "fade" | "zoom-fade";
  transitionDurationMs: number;
  pauseOnHover: boolean;
  loop: boolean;
}

interface HeroSlideRow {
  id: string;
  title: string;
  subtitle: string;
  badgeText: string;
  ctaLabel: string;
  ctaHref: string;
  imageUrl: string;
  productId: string | null;
  sortOrder: number;
  isActive: boolean;
}

interface ProductItem {
  id: string;
  name: string;
  price: number;
  isFeatured: boolean;
  featuredOrder: number;
  brand: { name: string };
  images: Array<{ url: string }>;
}

export default function AdminSlidersPage() {
  const [heroSlides, setHeroSlides] = useState<HeroSlideRow[]>([]);
  const [allProducts, setAllProducts] = useState<ProductItem[]>([]);
  const [featuredQueue, setFeaturedQueue] = useState<ProductItem[]>([]);
  const [heroConfig, setHeroConfig] = useState<SliderConfigItem>({
    key: "HERO_SLIDER",
    autoRotate: true,
    intervalMs: 5000,
    transitionType: "fade",
    transitionDurationMs: 500,
    pauseOnHover: true,
    loop: true,
  });
  const [featuredConfig, setFeaturedConfig] = useState<SliderConfigItem>({
    key: "FEATURED_SLIDER",
    autoRotate: true,
    intervalMs: 4000,
    transitionType: "slide",
    transitionDurationMs: 450,
    pauseOnHover: true,
    loop: true,
  });

  // New Hero Slide form
  const [newTitle, setNewTitle] = useState("");
  const [newSubtitle, setNewSubtitle] = useState("");
  const [newBadge, setNewBadge] = useState("FEATURED");
  const [newCtaLabel, setNewCtaLabel] = useState("Shop Now");
  const [newCtaHref, setNewCtaHref] = useState("/products");
  const [newImageUrl, setNewImageUrl] = useState("/images/products/ac-gree.svg");
  const [newLinkedProductId, setNewLinkedProductId] = useState("");
  const [addProductId, setAddProductId] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  const loadData = async () => {
    const [sliderRes, prodRes] = await Promise.all([
      fetch("/api/sliders"),
      fetch("/api/products"),
    ]);
    const sData = await sliderRes.json();
    const pData = await prodRes.json();

    setHeroSlides(sData.heroSlides || []);
    const configs = (sData.configs || []) as SliderConfigItem[];
    const hCfg = configs.find((c) => c.key === "HERO_SLIDER");
    const fCfg = configs.find((c) => c.key === "FEATURED_SLIDER");
    if (hCfg) setHeroConfig(hCfg);
    if (fCfg) setFeaturedConfig(fCfg);

    const prods = (pData.products || []) as ProductItem[];
    setAllProducts(prods);
    const feat = prods
      .filter((p) => p.isFeatured)
      .sort((a, b) => a.featuredOrder - b.featuredOrder);
    setFeaturedQueue(feat);
    const nonFeat = prods.find((p) => !p.isFeatured);
    if (nonFeat) setAddProductId(nonFeat.id);
  };

  useEffect(() => {
    loadData();
  }, []);

  const saveConfig = async (cfg: SliderConfigItem) => {
    const res = await fetch("/api/sliders/config", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(cfg),
    });
    const data = await res.json();
    setMsg(res.ok ? `Saved ${cfg.key} rotation settings.` : data.error || "Failed to save config");
  };

  const moveFeatured = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= featuredQueue.length) return;
    const next = [...featuredQueue];
    [next[idx], next[target]] = [next[target], next[idx]];
    setFeaturedQueue(next);
  };

  const addToFeatured = () => {
    const found = allProducts.find((p) => p.id === addProductId);
    if (!found || featuredQueue.some((f) => f.id === found.id)) return;
    setFeaturedQueue([...featuredQueue, { ...found, isFeatured: true }]);
  };

  const removeFromFeatured = (id: string) => {
    setFeaturedQueue(featuredQueue.filter((f) => f.id !== id));
  };

  const saveFeaturedOrder = async () => {
    const items = allProducts.map((p) => {
      const idx = featuredQueue.findIndex((f) => f.id === p.id);
      return {
        productId: p.id,
        isFeatured: idx >= 0,
        featuredOrder: idx >= 0 ? idx + 1 : 100,
      };
    });
    const res = await fetch("/api/sliders/featured-order", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items }),
    });
    const data = await res.json();
    setMsg(
      res.ok
        ? "Saved Featured Product Slider order! Product #1 rotates first on homepage."
        : data.error || "Failed to save order"
    );
    await loadData();
  };

  const createHeroSlide = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/sliders/hero", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: newTitle,
        subtitle: newSubtitle,
        badgeText: newBadge,
        ctaLabel: newCtaLabel,
        ctaHref: newCtaHref,
        imageUrl: newImageUrl,
        productId: newLinkedProductId || null,
        sortOrder: heroSlides.length + 1,
        isActive: true,
      }),
    });
    if (res.ok) {
      setNewTitle("");
      setNewSubtitle("");
      setMsg("Hero slide added.");
      loadData();
    }
  };

  const deleteHeroSlide = async (id: string) => {
    await fetch(`/api/sliders/hero/${id}`, { method: "DELETE" });
    loadData();
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display font-bold text-2xl text-bre-ink">
          Featured Product Slider & Hero Controls
        </h1>
        <p className="text-xs text-bre-muted mt-0.5">
          Control automatic rotation delay, transition style, loop behavior, and exact order of which product rotates first.
        </p>
      </div>

      {msg && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{msg}</span>
        </div>
      )}

      {/* 1. Featured Product Slider Timing & Order */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-bre-border rounded-2xl p-5 space-y-4">
          <h2 className="font-display font-bold text-base text-bre-ink">
            Featured Slider Rotation & Timing
          </h2>

          <label className="flex items-center justify-between text-xs font-semibold">
            <span>Auto-Rotate Featured Products</span>
            <input
              type="checkbox"
              checked={featuredConfig.autoRotate}
              onChange={(e) => setFeaturedConfig({ ...featuredConfig, autoRotate: e.target.checked })}
            />
          </label>

          <div>
            <label className="block text-xs font-semibold mb-1">
              Rotation Delay (ms) — {(featuredConfig.intervalMs / 1000).toFixed(1)}s
            </label>
            <input
              type="number"
              min={1500}
              max={20000}
              step={500}
              value={featuredConfig.intervalMs}
              onChange={(e) => setFeaturedConfig({ ...featuredConfig, intervalMs: Number(e.target.value) })}
              className="w-full h-9 px-3 rounded-lg border border-bre-border text-xs tabular-nums"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Transition Style</label>
              <select
                value={featuredConfig.transitionType}
                onChange={(e) =>
                  setFeaturedConfig({
                    ...featuredConfig,
                    transitionType: e.target.value as "slide" | "fade" | "zoom-fade",
                  })
                }
                className="w-full h-9 px-2.5 rounded-lg border border-bre-border text-xs bg-white"
              >
                <option value="slide">Slide</option>
                <option value="fade">Fade</option>
                <option value="zoom-fade">Zoom + Fade</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Transition Speed (ms)</label>
              <input
                type="number"
                min={150}
                max={2000}
                step={50}
                value={featuredConfig.transitionDurationMs}
                onChange={(e) =>
                  setFeaturedConfig({ ...featuredConfig, transitionDurationMs: Number(e.target.value) })
                }
                className="w-full h-9 px-3 rounded-lg border border-bre-border text-xs tabular-nums"
              />
            </div>
          </div>

          <div className="flex items-center gap-5 text-xs font-semibold">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={featuredConfig.pauseOnHover}
                onChange={(e) => setFeaturedConfig({ ...featuredConfig, pauseOnHover: e.target.checked })}
              />
              <span>Pause on Hover</span>
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={featuredConfig.loop}
                onChange={(e) => setFeaturedConfig({ ...featuredConfig, loop: e.target.checked })}
              />
              <span>Infinite Loop</span>
            </label>
          </div>

          <button
            type="button"
            onClick={() => saveConfig(featuredConfig)}
            className="w-full h-9 rounded-lg bg-bre-blue text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Featured Slider Settings</span>
          </button>
        </div>

        <div className="lg:col-span-7 bg-white border border-bre-border rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display font-bold text-base text-bre-ink">
                Featured Products Queue (First = Rotates First)
              </h2>
              <p className="text-[11px] text-bre-muted">
                Use arrows to pick which appliance appears 1st, 2nd, 3rd in the auto-rotating slider.
              </p>
            </div>
            <button
              type="button"
              onClick={saveFeaturedOrder}
              className="h-9 px-4 rounded-lg bg-bre-red text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Order</span>
            </button>
          </div>

          <div className="flex gap-2">
            <select
              value={addProductId}
              onChange={(e) => setAddProductId(e.target.value)}
              className="flex-1 h-9 px-3 rounded-lg border border-bre-border text-xs bg-white"
            >
              {allProducts
                .filter((p) => !featuredQueue.some((f) => f.id === p.id))
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.brand.name} — {p.name} ({formatBDT(p.price)})
                  </option>
                ))}
            </select>
            <button
              type="button"
              onClick={addToFeatured}
              className="h-9 px-3.5 rounded-lg border border-bre-border text-xs font-semibold hover:border-bre-blue inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>

          <div className="divide-y divide-bre-border border border-bre-border rounded-xl overflow-hidden">
            {featuredQueue.map((item, idx) => (
              <div key={item.id} className="p-3 flex items-center justify-between gap-3 bg-white text-xs">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-6 h-6 rounded-full bg-bre-blue text-white font-bold text-[11px] flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <img
                    src={item.images[0]?.url || "/images/products/ac-gree.svg"}
                    alt={item.name}
                    className="w-10 h-10 rounded border border-bre-border bg-bre-surface p-1 object-contain shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="font-semibold text-bre-ink truncate">{item.name}</p>
                    <p className="text-[11px] text-bre-muted">
                      {item.brand.name} • {formatBDT(item.price)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => moveFeatured(idx, -1)}
                    disabled={idx === 0}
                    className="p-1.5 rounded border border-bre-border disabled:opacity-30"
                    title="Move up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveFeatured(idx, 1)}
                    disabled={idx === featuredQueue.length - 1}
                    className="p-1.5 rounded border border-bre-border disabled:opacity-30"
                    title="Move down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeFromFeatured(item.id)}
                    className="p-1.5 rounded border border-red-200 text-bre-red hover:bg-red-50"
                    title="Remove from featured"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 2. Hero Banner Slides & Timing */}
      <div className="grid lg:grid-cols-12 gap-6 pt-4 border-t border-bre-border">
        <div className="lg:col-span-5 bg-white border border-bre-border rounded-2xl p-5 space-y-4">
          <h2 className="font-display font-bold text-base text-bre-ink">
            Hero Banner Timing & Add Slide
          </h2>

          <div className="p-3 rounded-xl bg-bre-surface border border-bre-border space-y-3 text-xs">
            <label className="flex items-center justify-between font-semibold">
              <span>Auto-Rotate Hero Banners</span>
              <input
                type="checkbox"
                checked={heroConfig.autoRotate}
                onChange={(e) => setHeroConfig({ ...heroConfig, autoRotate: e.target.checked })}
              />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-semibold mb-1">Delay (ms)</label>
                <input
                  type="number"
                  min={1500}
                  max={20000}
                  step={500}
                  value={heroConfig.intervalMs}
                  onChange={(e) => setHeroConfig({ ...heroConfig, intervalMs: Number(e.target.value) })}
                  className="w-full h-8 px-2 rounded border border-bre-border bg-white tabular-nums"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Effect</label>
                <select
                  value={heroConfig.transitionType}
                  onChange={(e) =>
                    setHeroConfig({
                      ...heroConfig,
                      transitionType: e.target.value as "slide" | "fade" | "zoom-fade",
                    })
                  }
                  className="w-full h-8 px-2 rounded border border-bre-border bg-white"
                >
                  <option value="fade">Fade</option>
                  <option value="slide">Slide</option>
                  <option value="zoom-fade">Zoom + Fade</option>
                </select>
              </div>
            </div>
            <button
              type="button"
              onClick={() => saveConfig(heroConfig)}
              className="w-full h-8 rounded-lg bg-bre-ink text-white font-semibold"
            >
              Save Hero Timing
            </button>
          </div>

          <form onSubmit={createHeroSlide} className="space-y-3 text-xs pt-2 border-t border-bre-border">
            <p className="font-bold text-bre-ink">Add New Hero Banner</p>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Headline (e.g. Eid Refrigerator Sale)"
              className="w-full h-9 px-3 rounded-lg border border-bre-border"
            />
            <textarea
              rows={2}
              value={newSubtitle}
              onChange={(e) => setNewSubtitle(e.target.value)}
              placeholder="Subtitle..."
              className="w-full p-2.5 rounded-lg border border-bre-border"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={newBadge}
                onChange={(e) => setNewBadge(e.target.value)}
                placeholder="Badge text"
                className="h-9 px-3 rounded-lg border border-bre-border"
              />
              <input
                type="text"
                value={newCtaLabel}
                onChange={(e) => setNewCtaLabel(e.target.value)}
                placeholder="CTA label"
                className="h-9 px-3 rounded-lg border border-bre-border"
              />
            </div>
            <input
              type="text"
              value={newCtaHref}
              onChange={(e) => setNewCtaHref(e.target.value)}
              placeholder="Target link (/products/...)"
              className="w-full h-9 px-3 rounded-lg border border-bre-border"
            />
            <select
              value={newLinkedProductId}
              onChange={(e) => {
                setNewLinkedProductId(e.target.value);
                const found = allProducts.find((p) => p.id === e.target.value);
                if (found) {
                  setNewCtaHref(`/products`);
                  if (found.images[0]?.url) setNewImageUrl(found.images[0].url);
                }
              }}
              className="w-full h-9 px-3 rounded-lg border border-bre-border bg-white"
            >
              <option value="">Optional: Link to product</option>
              {allProducts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <ImageUploader label="Banner Visual" value={newImageUrl} onChange={setNewImageUrl} />
            <button type="submit" className="w-full h-9 rounded-lg bg-bre-red text-white font-semibold">
              Add Hero Slide
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 bg-white border border-bre-border rounded-2xl p-5 space-y-3">
          <h2 className="font-display font-bold text-base text-bre-ink">
            Active Hero Slides ({heroSlides.length})
          </h2>
          <div className="space-y-3">
            {heroSlides.map((slide) => (
              <div key={slide.id} className="p-3 rounded-xl border border-bre-border flex items-center gap-4">
                <img
                  src={slide.imageUrl}
                  alt={slide.title}
                  className="w-24 h-16 object-contain rounded bg-bre-surface border border-bre-border p-1 shrink-0"
                />
                <div className="min-w-0 flex-1 text-xs">
                  <span className="px-2 py-0.5 rounded bg-bre-blue text-white text-[10px] font-bold">
                    {slide.badgeText}
                  </span>
                  <p className="font-bold text-bre-ink mt-1 truncate">{slide.title}</p>
                  <p className="text-bre-muted truncate">{slide.subtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteHeroSlide(slide.id)}
                  className="p-2 rounded-lg border border-red-200 text-bre-red hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
