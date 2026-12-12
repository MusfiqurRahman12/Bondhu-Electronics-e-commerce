"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Edit3,
  Trash2,
  Clock,
  FolderPlus,
  X,
  Check,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { ImageUploader } from "@/components/admin/ImageUploader";
import { formatBDT } from "@/lib/format";

interface CategoryItem {
  id: string;
  name: string;
  slug: string;
}

interface UsedRow {
  id: string;
  productName: string;
  slug: string;
  modelName: string;
  categoryId: string;
  conditionGrade: "Like New" | "Good" | "Fair" | "Needs Minor Repair";
  conditionDescription: string;
  askingPrice: number;
  isNegotiable: boolean;
  stock: number;
  sellerName: string;
  sellerPhone: string;
  createdByRole: string;
  status: string;
  staffNotes: string;
  expiryDays: number | null;
  expiresAt: string | null;
  category: { id: string; name: string };
  images: Array<{ id: string; url: string }>;
}

function daysRemaining(expiresAt: string | null): string {
  if (!expiresAt) return "No timer";
  const diff = new Date(expiresAt).getTime() - Date.now();
  if (diff <= 0) return "Expired";
  return `${Math.ceil(diff / 86_400_000)}d left`;
}

export default function AdminSecondHandPage() {
  const [items, setItems] = useState<UsedRow[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusTab, setStatusTab] = useState<"ALL" | "PENDING_APPROVAL" | "ACTIVE" | "OTHER">("ALL");
  const [msg, setMsg] = useState<string | null>(null);
  const [timerDrafts, setTimerDrafts] = useState<Record<string, string>>({});

  // Quick Category Creator
  const [newCatName, setNewCatName] = useState("");
  const [catOpen, setCatOpen] = useState(false);

  // Create / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingStatus, setEditingStatus] = useState<string>("ACTIVE");
  const [productName, setProductName] = useState("");
  const [modelName, setModelName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [conditionGrade, setConditionGrade] = useState<"Like New" | "Good" | "Fair" | "Needs Minor Repair">("Good");
  const [conditionDescription, setConditionDescription] = useState("");
  const [askingPrice, setAskingPrice] = useState(25000);
  const [stock, setStock] = useState(1);
  const [isNegotiable, setIsNegotiable] = useState(true);
  const [sellerName, setSellerName] = useState("BRE Certified Pre-Owned");
  const [sellerPhone, setSellerPhone] = useState("01916-154051");
  const [staffNotes, setStaffNotes] = useState("");
  const [expiryDays, setExpiryDays] = useState<string>("30");
  const [images, setImages] = useState<string[]>(["/images/products/ac-gree.svg"]);
  const [saving, setSaving] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [uRes, cRes] = await Promise.all([
        fetch("/api/second-hand?includeAll=true"),
        fetch("/api/categories"),
      ]);
      const [uData, cData] = await Promise.all([uRes.json(), cRes.json()]);
      const rows = (uData.items || []) as UsedRow[];
      setItems(rows);
      setCategories(cData.categories || []);
      const drafts: Record<string, string> = {};
      for (const r of rows) drafts[r.id] = r.expiryDays ? String(r.expiryDays) : "";
      setTimerDrafts(drafts);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setEditingStatus("ACTIVE");
    setProductName("");
    setModelName("");
    setCategoryId(categories[0]?.id || "");
    setConditionGrade("Good");
    setConditionDescription("");
    setAskingPrice(25000);
    setStock(1);
    setIsNegotiable(true);
    setSellerName("BRE Certified Pre-Owned");
    setSellerPhone("01916-154051");
    setStaffNotes("");
    setExpiryDays("30");
    setImages(["/images/products/ac-gree.svg"]);
    setModalOpen(true);
  };

  const openEdit = (row: UsedRow) => {
    setEditingId(row.id);
    setEditingStatus(row.status);
    setProductName(row.productName);
    setModelName(row.modelName);
    setCategoryId(row.categoryId);
    setConditionGrade(row.conditionGrade);
    setConditionDescription(row.conditionDescription);
    setAskingPrice(row.askingPrice);
    setStock(row.stock);
    setIsNegotiable(row.isNegotiable);
    setSellerName(row.sellerName);
    setSellerPhone(row.sellerPhone);
    setStaffNotes(row.staffNotes || "");
    setExpiryDays(row.expiryDays ? String(row.expiryDays) : "");
    setImages(row.images.length ? row.images.map((i) => i.url) : ["/images/products/ac-gree.svg"]);
    setModalOpen(true);
  };

  const saveListing = async (publishNow?: boolean) => {
    setSaving(true);
    setMsg(null);
    try {
      const cleanImgs = images.map((u) => u.trim()).filter(Boolean);
      const parsedDays = expiryDays.trim() ? Number(expiryDays) : null;
      const targetStatus =
        publishNow === true
          ? "ACTIVE"
          : publishNow === false
          ? "PENDING_APPROVAL"
          : editingStatus;

      const payload = {
        productName,
        modelName,
        categoryId,
        conditionGrade,
        conditionDescription,
        askingPrice: Number(askingPrice),
        stock: Number(stock),
        isNegotiable,
        sellerName,
        sellerPhone,
        staffNotes,
        status: targetStatus,
        expiryDays: parsedDays,
        images: cleanImgs,
      };
      const res = await fetch(editingId ? `/api/second-hand/${editingId}` : "/api/second-hand", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg(data.error || "Failed to save second-hand item");
        return;
      }
      setModalOpen(false);
      setMsg(
        publishNow
          ? `Approved & published "${productName}" to the live Second-Hand Market.`
          : editingId
          ? `Updated "${productName}".`
          : `Published "${productName}".`
      );
      await loadAll();
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveListing();
  };

  const approveAndPublish = async (row: UsedRow) => {
    const res = await fetch(`/api/second-hand/${row.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "ACTIVE" }),
    });
    if (res.ok) {
      setMsg(`Approved & published "${row.productName}" to the live Second-Hand Market.`);
      loadAll();
    }
  };

  const toggleNegotiable = async (row: UsedRow) => {
    const res = await fetch(`/api/second-hand/${row.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isNegotiable: !row.isNegotiable }),
    });
    if (res.ok) {
      setMsg(`Updated "${row.productName}" to ${!row.isNegotiable ? "Negotiable" : "Fixed Price"}.`);
      loadAll();
    }
  };

  const applyTimer = async (row: UsedRow) => {
    const raw = timerDrafts[row.id]?.trim();
    const days = raw ? Number(raw) : 0;
    const res = await fetch(`/api/second-hand/${row.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ expiryDays: days }),
    });
    if (res.ok) {
      setMsg(
        days > 0
          ? `Set ${days}-day auto-removal timer for "${row.productName}".`
          : `Removed auto-expiry timer for "${row.productName}".`
      );
      loadAll();
    }
  };

  const updateRowField = async (id: string, patch: Record<string, unknown>) => {
    await fetch(`/api/second-hand/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    loadAll();
  };

  const handleDelete = async (row: UsedRow) => {
    if (!confirm(`Delete "${row.productName}"?`)) return;
    const res = await fetch(`/api/second-hand/${row.id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || "Delete failed");
      return;
    }
    setMsg(data.archivedInsteadOfDeleted ? "Listing archived (linked to an order)." : "Listing deleted.");
    loadAll();
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    const res = await fetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newCatName.trim(), iconName: "Package", isActive: true }),
    });
    if (res.ok) {
      setNewCatName("");
      setCatOpen(false);
      setMsg("Category created and ready for second-hand products.");
      await loadAll();
    }
  };

  const pendingCount = items.filter((i) => i.status === "PENDING_APPROVAL").length;
  const activeCount = items.filter((i) => i.status === "ACTIVE").length;
  const visibleItems = items.filter((i) => {
    if (statusTab === "PENDING_APPROVAL") return i.status === "PENDING_APPROVAL";
    if (statusTab === "ACTIVE") return i.status === "ACTIVE";
    if (statusTab === "OTHER") return i.status !== "PENDING_APPROVAL" && i.status !== "ACTIVE";
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-2xl text-bre-ink">
            Second-Hand Requests & Live Market
          </h1>
          <p className="text-xs text-bre-muted">
            Review incoming user sell requests, adjust asking price or descriptions before publishing, toggle Negotiable, and set expiry timers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/second-hand"
            target="_blank"
            className="h-9 px-3.5 rounded-lg border border-bre-border bg-white text-xs font-semibold text-bre-ink hover:border-bre-blue inline-flex items-center gap-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>View Market</span>
          </Link>
          <button
            type="button"
            onClick={() => setCatOpen((v) => !v)}
            className="h-9 px-3.5 rounded-lg border border-bre-border bg-white text-xs font-semibold text-bre-ink hover:border-bre-blue inline-flex items-center gap-1.5"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span>New Category</span>
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="h-9 px-4 rounded-lg bg-bre-red hover:bg-bre-redHover text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Upload Used Item</span>
          </button>
        </div>
      </div>

      {/* Pending Requests Notification Banner */}
      {pendingCount > 0 && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-amber-950">
                {pendingCount} Customer Sell Request{pendingCount === 1 ? "" : "s"} Waiting for Approval
              </p>
              <p className="text-amber-800">
                These items are hidden from the public storefront. Click <strong>Edit</strong> to adjust asking price/description or <strong>Approve & Publish</strong> to list them live.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setStatusTab("PENDING_APPROVAL")}
            className="h-8 px-3 rounded-lg bg-amber-700 text-white font-semibold shrink-0"
          >
            View Requests ({pendingCount})
          </button>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {[
          { id: "ALL", label: `All (${items.length})` },
          { id: "PENDING_APPROVAL", label: `Pending Requests (${pendingCount})` },
          { id: "ACTIVE", label: `Live on Store (${activeCount})` },
          { id: "OTHER", label: "Paused / Sold / Expired" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStatusTab(tab.id as typeof statusTab)}
            className={`px-3.5 py-1.5 rounded-lg border font-semibold ${
              statusTab === tab.id
                ? "bg-bre-blue text-white border-bre-blue"
                : "bg-white border-bre-border text-bre-ink hover:bg-bre-surface"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {catOpen && (
        <form
          onSubmit={handleCreateCategory}
          className="bg-white border border-bre-border rounded-xl p-3.5 flex flex-wrap items-center gap-2.5 text-xs"
        >
          <input
            type="text"
            required
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            placeholder="New category name (e.g. Commercial Freezers, Audio Systems)"
            className="flex-1 min-w-[220px] h-9 px-3 rounded-lg border border-bre-border"
          />
          <button type="submit" className="h-9 px-4 rounded-lg bg-bre-blue text-white font-semibold">
            Create Category
          </button>
          <button
            type="button"
            onClick={() => setCatOpen(false)}
            className="h-9 px-3 rounded-lg border border-bre-border"
          >
            Cancel
          </button>
        </form>
      )}

      {msg && (
        <div className="px-4 py-2.5 rounded-lg bg-blue-50 border border-blue-200 text-xs font-semibold text-bre-blue flex items-center justify-between">
          <span>{msg}</span>
          <button type="button" onClick={() => setMsg(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="bg-white border border-bre-border rounded-xl overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-bre-surface border-b border-bre-border text-bre-muted">
            <tr>
              <th className="text-left px-4 py-3 font-semibold">Used Product & Seller</th>
              <th className="text-left px-4 py-3 font-semibold">Asking Price</th>
              <th className="text-center px-4 py-3 font-semibold">Negotiable</th>
              <th className="text-left px-4 py-3 font-semibold">Auto-Remove Timer</th>
              <th className="text-center px-4 py-3 font-semibold">Status & Stock</th>
              <th className="text-right px-4 py-3 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-bre-border">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-bre-muted">
                  Loading second-hand listings...
                </td>
              </tr>
            ) : visibleItems.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-bre-muted">
                  No second-hand listings in this view.
                </td>
              </tr>
            ) : (
              visibleItems.map((row) => (
                <tr
                  key={row.id}
                  className={
                    row.status === "PENDING_APPROVAL"
                      ? "bg-amber-50/40"
                      : row.status === "EXPIRED" || row.status === "SOLD"
                      ? "bg-gray-50/70"
                      : ""
                  }
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={row.images[0]?.url || "/images/products/ac-gree.svg"}
                        alt={row.productName}
                        className="w-12 h-12 rounded-lg border border-bre-border bg-bre-surface p-1 object-contain shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="font-semibold text-bre-ink truncate max-w-[210px]">
                            {row.productName}
                          </p>
                          {row.status === "PENDING_APPROVAL" && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[9px] font-bold uppercase shrink-0">
                              Request
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-bre-muted font-mono">
                          {row.modelName} • {row.conditionGrade}
                        </p>
                        <p className="text-[11px] text-bre-blue">
                          {row.sellerName} ({row.sellerPhone}) • {row.createdByRole}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-3">
                    <span className="font-display font-bold text-sm text-bre-red tabular-nums">
                      {formatBDT(row.askingPrice)}
                    </span>
                    <p className="text-[10px] text-bre-muted">{row.category.name}</p>
                  </td>

                  <td className="px-4 py-3 text-center">
                    <button
                      type="button"
                      onClick={() => toggleNegotiable(row)}
                      className={`px-3 py-1 rounded-full font-bold text-[11px] transition-colors ${
                        row.isNegotiable
                          ? "bg-emerald-600 text-white hover:bg-emerald-700"
                          : "bg-gray-200 text-bre-ink hover:bg-gray-300"
                      }`}
                    >
                      {row.isNegotiable ? "Negotiable: ON" : "Fixed Price"}
                    </button>
                  </td>

                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-bre-muted shrink-0" />
                      <input
                        type="number"
                        min={0}
                        max={365}
                        placeholder="Days"
                        value={timerDrafts[row.id] ?? ""}
                        onChange={(e) => setTimerDrafts({ ...timerDrafts, [row.id]: e.target.value })}
                        className="w-16 h-8 px-2 rounded border border-bre-border tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() => applyTimer(row)}
                        className="h-8 px-2.5 rounded bg-bre-blue text-white font-semibold"
                      >
                        Set
                      </button>
                    </div>
                    <p className="text-[10px] text-bre-muted mt-0.5">{daysRemaining(row.expiresAt)}</p>
                  </td>

                  <td className="px-4 py-3 text-center space-y-1">
                    <div className="inline-flex items-center gap-1">
                      <span className="text-[11px] text-bre-muted">Qty:</span>
                      <input
                        type="number"
                        min={0}
                        value={row.stock}
                        onChange={(e) => updateRowField(row.id, { stock: Number(e.target.value) })}
                        className="w-14 h-7 px-1.5 rounded border border-bre-border text-center tabular-nums"
                      />
                    </div>
                    <div>
                      <select
                        value={row.status}
                        onChange={(e) => updateRowField(row.id, { status: e.target.value })}
                        className="h-7 px-2 rounded border border-bre-border bg-white text-[11px] font-semibold"
                      >
                        <option value="PENDING_APPROVAL">PENDING APPROVAL</option>
                        <option value="ACTIVE">ACTIVE (LIVE)</option>
                        <option value="PAUSED">PAUSED</option>
                        <option value="SOLD">SOLD</option>
                        <option value="EXPIRED">EXPIRED</option>
                      </select>
                    </div>
                  </td>

                  <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                    {(row.status === "PENDING_APPROVAL" || row.status === "PAUSED") && (
                      <button
                        type="button"
                        onClick={() => approveAndPublish(row)}
                        className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-semibold inline-flex items-center gap-1"
                        title="Approve and publish to storefront"
                      >
                        <CheckCircle2 className="w-3 h-3" /> Publish
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEdit(row)}
                      className="px-2.5 py-1 rounded border border-bre-border hover:border-bre-blue font-semibold inline-flex items-center gap-1"
                    >
                      <Edit3 className="w-3 h-3" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(row)}
                      className="px-2 py-1 rounded border border-red-200 text-bre-red hover:bg-red-50 inline-flex items-center"
                      title="Delete listing or reject request"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Upload / Review & Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
          <div className="fixed inset-0 bg-black/50" onClick={() => setModalOpen(false)} />
          <form
            onSubmit={handleSubmit}
            className="relative z-10 w-full max-w-3xl bg-white rounded-2xl border border-bre-border shadow-2xl max-h-[92vh] flex flex-col overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-bre-border flex items-center justify-between">
              <h2 className="font-display font-bold text-base text-bre-ink">
                {editingId
                  ? editingStatus === "PENDING_APPROVAL"
                    ? "Review Seller Request & Adjust Before Publishing"
                    : "Edit Second-Hand Product"
                  : "Upload Second-Hand Product"}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-bre-muted">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              {editingId && editingStatus === "PENDING_APPROVAL" && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 space-y-1">
                  <p className="font-bold">Review Note Before Publishing</p>
                  <p className="leading-relaxed">
                    This is a customer request to sell/list their used product (currently hidden from buyers). You may edit the <strong>asking price</strong>, <strong>condition description</strong>, <strong>model</strong>, <strong>category</strong>, or <strong>expiry timer</strong> before clicking <strong>Save & Publish to Listing</strong>, or delete/reject it if not suitable.
                  </p>
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-semibold mb-1">Product Name *</label>
                  <input
                    type="text"
                    required
                    value={productName}
                    onChange={(e) => setProductName(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-bre-border"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Model Name / Number *</label>
                  <input
                    type="text"
                    required
                    value={modelName}
                    onChange={(e) => setModelName(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-bre-border font-mono"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-4 gap-3.5">
                <div>
                  <label className="block font-semibold mb-1">Category *</label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-lg border border-bre-border bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Condition *</label>
                  <select
                    value={conditionGrade}
                    onChange={(e) =>
                      setConditionGrade(e.target.value as "Like New" | "Good" | "Fair" | "Needs Minor Repair")
                    }
                    className="w-full h-9 px-2.5 rounded-lg border border-bre-border bg-white"
                  >
                    <option value="Like New">Like New</option>
                    <option value="Good">Good</option>
                    <option value="Fair">Fair</option>
                    <option value="Needs Minor Repair">Needs Minor Repair</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Asking / Resale Price (৳) *</label>
                  <input
                    type="number"
                    required
                    min={100}
                    value={askingPrice}
                    onChange={(e) => setAskingPrice(Number(e.target.value))}
                    className="w-full h-9 px-3 rounded-lg border border-bre-border tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Stock Qty *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={stock}
                    onChange={(e) => setStock(Number(e.target.value))}
                    className="w-full h-9 px-3 rounded-lg border border-bre-border tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Condition Description *</label>
                <textarea
                  required
                  rows={3}
                  value={conditionDescription}
                  onChange={(e) => setConditionDescription(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-bre-border"
                />
              </div>

              <div className="grid sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block font-semibold mb-1">Contact Name *</label>
                  <input
                    type="text"
                    required
                    value={sellerName}
                    onChange={(e) => setSellerName(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-bre-border"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Contact Phone *</label>
                  <input
                    type="tel"
                    required
                    value={sellerPhone}
                    onChange={(e) => setSellerPhone(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-bre-border"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Auto-Remove Timer (Days)</label>
                  <input
                    type="number"
                    min={1}
                    max={365}
                    placeholder="Empty = No expiry"
                    value={expiryDays}
                    onChange={(e) => setExpiryDays(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-bre-border tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Internal Admin / Manager Note</label>
                <input
                  type="text"
                  value={staffNotes}
                  onChange={(e) => setStaffNotes(e.target.value)}
                  placeholder="e.g. Bought from seller at ৳28,000, adjusted listing price to ৳33,500"
                  className="w-full h-9 px-3 rounded-lg border border-bre-border"
                />
              </div>

              <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={isNegotiable}
                  onChange={(e) => setIsNegotiable(e.target.checked)}
                />
                <span>Price is Negotiable</span>
              </label>

              {/* 1-3+ Images */}
              <div className="p-3.5 rounded-xl bg-bre-surface border border-bre-border space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="font-bold text-bre-ink">Product Images (1 to 3+)</p>
                  {images.length < 6 && (
                    <button
                      type="button"
                      onClick={() => setImages([...images, ""])}
                      className="text-bre-blue font-semibold hover:underline"
                    >
                      + Add Image
                    </button>
                  )}
                </div>
                {images.map((url, idx) => (
                  <div key={idx} className="flex items-end gap-2 bg-white p-2.5 rounded-lg border border-bre-border">
                    <div className="flex-1">
                      <ImageUploader
                        label={`Photo #${idx + 1}`}
                        value={url}
                        onChange={(newUrl) => {
                          const next = [...images];
                          next[idx] = newUrl;
                          setImages(next);
                        }}
                      />
                    </div>
                    {images.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setImages(images.filter((_, i) => i !== idx))}
                        className="h-9 px-2.5 rounded border border-red-200 text-bre-red font-semibold"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-bre-border flex flex-wrap items-center justify-end gap-2.5 bg-bre-surface">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="h-9 px-4 rounded-lg border border-bre-border bg-white text-xs font-semibold"
              >
                Cancel
              </button>
              {editingStatus !== "ACTIVE" && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => saveListing(false)}
                  className="h-9 px-4 rounded-lg border border-bre-blue bg-white text-bre-blue text-xs font-semibold disabled:opacity-60"
                >
                  Save (Keep Pending)
                </button>
              )}
              <button
                type="button"
                disabled={saving}
                onClick={() => saveListing(true)}
                className="h-9 px-5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                <Check className="w-4 h-4" />
                <span>
                  {saving
                    ? "Saving..."
                    : editingStatus === "ACTIVE"
                    ? "Save Changes"
                    : "Save & Publish to Listing"}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
