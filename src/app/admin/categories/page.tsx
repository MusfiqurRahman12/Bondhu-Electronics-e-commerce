"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";

interface CategoryNode {
  id: string;
  name: string;
  slug: string;
  iconName: string;
  parentId: string | null;
  sortOrder: number;
  isActive: boolean;
  children: CategoryNode[];
  _count?: { products: number; subProducts?: number };
}

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<CategoryNode[]>([]);
  const [name, setName] = useState("");
  const [parentId, setParentId] = useState("");
  const [iconName, setIconName] = useState("Package");
  const [sortOrder, setSortOrder] = useState(1);
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch("/api/categories");
    const data = await res.json();
    setCategories(data.categories || []);
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const res = await fetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        parentId: parentId || null,
        iconName,
        sortOrder: Number(sortOrder),
        isActive: true,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || "Failed to create category");
      return;
    }
    setName("");
    setMsg(parentId ? "Subcategory created." : "Category created.");
    load();
  };

  const toggleActive = async (id: string, isActive: boolean) => {
    await fetch(`/api/categories/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !isActive }),
    });
    load();
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/categories/${id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) setMsg(data.error || "Cannot delete category");
    else load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-bold text-2xl text-bre-ink">Categories & Subcategories</h1>
        <p className="text-xs text-bre-muted">
          Create top-level departments (e.g. Air Conditioners, Refrigerators) and nested subcategories.
        </p>
      </div>

      {msg && (
        <div className="px-4 py-2.5 rounded-lg bg-blue-50 border border-blue-200 text-xs font-semibold text-bre-blue">
          {msg}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleCreate}
          className="lg:col-span-4 bg-white border border-bre-border rounded-2xl p-5 space-y-3 text-xs"
        >
          <h2 className="font-display font-bold text-base text-bre-ink">Add Category / Subcategory</h2>
          <div>
            <label className="block font-semibold mb-1">Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Inverter Split AC"
              className="w-full h-9 px-3 rounded-lg border border-bre-border"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Parent Category (leave empty for Main)</label>
            <select
              value={parentId}
              onChange={(e) => setParentId(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-bre-border bg-white"
            >
              <option value="">None (Main Category)</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-semibold mb-1">Icon</label>
              <select
                value={iconName}
                onChange={(e) => setIconName(e.target.value)}
                className="w-full h-9 px-2 rounded-lg border border-bre-border bg-white"
              >
                <option value="Wind">AC / Wind</option>
                <option value="Refrigerator">Refrigerator</option>
                <option value="Tv">Television</option>
                <option value="WashingMachine">Washer</option>
                <option value="Microwave">Kitchen</option>
                <option value="Zap">Power / AVR</option>
                <option value="Package">General</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Sort Order</label>
              <input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
                className="w-full h-9 px-3 rounded-lg border border-bre-border tabular-nums"
              />
            </div>
          </div>
          <button
            type="submit"
            className="w-full h-9 rounded-lg bg-bre-red text-white font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>{parentId ? "Create Subcategory" : "Create Category"}</span>
          </button>
        </form>

        <div className="lg:col-span-8 space-y-3">
          {categories.map((cat) => (
            <div key={cat.id} className="bg-white border border-bre-border rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-display font-bold text-sm text-bre-ink">
                    {cat.name}{" "}
                    <span className="text-[11px] font-normal text-bre-muted">({cat.slug})</span>
                  </p>
                  <p className="text-[11px] text-bre-muted">
                    {cat._count?.products ?? 0} direct products • {cat.children.length} subcategories
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => toggleActive(cat.id, cat.isActive)}
                    className={`px-2.5 py-1 rounded border font-semibold ${
                      cat.isActive
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-bre-border text-bre-muted"
                    }`}
                  >
                    {cat.isActive ? "Active" : "Hidden"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(cat.id)}
                    className="p-1.5 rounded border border-red-200 text-bre-red hover:bg-red-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {cat.children.length > 0 && (
                <div className="pl-4 border-l-2 border-bre-border space-y-1.5">
                  {cat.children.map((sub) => (
                    <div
                      key={sub.id}
                      className="flex items-center justify-between bg-bre-surface px-3 py-2 rounded-lg text-xs"
                    >
                      <span>
                        <strong className="text-bre-ink">{sub.name}</strong>{" "}
                        <span className="text-bre-muted">({sub.slug})</span>
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleActive(sub.id, sub.isActive)}
                          className="text-[11px] font-semibold text-bre-blue hover:underline"
                        >
                          {sub.isActive ? "Active" : "Hidden"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(sub.id)}
                          className="text-bre-red hover:underline text-[11px]"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
