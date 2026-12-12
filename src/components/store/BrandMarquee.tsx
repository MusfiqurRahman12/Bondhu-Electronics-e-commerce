import React from "react";
import Link from "next/link";

export interface MarqueeBrand {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  tagline: string | null;
}

export function BrandMarquee({ brands }: { brands: MarqueeBrand[] }) {
  if (brands.length === 0) return null;

  // Duplicate list twice for seamless continuous CSS loop
  const track = [...brands, ...brands];

  return (
    <section className="py-7 bg-white border-b border-bre-border overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 mb-4 flex items-center justify-between">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-bre-blue">
            Authorized Multi-Brand Showroom
          </span>
          <h2 className="font-display font-bold text-base sm:text-lg text-bre-ink">
            Brands We Sell & Service
          </h2>
        </div>
        <Link href="/products" className="text-xs font-semibold text-bre-red hover:underline">
          View All Brands →
        </Link>
      </div>

      <div className="bre-marquee-wrapper relative overflow-hidden">
        <div className="bre-marquee-track gap-4 px-2">
          {track.map((brand, idx) => (
            <Link
              key={`${brand.id}-${idx}`}
              href={`/products?brand=${brand.slug}`}
              className="shrink-0 w-44 sm:w-48 h-20 rounded-xl border border-bre-border bg-bre-surface hover:bg-white hover:border-bre-blue transition-colors px-4 flex flex-col items-center justify-center text-center group"
            >
              {brand.logoUrl ? (
                <img
                  src={brand.logoUrl}
                  alt={brand.name}
                  className="max-h-8 w-auto object-contain mb-1"
                />
              ) : (
                <span className="font-display font-extrabold text-base tracking-tight text-bre-ink group-hover:text-bre-blue">
                  {brand.name.toUpperCase()}
                </span>
              )}
              {brand.tagline && (
                <span className="text-[10px] text-bre-muted truncate max-w-full">
                  {brand.tagline}
                </span>
              )}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
