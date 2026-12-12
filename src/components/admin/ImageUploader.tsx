"use client";

import React, { useState } from "react";
import { Upload } from "lucide-react";

export function ImageUploader({
  value,
  onChange,
  label = "Image URL or Upload",
  placeholder = "/uploads/... or https://...",
}: {
  value: string;
  onChange: (url: string) => void;
  label?: string;
  placeholder?: string;
}) {
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setErr(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || "Upload failed");
        return;
      }
      onChange(data.url);
    } catch {
      setErr("Upload failed");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-semibold text-bre-ink">{label}</label>
      <div className="flex gap-2">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="flex-1 h-9 px-3 rounded-lg border border-bre-border text-xs bg-white"
        />
        <label className="h-9 px-3 rounded-lg border border-bre-border bg-bre-surface hover:border-bre-blue text-xs font-semibold text-bre-ink inline-flex items-center gap-1.5 cursor-pointer shrink-0">
          <Upload className="w-3.5 h-3.5" />
          <span>{uploading ? "Uploading..." : "Upload"}</span>
          <input type="file" accept="image/*" className="hidden" onChange={handleFile} />
        </label>
      </div>
      {err && <p className="text-[11px] text-bre-red">{err}</p>}
      {value && (
        <div className="mt-1 flex items-center gap-2">
          <img
            src={value}
            alt="Preview"
            className="h-12 w-16 object-contain rounded border border-bre-border bg-bre-surface p-0.5"
          />
          <span className="text-[10px] text-bre-muted truncate">{value}</span>
        </div>
      )}
    </div>
  );
}
