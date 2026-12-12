"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2, Video, Wrench } from "lucide-react";
import { ImageUploader } from "@/components/admin/ImageUploader";
import { extractYoutubeId, getYoutubeThumb } from "@/lib/format";

interface ServiceTicket {
  id: string;
  ticketNumber: string;
  customerName: string;
  phone: string;
  serviceMode: string;
  applianceType: string;
  brandName: string;
  issueDescription: string;
  mirpurArea: string;
  address: string;
  preferredDate: string;
  preferredSlot: string;
  status: string;
  estimatedCost: number | null;
  adminNotes: string;
}

interface VideoRow {
  id: string;
  title: string;
  subtitle: string;
  youtubeUrl: string;
  youtubeId: string;
  posterImageUrl: string | null;
  category: string;
  sortOrder: number;
  isActive: boolean;
}

export default function AdminServicesPage() {
  const [tab, setTab] = useState<"TICKETS" | "VIDEOS">("TICKETS");
  const [tickets, setTickets] = useState<ServiceTicket[]>([]);
  const [videos, setVideos] = useState<VideoRow[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  // New Video form
  const [vTitle, setVTitle] = useState("");
  const [vSubtitle, setVSubtitle] = useState("");
  const [vUrl, setVUrl] = useState("");
  const [vPoster, setVPoster] = useState("");
  const [vCategory, setVCategory] = useState<"REPAIR" | "HOME_PICKUP" | "INSTALLATION" | "SHOWROOM">("REPAIR");

  // Editing poster override inline
  const [editVideoId, setEditVideoId] = useState<string | null>(null);
  const [editPoster, setEditPoster] = useState("");
  const [editYtUrl, setEditYtUrl] = useState("");

  const load = async () => {
    const [sRes, vRes] = await Promise.all([fetch("/api/services"), fetch("/api/videos")]);
    const [sData, vData] = await Promise.all([sRes.json(), vRes.json()]);
    setTickets(sData.services || []);
    setVideos(vData.videos || []);
  };

  useEffect(() => {
    load();
  }, []);

  const updateTicket = async (id: string, patch: Record<string, unknown>) => {
    await fetch(`/api/services/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    load();
  };

  const createVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const res = await fetch("/api/videos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: vTitle,
        subtitle: vSubtitle,
        youtubeUrl: vUrl,
        posterImageUrl: vPoster || null,
        category: vCategory,
        sortOrder: videos.length + 1,
        isActive: true,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || "Invalid YouTube link");
      return;
    }
    setVTitle("");
    setVSubtitle("");
    setVUrl("");
    setVPoster("");
    setMsg("Repair/service video added to storefront.");
    load();
  };

  const saveVideoOverride = async (id: string) => {
    const res = await fetch(`/api/videos/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        youtubeUrl: editYtUrl,
        posterImageUrl: editPoster || null,
      }),
    });
    if (res.ok) {
      setEditVideoId(null);
      setMsg("Updated video link and custom iframe poster image.");
      load();
    }
  };

  const deleteVideo = async (id: string) => {
    await fetch(`/api/videos/${id}`, { method: "DELETE" });
    load();
  };

  const previewYtId = extractYoutubeId(vUrl);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-2xl text-bre-ink">
            Repairs, Mirpur Home Pickup & YouTube Videos
          </h1>
          <p className="text-xs text-bre-muted">
            Coordinate technician visits / Mirpur pickups and manage YouTube repair videos with custom iframe thumbnail images.
          </p>
        </div>

        <div className="flex gap-2 text-xs">
          <button
            type="button"
            onClick={() => setTab("TICKETS")}
            className={`h-9 px-4 rounded-lg border font-semibold inline-flex items-center gap-1.5 ${
              tab === "TICKETS" ? "bg-bre-blue text-white border-bre-blue" : "bg-white border-bre-border"
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>Repair & Pickup Tickets ({tickets.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("VIDEOS")}
            className={`h-9 px-4 rounded-lg border font-semibold inline-flex items-center gap-1.5 ${
              tab === "VIDEOS" ? "bg-bre-blue text-white border-bre-blue" : "bg-white border-bre-border"
            }`}
          >
            <Video className="w-3.5 h-3.5" />
            <span>YouTube Videos & Posters ({videos.length})</span>
          </button>
        </div>
      </div>

      {msg && (
        <div className="px-4 py-2.5 rounded-lg bg-blue-50 border border-blue-200 text-xs font-semibold text-bre-blue">
          {msg}
        </div>
      )}

      {tab === "TICKETS" ? (
        <div className="space-y-3">
          {tickets.map((t) => (
            <div key={t.id} className="bg-white border border-bre-border rounded-xl p-4 space-y-3 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-display font-bold text-sm text-bre-ink">{t.ticketNumber}</span>
                    <span className="px-2 py-0.5 rounded bg-blue-50 text-bre-blue font-bold">
                      {t.serviceMode.replace("_", " ")}
                    </span>
                    {t.mirpurArea && (
                      <span className="px-2 py-0.5 rounded bg-bre-surface border border-bre-border font-semibold">
                        {t.mirpurArea}
                      </span>
                    )}
                  </div>
                  <p className="font-semibold text-bre-ink mt-1">
                    {t.brandName} {t.applianceType} — {t.customerName} ({t.phone})
                  </p>
                  <p className="text-bre-muted">{t.address}</p>
                  <p className="mt-1 text-bre-ink">Issue: {t.issueDescription}</p>
                </div>

                <div className="space-y-2 min-w-[200px]">
                  <select
                    value={t.status}
                    onChange={(e) => updateTicket(t.id, { status: e.target.value })}
                    className="w-full h-8 px-2.5 rounded-lg border border-bre-border bg-white font-semibold"
                  >
                    <option value="PENDING">PENDING</option>
                    <option value="CONFIRMED">CONFIRMED</option>
                    <option value="TECHNICIAN_ASSIGNED">TECHNICIAN ASSIGNED</option>
                    <option value="PICKED_UP">PICKED UP (MIRPUR)</option>
                    <option value="IN_REPAIR">IN REPAIR</option>
                    <option value="COMPLETED">COMPLETED</option>
                    <option value="CANCELLED">CANCELLED</option>
                  </select>
                  <p className="text-[11px] text-bre-muted text-right">
                    {t.preferredDate} • {t.preferredSlot}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={createVideo}
            className="lg:col-span-5 bg-white border border-bre-border rounded-2xl p-5 space-y-3 text-xs"
          >
            <h2 className="font-display font-bold text-base text-bre-ink">
              Add YouTube Repair / Pickup Video
            </h2>
            <div>
              <label className="block font-semibold mb-1">Video Title *</label>
              <input
                type="text"
                required
                value={vTitle}
                onChange={(e) => setVTitle(e.target.value)}
                placeholder="e.g. AC Master Servicing in Mirpur"
                className="w-full h-9 px-3 rounded-lg border border-bre-border"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Subtitle / Description</label>
              <textarea
                rows={2}
                value={vSubtitle}
                onChange={(e) => setVSubtitle(e.target.value)}
                className="w-full p-2.5 rounded-lg border border-bre-border"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">YouTube Video Link *</label>
              <input
                type="text"
                required
                value={vUrl}
                onChange={(e) => setVUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className="w-full h-9 px-3 rounded-lg border border-bre-border"
              />
              {previewYtId && (
                <p className="text-[11px] text-emerald-700 mt-1">
                  Parsed YouTube ID: <span className="font-mono font-bold">{previewYtId}</span>
                </p>
              )}
            </div>
            <ImageUploader
              label="Custom Iframe Poster Image (Overrides YouTube Thumbnail)"
              value={vPoster}
              onChange={setVPoster}
            />
            <div>
              <label className="block font-semibold mb-1">Video Category</label>
              <select
                value={vCategory}
                onChange={(e) =>
                  setVCategory(e.target.value as "REPAIR" | "HOME_PICKUP" | "INSTALLATION" | "SHOWROOM")
                }
                className="w-full h-9 px-3 rounded-lg border border-bre-border bg-white"
              >
                <option value="REPAIR">Repairing</option>
                <option value="HOME_PICKUP">Mirpur Home Pickup</option>
                <option value="INSTALLATION">Installation</option>
                <option value="SHOWROOM">Showroom Tour</option>
              </select>
            </div>
            <button
              type="submit"
              className="w-full h-9 rounded-lg bg-bre-red text-white font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Publish Video</span>
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {videos.map((v) => (
              <div key={v.id} className="bg-white border border-bre-border rounded-xl p-4 space-y-3 text-xs">
                <div className="flex items-start gap-4">
                  <img
                    src={v.posterImageUrl || getYoutubeThumb(v.youtubeId)}
                    alt={v.title}
                    className="w-32 h-20 object-cover rounded-lg border border-bre-border shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <span className="px-2 py-0.5 rounded bg-bre-surface border border-bre-border text-[10px] font-bold">
                      {v.category}
                    </span>
                    <p className="font-display font-bold text-sm text-bre-ink mt-1">{v.title}</p>
                    <p className="text-bre-muted truncate">{v.youtubeUrl}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditVideoId(editVideoId === v.id ? null : v.id);
                        setEditYtUrl(v.youtubeUrl);
                        setEditPoster(v.posterImageUrl || "");
                      }}
                      className="px-2.5 py-1 rounded border border-bre-border font-semibold hover:border-bre-blue"
                    >
                      Change Image / Link
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteVideo(v.id)}
                      className="p-1.5 rounded border border-red-200 text-bre-red hover:bg-red-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {editVideoId === v.id && (
                  <div className="p-3 rounded-lg bg-bre-surface border border-bre-border space-y-2.5">
                    <input
                      type="text"
                      value={editYtUrl}
                      onChange={(e) => setEditYtUrl(e.target.value)}
                      placeholder="YouTube URL"
                      className="w-full h-8 px-2.5 rounded border border-bre-border bg-white"
                    />
                    <ImageUploader
                      label="Custom Poster / Iframe Image"
                      value={editPoster}
                      onChange={setEditPoster}
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditVideoId(null)}
                        className="h-8 px-3 rounded border border-bre-border bg-white"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => saveVideoOverride(v.id)}
                        className="h-8 px-3 rounded bg-bre-blue text-white font-semibold"
                      >
                        Save Changes
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
