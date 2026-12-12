"use client";

import React, { useEffect, useState } from "react";
import { UserPlus, Trash2, ShieldAlert } from "lucide-react";

interface ManagerRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  isActive: boolean;
  permissions: Record<string, boolean>;
}

const PERMISSION_LABELS: Array<{ key: string; label: string }> = [
  { key: "canManageProducts", label: "Upload & Edit Products / Variations" },
  { key: "canManageFeatured", label: "Set Featured Products & Order" },
  { key: "canManageSliderTiming", label: "Edit Slider Rotation Timing" },
  { key: "canManageCategories", label: "Create Categories & Subcategories" },
  { key: "canManageBrands", label: "Manage Brands & Loop" },
  { key: "canManageOrders", label: "Verify Bangla QR & Update Orders" },
  { key: "canManageServices", label: "Manage Repair & Mirpur Pickups" },
  { key: "canManageVideos", label: "Manage YouTube Videos & Posters" },
  { key: "canManageCoupons", label: "Manage Promo Coupons" },
  { key: "canManageReviews", label: "Reply to Reviews" },
  { key: "canManageSecondHand", label: "Manage Second-Hand Market & Timers" },
];

export default function AdminManagersPage() {
  const [managers, setManagers] = useState<ManagerRow[]>([]);
  const [forbidden, setForbidden] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch("/api/admin/managers");
    if (res.status === 403 || res.status === 401) {
      setForbidden(true);
      return;
    }
    const data = await res.json();
    setManagers(data.managers || []);
  };

  useEffect(() => {
    load();
  }, []);

  const createManager = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const res = await fetch("/api/admin/managers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, phone, password }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || "Could not create manager");
      return;
    }
    setName("");
    setEmail("");
    setPhone("");
    setPassword("");
    setMsg("Manager profile created.");
    load();
  };

  const togglePermission = async (m: ManagerRow, permKey: string) => {
    const nextPerms = { ...m.permissions, [permKey]: !m.permissions[permKey] };
    await fetch(`/api/admin/managers/${m.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ permissions: nextPerms }),
    });
    load();
  };

  const toggleActive = async (m: ManagerRow) => {
    await fetch(`/api/admin/managers/${m.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !m.isActive }),
    });
    load();
  };

  const deleteManager = async (id: string) => {
    if (!confirm("Delete this manager profile?")) return;
    await fetch(`/api/admin/managers/${id}`, { method: "DELETE" });
    load();
  };

  if (forbidden) {
    return (
      <div className="bg-white border border-red-200 rounded-2xl p-8 text-center space-y-2">
        <ShieldAlert className="w-10 h-10 text-bre-red mx-auto" />
        <h1 className="font-display font-bold text-lg text-bre-ink">Super Admin Access Only</h1>
        <p className="text-xs text-bre-muted">
          Only the Super Admin can create, suspend, or configure Manager profiles.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-bold text-2xl text-bre-ink">Manager Profiles & Permissions</h1>
        <p className="text-xs text-bre-muted">
          Create Manager accounts and control exactly which storefront operations each Manager can perform.
        </p>
      </div>

      {msg && (
        <div className="px-4 py-2.5 rounded-lg bg-blue-50 border border-blue-200 text-xs font-semibold text-bre-blue">
          {msg}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={createManager}
          className="lg:col-span-4 bg-white border border-bre-border rounded-2xl p-5 space-y-3 text-xs"
        >
          <h2 className="font-display font-bold text-base text-bre-ink">Create Manager Profile</h2>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full Name"
            className="w-full h-9 px-3 rounded-lg border border-bre-border"
          />
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email (manager2@brebd.com)"
            className="w-full h-9 px-3 rounded-lg border border-bre-border"
          />
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Phone (01XXXXXXXXX)"
            className="w-full h-9 px-3 rounded-lg border border-bre-border"
          />
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password (min 6 chars)"
            className="w-full h-9 px-3 rounded-lg border border-bre-border"
          />
          <button
            type="submit"
            className="w-full h-9 rounded-lg bg-bre-red text-white font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <UserPlus className="w-4 h-4" />
            <span>Create Manager Account</span>
          </button>
        </form>

        <div className="lg:col-span-8 space-y-4">
          {managers.map((m) => (
            <div key={m.id} className="bg-white border border-bre-border rounded-2xl p-5 space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-bre-border pb-3">
                <div>
                  <p className="font-display font-bold text-base text-bre-ink">{m.name}</p>
                  <p className="text-bre-muted">
                    {m.email} {m.phone ? `• ${m.phone}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleActive(m)}
                    className={`px-3 py-1 rounded-lg border font-semibold ${
                      m.isActive
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-red-50 text-bre-red border-red-200"
                    }`}
                  >
                    {m.isActive ? "Active" : "Suspended"}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteManager(m.id)}
                    className="p-1.5 rounded-lg border border-red-200 text-bre-red hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-2">
                {PERMISSION_LABELS.map((perm) => (
                  <label
                    key={perm.key}
                    className="flex items-center gap-2 p-2 rounded-lg bg-bre-surface border border-bre-border cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(m.permissions[perm.key])}
                      onChange={() => togglePermission(m, perm.key)}
                    />
                    <span className="font-medium text-bre-ink">{perm.label}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
