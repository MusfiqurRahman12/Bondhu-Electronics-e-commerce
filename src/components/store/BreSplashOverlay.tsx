"use client";

import React, { useCallback, useEffect, useState } from "react";
import { BreLoader } from "./BreLoader";

const SPLASH_KEY = "bre_splash_seen";

/**
 * Plays the BRE branded loader once per browser tab session on initial entry
 * without triggering hydration mismatches or re-running on Next.js route changes.
 */
export function BreSplashOverlay() {
  const [fading, setFading] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  const finishSplash = useCallback(() => {
    try {
      sessionStorage.setItem(SPLASH_KEY, "1");
    } catch {
      // Ignore storage failures in restricted browsing modes
    }
    document.documentElement.dataset.breSplash = "done";
    setFading(true);
  }, []);

  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem(SPLASH_KEY) === "1";
    } catch {
      seen = false;
    }

    if (seen) {
      document.documentElement.dataset.breSplash = "done";
      setDismissed(true);
      return;
    }

    // Safety net: ensure overlay never stays stuck if animation pauses in a background tab
    const maxTimeout = setTimeout(finishSplash, 2600);
    return () => clearTimeout(maxTimeout);
  }, [finishSplash]);

  useEffect(() => {
    if (!fading) return;
    const timer = setTimeout(() => setDismissed(true), 320);
    return () => clearTimeout(timer);
  }, [fading]);

  if (dismissed) return null;

  return (
    <div
      id="bre-splash-root"
      onClick={finishSplash}
      className={`fixed inset-0 z-[9999] bg-white transition-opacity duration-300 ${
        fading ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      <BreLoader mode="splash" onComplete={finishSplash} />
    </div>
  );
}
