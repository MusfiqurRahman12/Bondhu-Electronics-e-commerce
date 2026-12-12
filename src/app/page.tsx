import React from "react";
import Link from "next/link";
import {
  Wind,
  Refrigerator,
  Tv,
  WashingMachine,
  Microwave,
  Zap,
  ShieldCheck,
  Truck,
  Wrench,
  MapPin,
  Phone,
  ArrowRight,
  Package,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getStoreSettings } from "@/lib/settings";
import { formatBDT } from "@/lib/format";
import { expireOverdueUsedListings } from "@/lib/secondHand";
import { StoreShell } from "@/components/store/StoreShell";
import { HeroSlider, type SliderConfigData } from "@/components/store/HeroSlider";
import { BrandMarquee } from "@/components/store/BrandMarquee";
import { FeaturedProductSlider } from "@/components/store/FeaturedProductSlider";
import { ProductCard } from "@/components/store/ProductCard";
import { YouTubeVideoCard } from "@/components/store/YouTubeVideoCard";

export const dynamic = "force-dynamic";

function CategoryIcon({ name }: { name: string }) {
  const cls = "w-5 h-5 text-bre-blue";
  switch (name) {
    case "Wind":
      return <Wind className={cls} />;
    case "Refrigerator":
      return <Refrigerator className={cls} />;
    case "Tv":
      return <Tv className={cls} />;
    case "WashingMachine":
      return <WashingMachine className={cls} />;
    case "Microwave":
      return <Microwave className={cls} />;
    case "Zap":
      return <Zap className={cls} />;
    default:
      return <Package className={cls} />;
  }
}

export default async function HomePage() {
  await expireOverdueUsedListings();

  const [settings, heroSlides, sliderConfigs, brands, categories, featuredProducts, latestProducts, usedProducts, videos] =
    await Promise.all([
      getStoreSettings(),
      prisma.heroSlide.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
      prisma.sliderConfig.findMany(),
      prisma.brand.findMany({
        where: { isActive: true, showInMarquee: true },
        orderBy: { sortOrder: "asc" },
      }),
      prisma.category.findMany({
        where: { isActive: true, parentId: null },
        orderBy: { sortOrder: "asc" },
        include: {
          children: { where: { isActive: true }, orderBy: { sortOrder: "asc" } },
          _count: { select: { products: true } },
        },
      }),
      prisma.product.findMany({
        where: { isFeatured: true, isActive: true, isArchived: false },
        orderBy: [{ featuredOrder: "asc" }, { createdAt: "desc" }],
        include: {
          brand: true,
          category: true,
          images: { orderBy: { sortOrder: "asc" } },
          variants: { where: { isActive: true }, orderBy: { sortOrder: "asc" } },
        },
      }),
      prisma.product.findMany({
        where: { isActive: true, isArchived: false },
        take: 8,
        orderBy: [{ featuredOrder: "asc" }, { createdAt: "desc" }],
        include: {
          brand: true,
          category: true,
          images: { orderBy: { sortOrder: "asc" } },
          variants: { where: { isActive: true }, orderBy: { sortOrder: "asc" } },
        },
      }),
      prisma.usedProduct.findMany({
        where: { status: "ACTIVE", stock: { gt: 0 } },
        take: 4,
        orderBy: { createdAt: "desc" },
        include: {
          category: true,
          images: { orderBy: { sortOrder: "asc" } },
        },
      }),
      prisma.serviceVideo.findMany({
        where: { isActive: true },
        take: 3,
        orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      }),
    ]);

  const defaultSliderConfig: SliderConfigData = {
    autoRotate: true,
    intervalMs: 4500,
    transitionType: "slide",
    transitionDurationMs: 500,
    pauseOnHover: true,
    loop: true,
  };

  const heroConfig =
    sliderConfigs.find((c) => c.key === "HERO_SLIDER") || { ...defaultSliderConfig, intervalMs: 5000 };
  const featuredConfig =
    sliderConfigs.find((c) => c.key === "FEATURED_SLIDER") || { ...defaultSliderConfig, intervalMs: 4000 };

  return (
    <StoreShell>
      {/* 1. Dynamic Hero Slider */}
      <HeroSlider slides={heroSlides} config={heroConfig} />

      {/* 2. Infinite Brand Loop Marquee */}
      <BrandMarquee brands={brands} />

      {/* 3. Dynamic Categories & Subcategories */}
      <section className="py-10 bg-bre-surface border-b border-bre-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-end justify-between mb-5">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-bre-blue">
                Browse Departments
              </span>
              <h2 className="font-display font-bold text-xl sm:text-2xl text-bre-ink">
                Shop by Category
              </h2>
            </div>
            <Link href="/products" className="text-xs font-semibold text-bre-red hover:underline">
              All Categories →
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="bg-white border border-bre-border rounded-xl p-4 hover:border-bre-blue transition-colors flex flex-col justify-between"
              >
                <div>
                  <Link
                    href={`/products?category=${cat.slug}`}
                    className="w-10 h-10 rounded-lg bg-bre-surface border border-bre-border flex items-center justify-center mb-3"
                  >
                    <CategoryIcon name={cat.iconName} />
                  </Link>
                  <Link
                    href={`/products?category=${cat.slug}`}
                    className="font-display font-bold text-sm text-bre-ink hover:text-bre-blue block leading-snug"
                  >
                    {cat.name}
                  </Link>
                  {cat.children.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {cat.children.slice(0, 3).map((sub) => (
                        <Link
                          key={sub.id}
                          href={`/products?category=${cat.slug}&subcategory=${sub.slug}`}
                          className="text-[10px] text-bre-muted hover:text-bre-red bg-bre-surface px-1.5 py-0.5 rounded"
                        >
                          {sub.name}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
                <Link
                  href={`/products?category=${cat.slug}`}
                  className="mt-3 text-[11px] font-semibold text-bre-blue hover:underline inline-flex items-center gap-1"
                >
                  <span>{cat._count.products} items</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Auto-Rotating Featured Product Slider */}
      <FeaturedProductSlider products={featuredProducts} config={featuredConfig} />

      {/* 5. Latest & Popular Electronics Grid */}
      <section className="py-10 bg-bre-surface border-b border-bre-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-end justify-between mb-5">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-bre-red">
                Genuine Stock • Official Warranty
              </span>
              <h2 className="font-display font-bold text-xl sm:text-2xl text-bre-ink">
                Popular Electronics & Appliances
              </h2>
            </div>
            <Link
              href="/products"
              className="text-xs font-semibold text-bre-blue hover:underline inline-flex items-center gap-1"
            >
              <span>View Full Catalog</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {latestProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* 5b. Second-Hand & Used Electronics Market Spotlight */}
      <section className="py-10 bg-white border-b border-bre-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-bre-blue">
                Client & Verified Pre-Owned Stock
              </span>
              <h2 className="font-display font-bold text-xl sm:text-2xl text-bre-ink">
                Second-Hand Electronics Market
              </h2>
              <p className="text-xs sm:text-sm text-bre-muted mt-0.5">
                Used ACs, Fridges, TVs & Washers with live inventory — or sell yours directly.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/second-hand/sell"
                className="h-9 px-4 rounded-lg bg-bre-red hover:bg-bre-redHover text-white text-xs font-semibold inline-flex items-center"
              >
                Sell Used Item
              </Link>
              <Link
                href="/second-hand"
                className="h-9 px-4 rounded-lg border border-bre-border hover:border-bre-blue text-xs font-semibold text-bre-ink inline-flex items-center gap-1"
              >
                <span>Browse All Used</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {usedProducts.length > 0 && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {usedProducts.map((u) => (
                <Link
                  key={u.id}
                  href={`/second-hand/${u.slug}`}
                  className="bg-bre-surface border border-bre-border rounded-xl overflow-hidden hover:border-bre-blue transition-colors flex flex-col"
                >
                  <div className="relative bg-white aspect-[4/3] p-3 flex items-center justify-center">
                    <img
                      src={u.images[0]?.url || "/images/products/ac-gree.svg"}
                      alt={u.productName}
                      className="max-h-full w-auto object-contain"
                    />
                    <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-bre-ink text-white text-[9px] font-bold">
                      {u.conditionGrade}
                    </span>
                    <span
                      className={`absolute top-2 right-2 px-1.5 py-0.5 rounded text-[9px] font-bold ${
                        u.isNegotiable ? "bg-emerald-600 text-white" : "bg-bre-surface text-bre-ink border border-bre-border"
                      }`}
                    >
                      {u.isNegotiable ? "Negotiable" : "Fixed"}
                    </span>
                  </div>
                  <div className="p-3 space-y-1">
                    <p className="text-[10px] font-bold uppercase text-bre-blue">{u.category.name}</p>
                    <p className="font-display font-bold text-xs sm:text-sm text-bre-ink line-clamp-1">
                      {u.productName}
                    </p>
                    <p className="text-[11px] text-bre-muted font-mono truncate">{u.modelName}</p>
                    <div className="pt-1 flex items-center justify-between">
                      <span className="font-display font-bold text-sm sm:text-base text-bre-red tabular-nums">
                        {formatBDT(u.askingPrice)}
                      </span>
                      <span className="text-[10px] text-emerald-700 font-semibold">{u.stock} left</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 6. Home Repair, Mirpur Pickup & Video Showcase */}
      <section className="py-12 bg-white border-b border-bre-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-bre-red">
                Bondhu Servicing Center
              </span>
              <h2 className="font-display font-bold text-xl sm:text-2xl text-bre-ink">
                Home Repairing & Free Mirpur Appliance Pickup
              </h2>
              <p className="mt-1 text-sm text-bre-muted max-w-2xl">
                Need AC gas refill, refrigerator compressor repair, or TV/washer servicing? Book our technician to your doorstep or request pickup across Mirpur.
              </p>
            </div>
            <Link
              href="/services"
              className="h-10 px-5 rounded-lg bg-bre-blue hover:bg-bre-blueDark text-white text-xs font-semibold inline-flex items-center gap-2 self-start md:self-auto"
            >
              <Wrench className="w-4 h-4" />
              <span>Book Repair / Mirpur Pickup</span>
            </Link>
          </div>

          {/* 3 Service Modes */}
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="p-5 rounded-xl border border-bre-border bg-bre-surface">
              <Wrench className="w-5 h-5 text-bre-red mb-2.5" />
              <h3 className="font-display font-bold text-sm text-bre-ink">Home Repairing Service</h3>
              <p className="mt-1 text-xs text-bre-muted leading-relaxed">
                On-site AC jet wash, installation, gas charging, fridge & washing machine inspection at your home.
              </p>
            </div>
            <div className="p-5 rounded-xl border border-bre-border bg-bre-surface">
              <Truck className="w-5 h-5 text-bre-blue mb-2.5" />
              <h3 className="font-display font-bold text-sm text-bre-ink">Mirpur Area Home Pickup</h3>
              <p className="mt-1 text-xs text-bre-muted leading-relaxed">
                Doorstep pickup & safe return across Mirpur 1, 2, 6, 10, 11, 12, Pallabi & Eastern Housing.
              </p>
            </div>
            <div className="p-5 rounded-xl border border-bre-border bg-bre-surface">
              <ShieldCheck className="w-5 h-5 text-emerald-700 mb-2.5" />
              <h3 className="font-display font-bold text-sm text-bre-ink">Certified Diagnostics & Warranty</h3>
              <p className="mt-1 text-xs text-bre-muted leading-relaxed">
                Transparent cost estimate before repair, genuine spare parts, and digital service ticket tracking.
              </p>
            </div>
          </div>

          {/* Dynamic YouTube Repair Videos with Admin-customizable poster */}
          {videos.length > 0 && (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {videos.map((v) => (
                <YouTubeVideoCard
                  key={v.id}
                  title={v.title}
                  subtitle={v.subtitle}
                  youtubeId={v.youtubeId}
                  posterImageUrl={v.posterImageUrl}
                  categoryLabel={v.category}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 7. Real Showroom & Trust Section */}
      <section className="py-10 bg-bre-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-6 grid grid-cols-2 gap-3">
            <img
              src="/images/showroom-open.jpg"
              alt="Bondhu Refrigeration & Electronics Mirpur Showroom"
              className="w-full h-48 sm:h-56 object-cover rounded-xl border border-bre-border"
            />
            <img
              src="/images/showroom-signboard.jpg"
              alt="Bondhu Refrigeration & Electronics Signboard"
              className="w-full h-48 sm:h-56 object-cover rounded-xl border border-bre-border"
            />
          </div>
          <div className="lg:col-span-6 space-y-3.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-bre-blue">
              Visit Our Physical Showroom
            </span>
            <h2 className="font-display font-bold text-xl sm:text-2xl text-bre-ink">
              {settings.storeName}
            </h2>
            <p className="text-sm text-bre-muted leading-relaxed">
              Every online order is backed by our physical Mirpur showroom and dedicated servicing center. Inspect appliances in person, get expert sizing advice, or claim fast local warranty support.
            </p>
            <div className="space-y-2 text-xs text-bre-ink pt-1">
              <p className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-bre-red shrink-0 mt-0.5" />
                <span>{settings.address}</span>
              </p>
              <p className="flex items-center gap-2 font-semibold">
                <Phone className="w-4 h-4 text-bre-blue shrink-0" />
                <span>
                  {settings.phonePrimary} • {settings.phoneSecondary}
                </span>
              </p>
            </div>
          </div>
        </div>
      </section>
    </StoreShell>
  );
}
