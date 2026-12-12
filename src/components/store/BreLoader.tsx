"use client";

import React, { useEffect, useRef } from "react";

interface BreLoaderProps {
  mode?: "splash" | "route";
  onComplete?: () => void;
}

/**
 * Branded BRE loader matching the HyperFrames logo-loader choreography:
 * radial #1E2574 glow, #1E2574 -> #E61D2B -> #1E2574 conic ring sweep,
 * synchronized orbital dot, focus-resolved BRE logo, completion pulse wave,
 * and tabular LOADING 0% -> READY · 100% readout.
 */
export function BreLoader({ mode = "route", onComplete }: BreLoaderProps) {
  const conicRef = useRef<HTMLDivElement>(null);
  const orbitRef = useRef<HTMLDivElement>(null);
  const discRef = useRef<HTMLDivElement>(null);
  const pulseRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);
  const statusTextRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (mode !== "splash") return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      onComplete?.();
      return;
    }

    const sweepDurationMs = 1250;
    const holdAfterPulseMs = 320;
    let rafId = 0;
    let holdTimer: ReturnType<typeof setTimeout> | undefined;
    let startTime = 0;
    let pulseTriggered = false;

    // EaseInOutQuad matches power2.inOut feel from the HyperFrames timeline
    const easeInOutQuad = (t: number) =>
      t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

    const tick = (now: number) => {
      if (!startTime) startTime = now;
      const raw = Math.min(1, (now - startTime) / sweepDurationMs);
      const eased = easeInOutQuad(raw);
      const pct = Math.round(eased * 100);
      const deg = eased * 360;

      if (conicRef.current) {
        conicRef.current.style.setProperty("--bre-ring-progress", `${(eased * 100).toFixed(2)}%`);
      }
      if (orbitRef.current) {
        orbitRef.current.style.transform = `rotate(${deg.toFixed(2)}deg)`;
        orbitRef.current.style.opacity = raw >= 0.96 ? String(Math.max(0, (1 - raw) / 0.04)) : "0.95";
      }
      if (statusTextRef.current) {
        statusTextRef.current.textContent = pct >= 100 ? "READY · 100%" : `LOADING ${pct}%`;
      }
      if (dotRef.current) {
        dotRef.current.style.backgroundColor = pct >= 100 ? "#1E2574" : "#E61D2B";
      }

      if (raw < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else if (!pulseTriggered) {
        pulseTriggered = true;
        discRef.current?.classList.add("bre-disc-pulse-active");
        pulseRef.current?.classList.add("bre-pulse-wave-active");
        holdTimer = setTimeout(() => {
          onComplete?.();
        }, holdAfterPulseMs);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      if (holdTimer) clearTimeout(holdTimer);
    };
  }, [mode, onComplete]);

  const isSplash = mode === "splash";

  return (
    <div
      className="relative w-full h-full flex flex-col items-center justify-center px-5 py-8 select-none overflow-hidden bg-white"
      style={{
        backgroundImage:
          "radial-gradient(circle at 50% 42%, rgba(30, 37, 116, 0.055) 0%, rgba(255, 255, 255, 0) 58%)",
      }}
      role="status"
      aria-live="polite"
      aria-label="Loading Bondhu Refrigeration and Electronics"
    >
      <div className="flex flex-col items-center justify-center gap-6 sm:gap-8 max-w-xl w-full">
        {/* Ring & Logo Bezel */}
        <div
          className="bre-loader-ring-wrap relative aspect-square flex items-center justify-center shrink-0"
          style={{
            width: "clamp(152px, 34vmin, 232px)",
            ["--bre-ring-thick" as string]: "3.6%",
          }}
        >
          {/* Expanding pulse wave (triggers on 100% completion in splash mode) */}
          <div
            ref={pulseRef}
            className="absolute inset-0 rounded-full border-2 border-[#1E2574] opacity-0 pointer-events-none"
            aria-hidden="true"
          />

          {/* Base ring track */}
          <div
            className="bre-conic-mask absolute inset-0 rounded-full bg-[#E5E7EB]"
            aria-hidden="true"
          />

          {/* Conic gradient sweep ring */}
          <div
            ref={conicRef}
            className={`bre-conic-mask absolute inset-0 rounded-full ${
              isSplash ? "" : "bre-route-ring"
            }`}
            style={{
              ["--bre-ring-progress" as string]: isSplash ? "0%" : "35%",
              background:
                "conic-gradient(from 0deg, #1E2574 0%, #E61D2B calc(var(--bre-ring-progress) * 0.5), #1E2574 var(--bre-ring-progress), transparent var(--bre-ring-progress) 100%)",
            }}
            aria-hidden="true"
          />

          {/* Synchronized orbital leading dot */}
          <div
            ref={orbitRef}
            className={`absolute pointer-events-none rounded-full ${
              isSplash ? "" : "bre-route-orbit"
            }`}
            style={{ inset: "-3.6%" }}
            aria-hidden="true"
          >
            <div
              className="absolute top-0 left-1/2 rounded-full bg-[#E61D2B]"
              style={{
                width: "3.6%",
                aspectRatio: "1",
                transform: "translate(-50%, 48%)",
                boxShadow: "0 0 10px rgba(230, 29, 43, 0.45)",
              }}
            />
          </div>

          {/* Inner white disc + BRE logo */}
          <div
            ref={discRef}
            className="relative z-10 w-[85%] h-[85%] rounded-full bg-white flex items-center justify-center p-[11.5%]"
            style={{
              boxShadow:
                "0 12px 36px rgba(30, 37, 116, 0.08), inset 0 0 0 1px rgba(30, 37, 116, 0.08)",
            }}
          >
            <img
              src="/images/bre-logo.png"
              alt="Bondhu Refrigeration & Electronics"
              className="bre-loader-logo w-full h-auto object-contain block"
              loading="eager"
              decoding="sync"
            />
          </div>
        </div>

        {/* Status Pill + Storefront Lockup */}
        <div className="bre-loader-meta flex flex-col items-center text-center gap-2.5 sm:gap-3 px-2">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#1E2574]/[0.06] border border-[#1E2574]/15 text-[#1E2574] text-xs sm:text-sm font-bold tracking-[0.08em] tabular-nums">
            <span
              ref={dotRef}
              className="w-2 h-2 rounded-full bg-[#E61D2B] shrink-0 transition-colors duration-200"
              aria-hidden="true"
            />
            <span ref={statusTextRef}>{isSplash ? "LOADING 0%" : "LOADING STOREFRONT"}</span>
          </div>

          <p className="font-display text-base sm:text-xl md:text-2xl font-bold tracking-[0.045em] text-[#1E2574] leading-snug text-balance">
            BONDHU REFRIGERATION &amp; ELECTRONICS
          </p>

          <p className="text-[11px] sm:text-xs md:text-sm font-medium tracking-[0.12em] text-[#4B5563] leading-relaxed text-balance">
            SALES · REPAIR · MIRPUR HOME PICKUP
          </p>
        </div>
      </div>
    </div>
  );
}
