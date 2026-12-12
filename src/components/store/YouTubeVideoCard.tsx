"use client";

import React, { useState } from "react";
import { Play } from "lucide-react";
import { getYoutubeThumb } from "@/lib/format";

interface YouTubeVideoCardProps {
  title: string;
  subtitle?: string;
  youtubeId: string;
  posterImageUrl?: string | null;
  categoryLabel?: string;
}

export function YouTubeVideoCard({
  title,
  subtitle,
  youtubeId,
  posterImageUrl,
  categoryLabel,
}: YouTubeVideoCardProps) {
  const [playing, setPlaying] = useState(false);
  const poster = posterImageUrl?.trim() || getYoutubeThumb(youtubeId);

  return (
    <div className="bg-white border border-bre-border rounded-xl overflow-hidden flex flex-col">
      <div className="relative aspect-video bg-slate-950 overflow-hidden">
        {playing ? (
          <iframe
            src={`https://www.youtube.com/embed/${youtubeId}?autoplay=1&rel=0`}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="w-full h-full border-0"
          />
        ) : (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            className="group relative w-full h-full block text-left"
            aria-label={`Play video: ${title}`}
          >
            <img
              src={poster}
              alt={title}
              className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
            />
            <div className="absolute inset-0 bg-black/25 group-hover:bg-black/35 transition-colors flex items-center justify-center">
              <div className="w-14 h-14 rounded-full bg-bre-red text-white flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform">
                <Play className="w-6 h-6 fill-white ml-0.5" />
              </div>
            </div>
            {categoryLabel && (
              <span className="absolute top-3 left-3 px-2.5 py-1 rounded bg-white/95 text-bre-blue text-[10px] font-bold uppercase tracking-wider">
                {categoryLabel.replace("_", " ")}
              </span>
            )}
          </button>
        )}
      </div>
      <div className="p-4 flex-1">
        <h3 className="font-display font-bold text-sm text-bre-ink leading-snug">{title}</h3>
        {subtitle && <p className="mt-1 text-xs text-bre-muted leading-relaxed line-clamp-2">{subtitle}</p>}
      </div>
    </div>
  );
}
