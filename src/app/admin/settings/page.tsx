"use client";

import React, { useEffect, useState } from "react";
import { Save, ShieldAlert } from "lucide-react";
import { ImageUploader } from "@/components/admin/ImageUploader";
import type { StoreSettings } from "@/lib/settings";

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [areasText, setAreasText] = useState("");
  const [forbidden, setForbidden] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([fetch("/api/auth/me"), fetch("/api/settings")]).then(async ([meRes, sRes]) => {
      const me = await meRes.json();
      if (me.user?.role !== "ADMIN") {
        setForbidden(true);
        return;
      }
      const s = await sRes.json();
      if (s.settings) {
        setSettings(s.settings);
        setAreasText((s.settings.mirpurAreas || []).join(", "));
      }
    });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setMsg(null);
    try {
      const payload = {
        ...settings,
        mirpurAreas: areasText
          .split(",")
          .map((a) => a.trim())
          .filter(Boolean),
      };
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.status === 403) {
        setForbidden(true);
        return;
      }
      const data = await res.json();
      if (res.ok) {
        setSettings(data.settings);
        setMsg("Payment & Store settings saved.");
      }
    } finally {
      setSaving(false);
    }
  };

  if (forbidden) {
    return (
      <div className="bg-white border border-red-200 rounded-2xl p-8 text-center space-y-2">
        <ShieldAlert className="w-10 h-10 text-bre-red mx-auto" />
        <h1 className="font-display font-bold text-lg text-bre-ink">Super Admin Access Only</h1>
        <p className="text-xs text-bre-muted">
          Only the Super Admin can configure payment gateways, Bangla QR image, and delivery charges.
        </p>
      </div>
    );
  }

  if (!settings) return <div className="text-sm text-bre-muted">Loading settings...</div>;

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-bold text-2xl text-bre-ink">
            Payment Gateways & Store Settings
          </h1>
          <p className="text-xs text-bre-muted">
            Configure Visa, MasterCard, Bangla QR (Pubali Bank), delivery zones, and Mirpur showroom details.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="h-10 px-5 rounded-lg bg-bre-red text-white text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? "Saving..." : "Save Settings"}</span>
        </button>
      </div>

      {msg && (
        <div className="px-4 py-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
          {msg}
        </div>
      )}

      {/* Payment Channels */}
      <div className="bg-white border border-bre-border rounded-2xl p-5 space-y-4 text-xs">
        <h2 className="font-display font-bold text-base text-bre-ink">Active Checkout Payment Gateways</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="p-3 rounded-xl border border-bre-border flex items-center gap-2 font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={settings.enableVisa}
              onChange={(e) => setSettings({ ...settings, enableVisa: e.target.checked })}
            />
            <span>VISA Card (SSLCommerz)</span>
          </label>
          <label className="p-3 rounded-xl border border-bre-border flex items-center gap-2 font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={settings.enableMastercard}
              onChange={(e) => setSettings({ ...settings, enableMastercard: e.target.checked })}
            />
            <span>MasterCard (SSLCommerz)</span>
          </label>
          <label className="p-3 rounded-xl border border-bre-border flex items-center gap-2 font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={settings.enableBanglaQr}
              onChange={(e) => setSettings({ ...settings, enableBanglaQr: e.target.checked })}
            />
            <span>Bangla QR</span>
          </label>
          <label className="p-3 rounded-xl border border-bre-border flex items-center gap-2 font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={settings.enableCod}
              onChange={(e) => setSettings({ ...settings, enableCod: e.target.checked })}
            />
            <span>Cash on Delivery (Optional)</span>
          </label>
        </div>

        <div className="grid sm:grid-cols-2 gap-4 pt-2">
          <div>
            <label className="block font-semibold mb-1">Bangla QR Bank / Account Label</label>
            <input
              type="text"
              value={settings.banglaQrAccountLabel}
              onChange={(e) => setSettings({ ...settings, banglaQrAccountLabel: e.target.value })}
              className="w-full h-9 px-3 rounded-lg border border-bre-border"
            />
          </div>
          <ImageUploader
            label="Official Bangla QR Code Image"
            value={settings.banglaQrImageUrl}
            onChange={(url) => setSettings({ ...settings, banglaQrImageUrl: url })}
          />
        </div>

        <div className="pt-3 border-t border-bre-border space-y-3">
          <h3 className="font-bold text-bre-ink">Second-Hand COD Deposit & Listing Rules</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block font-semibold mb-1">Min Advance %</label>
              <input
                type="number"
                min={10}
                max={50}
                value={settings.usedCodMinPercent}
                onChange={(e) => setSettings({ ...settings, usedCodMinPercent: Number(e.target.value) })}
                className="w-full h-9 px-3 rounded-lg border border-bre-border tabular-nums"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Max Advance %</label>
              <input
                type="number"
                min={10}
                max={50}
                value={settings.usedCodMaxPercent}
                onChange={(e) => setSettings({ ...settings, usedCodMaxPercent: Number(e.target.value) })}
                className="w-full h-9 px-3 rounded-lg border border-bre-border tabular-nums"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Default Advance %</label>
              <input
                type="number"
                min={10}
                max={50}
                value={settings.usedCodDefaultPercent}
                onChange={(e) => setSettings({ ...settings, usedCodDefaultPercent: Number(e.target.value) })}
                className="w-full h-9 px-3 rounded-lg border border-bre-border tabular-nums"
              />
            </div>
            <div className="p-2.5 rounded-xl bg-bre-surface border border-bre-border text-[11px] text-bre-muted flex items-center">
              Customer uploads always enter Pending Approval for Admin/Manager review before publishing.
            </div>
          </div>
        </div>
      </div>

      {/* Store & Delivery */}
      <div className="bg-white border border-bre-border rounded-2xl p-5 space-y-4 text-xs">
        <h2 className="font-display font-bold text-base text-bre-ink">Showroom & Delivery Settings</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-semibold mb-1">Store Full Name</label>
            <input
              type="text"
              value={settings.storeName}
              onChange={(e) => setSettings({ ...settings, storeName: e.target.value })}
              className="w-full h-9 px-3 rounded-lg border border-bre-border"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Header Short Name</label>
            <input
              type="text"
              value={settings.shortName}
              onChange={(e) => setSettings({ ...settings, shortName: e.target.value })}
              className="w-full h-9 px-3 rounded-lg border border-bre-border"
            />
          </div>
        </div>

        <div>
          <label className="block font-semibold mb-1">Mirpur Showroom Address</label>
          <input
            type="text"
            value={settings.address}
            onChange={(e) => setSettings({ ...settings, address: e.target.value })}
            className="w-full h-9 px-3 rounded-lg border border-bre-border"
          />
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block font-semibold mb-1">Primary Hotline</label>
            <input
              type="text"
              value={settings.phonePrimary}
              onChange={(e) => setSettings({ ...settings, phonePrimary: e.target.value })}
              className="w-full h-9 px-3 rounded-lg border border-bre-border"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Secondary Phone</label>
            <input
              type="text"
              value={settings.phoneSecondary}
              onChange={(e) => setSettings({ ...settings, phoneSecondary: e.target.value })}
              className="w-full h-9 px-3 rounded-lg border border-bre-border"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Support Email</label>
            <input
              type="email"
              value={settings.email}
              onChange={(e) => setSettings({ ...settings, email: e.target.value })}
              className="w-full h-9 px-3 rounded-lg border border-bre-border"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block font-semibold mb-1">Dhaka City Fee (৳)</label>
            <input
              type="number"
              value={settings.deliveryFeeDhaka}
              onChange={(e) => setSettings({ ...settings, deliveryFeeDhaka: Number(e.target.value) })}
              className="w-full h-9 px-3 rounded-lg border border-bre-border tabular-nums"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Dhaka Suburb Fee (৳)</label>
            <input
              type="number"
              value={settings.deliveryFeeSuburb}
              onChange={(e) => setSettings({ ...settings, deliveryFeeSuburb: Number(e.target.value) })}
              className="w-full h-9 px-3 rounded-lg border border-bre-border tabular-nums"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Outside Dhaka (৳)</label>
            <input
              type="number"
              value={settings.deliveryFeeOutside}
              onChange={(e) => setSettings({ ...settings, deliveryFeeOutside: Number(e.target.value) })}
              className="w-full h-9 px-3 rounded-lg border border-bre-border tabular-nums"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Free Dhaka Above (৳)</label>
            <input
              type="number"
              value={settings.freeDeliveryThreshold}
              onChange={(e) => setSettings({ ...settings, freeDeliveryThreshold: Number(e.target.value) })}
              className="w-full h-9 px-3 rounded-lg border border-bre-border tabular-nums"
            />
          </div>
        </div>

        <div>
          <label className="block font-semibold mb-1">Mirpur Home Pickup Areas (comma separated)</label>
          <input
            type="text"
            value={areasText}
            onChange={(e) => setAreasText(e.target.value)}
            className="w-full h-9 px-3 rounded-lg border border-bre-border"
          />
        </div>
      </div>
    </form>
  );
}
