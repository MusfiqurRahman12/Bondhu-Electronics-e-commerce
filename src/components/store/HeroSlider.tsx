"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";

export interface HeroSlideData {
  id: string;
  title: string;
  subtitle: string;
  badgeText: string;
  ctaLabel: string;
  ctaHref: string;
  imageUrl: string;
}

export interface SliderConfigData {
  autoRotate: boolean;
  intervalMs: number;
  transitionType: string; // slide | fade | zoom-fade
  transitionDurationMs: number;
  pauseOnHover: boolean;
  loop: boolean;
}

export function HeroSlider({
  slides,
  config,
}: {
  slides: HeroSlideData[];
  config: SliderConfigData;
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const count = slides.length;

  useEffect(() => {
    if (!config.autoRotate || count <= 1 || (config.pauseOnHover && paused)) return;
    const timer = setInterval(() => {
      setIndex((prev) => {
        if (prev + 1 < count) return prev + 1;
        return config.loop ? 0 : prev;
      });
    }, Math.max(1500, config.intervalMs));
    return () => clearInterval(timer);
  }, [config.autoRotate, config.intervalMs, config.loop, config.pauseOnHover, count, paused]);

  if (count === 0) return null;

  const active = slides[index % count];

  const goPrev = () => setIndex((prev) => (prev - 1 + count) % count);
  const goNext = () => setIndex((prev) => (prev + 1) % count);

  return (
    <section
      className="relative bg-bre-surface border-b border-bre-border overflow-hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-7 md:py-12">
        <div
          key={active.id}
          style={{ transitionDuration: `${config.transitionDurationMs}ms` }}
          className={`grid md:grid-cols-12 gap-6 md:gap-10 items-center transition-all ${
            config.transitionType === "zoom-fade" ? "animate-in fade-in" : ""
          }`}
        >
          <div className="md:col-span-7 space-y-4">
            <span className="inline-flex items-center px-2.5 py-1 rounded bg-bre-blue text-white text-[11px] font-bold uppercase tracking-wider">
              {active.badgeText}
            </span>
            <h1 className="font-display font-bold text-2xl sm:text-4xl lg:text-[42px] text-bre-ink leading-[1.15] tracking-tight">
              {active.title}
            </h1>
            <p className="text-sm sm:text-base text-bre-muted max-w-xl leading-relaxed">
              {active.subtitle}
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-3">
              <Link
                href={active.ctaHref}
                className="h-11 px-5 rounded-lg bg-bre-red hover:bg-bre-redHover text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <span>{active.ctaLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/services"
                className="h-11 px-5 rounded-lg bg-white border border-bre-border hover:border-bre-blue text-bre-ink text-sm font-semibold inline-flex items-center transition-colors"
              >
                Book Home Repair / Pickup
              </Link>
            </div>
          </div>

          <div className="md:col-span-5">
            <div className="bg-white border border-bre-border rounded-2xl p-4 sm:p-6 aspect-[4/3] flex items-center justify-center overflow-hidden">
              <img
                src={active.imageUrl}
                alt={active.title}
                className={`max-h-full w-full object-contain transition-transform ${
                  config.transitionType === "zoom-fade" ? "scale-[1.02]" : ""
                }`}
              />
            </div>
          </div>
        </div>

        {count > 1 && (
          <div className="mt-6 flex items-center justify-between">
            <div className="flex items-center gap-2">
              {slides.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setIndex(idx)}
                  aria-label={`Slide ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === index ? "w-8 bg-bre-red" : "w-2.5 bg-gray-300 hover:bg-gray-400"
                  }`}
                />
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous slide"
                className="w-9 h-9 rounded-lg bg-white border border-bre-border flex items-center justify-center hover:border-bre-blue text-bre-ink"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next slide"
                className="w-9 h-9 rounded-lg bg-white border border-bre-border flex items-center justify-center hover:border-bre-blue text-bre-ink"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
