"use client";

import React, { useEffect, useState } from "react";
import { Plus, Edit3, Archive, Trash2, Star, X, Check } from "lucide-react";
import { formatBDT, safeJsonParse } from "@/lib/format";
import { ImageUploader } from "@/components/admin/ImageUploader";

interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  children: Array<{ id: string; name: string; slug: string }>;
}

interface BrandItem {
  id: string;
  name: string;
}

interface VariantDraft {
  attributeName: string;
  label: string;
  sku: string;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  imageUrl: string;
}

interface ProductRow {
  id: string;
  name: string;
  slug: string;
  sku: string;
  brandId: string;
  categoryId: string;
  subcategoryId: string | null;
  shortDescription: string;
  description: string;
  price: number;
  compareAtPrice: number | null;
  costPrice?: number | null;
  stock: number;
  warrantyText: string;
  emiEligible: boolean;
  emiMonths: number;
  isFeatured: boolean;
  featuredOrder: number;
  isActive: boolean;
  isArchived: boolean;
  specsJson: string;
  videoUrl: string | null;
  videoPosterUrl: string | null;
  brand: { id: string; name: string };
  category: { id: string; name: string };
  subcategory: { id: string; name: string } | null;
  images: Array<{ url: string; alt: string; isPrimary: boolean }>;
  variants: Array<VariantDraft & { id: string; isActive: boolean }>;
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [brands, setBrands] = useState<BrandItem[]>([]);
  const [userRole, setUserRole] = useState<string>("MANAGER");
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  // Editor modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [brandId, setBrandId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [subcategoryId, setSubcategoryId] = useState("");
  const [price, setPrice] = useState(25000);
  const [compareAtPrice, setCompareAtPrice] = useState<string>("");
  const [costPrice, setCostPrice] = useState<string>("");
  const [stock, setStock] = useState(10);
  const [warrantyText, setWarrantyText] = useState("1 Year Official Brand Warranty");
  const [emiEligible, setEmiEligible] = useState(true);
  const [emiMonths, setEmiMonths] = useState(12);
  const [isFeatured, setIsFeatured] = useState(false);
  const [featuredOrder, setFeaturedOrder] = useState(10);
  const [isActive, setIsActive] = useState(true);
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [videoPosterUrl, setVideoPosterUrl] = useState("");
  const [images, setImages] = useState<Array<{ url: string; isPrimary: boolean }>>([
    { url: "/images/products/ac-gree.svg", isPrimary: true },
  ]);
  const [specs, setSpecs] = useState<Array<{ label: string; value: string }>>([
    { label: "Warranty", value: "Official Brand Warranty" },
  ]);
  const [variants, setVariants] = useState<VariantDraft[]>([]);
  const [saving, setSaving] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [prodRes, catRes, brandRes, meRes] = await Promise.all([
        fetch("/api/products?includeArchived=true"),
        fetch("/api/categories"),
        fetch("/api/brands"),
        fetch("/api/auth/me"),
      ]);
      const [pData, cData, bData, meData] = await Promise.all([
        prodRes.json(),
        catRes.json(),
        brandRes.json(),
        meRes.json(),
      ]);
      setProducts(pData.products || []);
      setCategories(cData.categories || []);
      setBrands(bData.brands || []);
      setUserRole(meData.user?.role || "MANAGER");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setName("");
    setSku(`BRE-${Date.now().toString().slice(-5)}`);
    setBrandId(brands[0]?.id || "");
    setCategoryId(categories[0]?.id || "");
    setSubcategoryId(categories[0]?.children[0]?.id || "");
    setPrice(35000);
    setCompareAtPrice("");
    setCostPrice("");
    setStock(10);
    setWarrantyText("10 Years Compressor + 1 Year Parts Warranty");
    setEmiEligible(true);
    setEmiMonths(12);
    setIsFeatured(false);
    setFeaturedOrder(10);
    setIsActive(true);
    setShortDescription("");
    setDescription("");
    setVideoUrl("");
    setVideoPosterUrl("");
    setImages([{ url: "/images/products/ac-gree.svg", isPrimary: true }]);
    setSpecs([{ label: "Compressor", value: "Inverter" }]);
    setVariants([]);
    setModalOpen(true);
  };

  const openEdit = (p: ProductRow) => {
    setEditingId(p.id);
    setName(p.name);
    setSku(p.sku);
    setBrandId(p.brandId);
    setCategoryId(p.categoryId);
    setSubcategoryId(p.subcategoryId || "");
    setPrice(p.price);
    setCompareAtPrice(p.compareAtPrice ? String(p.compareAtPrice) : "");
    setCostPrice(p.costPrice ? String(p.costPrice) : "");
    setStock(p.stock);
    setWarrantyText(p.warrantyText);
    setEmiEligible(p.emiEligible);
    setEmiMonths(p.emiMonths);
    setIsFeatured(p.isFeatured);
    setFeaturedOrder(p.featuredOrder);
    setIsActive(p.isActive);
    setShortDescription(p.shortDescription);
    setDescription(p.description);
    setVideoUrl(p.videoUrl || "");
    setVideoPosterUrl(p.videoPosterUrl || "");
    setImages(
      p.images.length
        ? p.images.map((i) => ({ url: i.url, isPrimary: i.isPrimary }))
        : [{ url: "/images/products/ac-gree.svg", isPrimary: true }]
    );
    setSpecs(safeJsonParse<Array<{ label: string; value: string }>>(p.specsJson, []));
    setVariants(
      p.variants.map((v) => ({
        attributeName: v.attributeName,
        label: v.label,
        sku: v.sku,
        price: v.price,
        compareAtPrice: v.compareAtPrice,
        stock: v.stock,
        imageUrl: v.imageUrl || "",
      }))
    );
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const payload = {
        name,
        sku,
        brandId,
        categoryId,
        subcategoryId: subcategoryId || null,
        price: Number(price),
        compareAtPrice: compareAtPrice ? Number(compareAtPrice) : null,
        costPrice: costPrice ? Number(costPrice) : null,
        stock: Number(stock),
        warrantyText,
        emiEligible,
        emiMonths: Number(emiMonths),
        isFeatured,
        featuredOrder: Number(featuredOrder),
        isActive,
        shortDescription,
        description,
        videoUrl: videoUrl.trim() || null,
        videoPosterUrl: videoPosterUrl.trim() || null,
        images: images
          .filter((i) => i.url.trim())
          .map((i, idx) => ({ url: i.url.trim(), isPrimary: i.isPrimary, sortOrder: idx })),
        specs: specs.filter((s) => s.label.trim() && s.value.trim()),
        variants: variants
          .filter((v) => v.label.trim() && v.sku.trim())
          .map((v) => ({
            ...v,
            price: Number(v.price),
            compareAtPrice: v.compareAtPrice ? Number(v.compareAtPrice) : null,
            stock: Number(v.stock),
            imageUrl: v.imageUrl.trim() || null,
          })),
      };

      const res = await fetch(editingId ? `/api/products/${editingId}` : "/api/products", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg(data.error || "Failed to save product");
        return;
      }
      setModalOpen(false);
      setMsg(editingId ? "Product updated successfully." : "New product published to storefront.");
      await loadAll();
    } finally {
      setSaving(false);
    }
  };

  const handleArchiveToggle = async (p: ProductRow) => {
    await fetch(`/api/products/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isArchived: !p.isArchived, isActive: p.isArchived }),
    });
    loadAll();
  };

  const handleDelete = async (p: ProductRow) => {
    if (!confirm(`Permanently delete "${p.name}"?`)) return;
    const res = await fetch(`/api/products/${p.id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || "Delete failed");
      return;
    }
    setMsg(data.archivedInsteadOfDeleted ? "Product archived (has order history)." : "Product deleted.");
    loadAll();
  };

  const activeCategory = categories.find((c) => c.id === categoryId);
  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase()) ||
      p.brand.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-2xl text-bre-ink">Products & Variations</h1>
          <p className="text-xs text-bre-muted">
            Upload electronics, manage capacities/sizes variations, pricing, warranty & featured flags.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="h-10 px-4 rounded-lg bg-bre-red hover:bg-bre-redHover text-white text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Upload New Product</span>
        </button>
      </div>

      {msg && (
        <div className="px-4 py-2.5 rounded-lg bg-blue-50 border border-blue-200 text-xs font-semibold text-bre-blue flex items-center justify-between">
          <span>{msg}</span>
          <button type="button" onClick={() => setMsg(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="bg-white border border-bre-border rounded-xl p-3 flex items-center gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by product name, SKU, or brand..."
          className="w-full max-w-md h-9 px-3 rounded-lg border border-bre-border text-xs"
        />
        <span className="text-xs text-bre-muted ml-auto">{filteredProducts.length} products</span>
      </div>

      <div className="bg-white border border-bre-border rounded-xl overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-bre-surface border-b border-bre-border text-bre-muted">
            <tr>
              <th className="text-left px-4 py-3 font-semibold">Product</th>
              <th className="text-left px-4 py-3 font-semibold">Category</th>
              <th className="text-right px-4 py-3 font-semibold">Price</th>
              <th className="text-center px-4 py-3 font-semibold">Stock / Vars</th>
              <th className="text-center px-4 py-3 font-semibold">Featured</th>
              <th className="text-right px-4 py-3 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-bre-border">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-bre-muted">
                  Loading products...
                </td>
              </tr>
            ) : (
              filteredProducts.map((p) => (
                <tr key={p.id} className={p.isArchived ? "bg-gray-50 opacity-60" : ""}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={p.images[0]?.url || "/images/products/ac-gree.svg"}
                        alt={p.name}
                        className="w-11 h-11 rounded border border-bre-border bg-bre-surface p-1 object-contain shrink-0"
                      />
                      <div>
                        <p className="font-semibold text-bre-ink">{p.name}</p>
                        <p className="text-[11px] text-bre-muted font-mono">
                          {p.brand.name} • {p.sku}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-bre-muted">
                    <p className="text-bre-ink font-medium">{p.category.name}</p>
                    {p.subcategory && <p className="text-[11px]">{p.subcategory.name}</p>}
                  </td>
                  <td className="px-4 py-3 text-right font-bold tabular-nums text-bre-ink">
                    {formatBDT(p.price)}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span
                      className={`px-2 py-0.5 rounded font-semibold ${
                        p.stock <= 5 ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {p.stock} units
                    </span>
                    {p.variants.length > 0 && (
                      <p className="text-[10px] text-bre-muted mt-0.5">{p.variants.length} variations</p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center">
                    {p.isFeatured ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 text-bre-blue font-semibold">
                        <Star className="w-3 h-3 fill-bre-blue" /> #{p.featuredOrder}
                      </span>
                    ) : (
                      <span className="text-bre-muted">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="px-2.5 py-1 rounded border border-bre-border hover:border-bre-blue text-bre-ink font-semibold inline-flex items-center gap-1"
                    >
                      <Edit3 className="w-3 h-3" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleArchiveToggle(p)}
                      className="px-2.5 py-1 rounded border border-bre-border hover:bg-bre-surface text-bre-muted font-semibold inline-flex items-center gap-1"
                    >
                      <Archive className="w-3 h-3" /> {p.isArchived ? "Restore" : "Archive"}
                    </button>
                    {userRole === "ADMIN" && (
                      <button
                        type="button"
                        onClick={() => handleDelete(p)}
                        className="px-2 py-1 rounded border border-red-200 text-bre-red hover:bg-red-50 inline-flex items-center"
                        title="Delete permanently (Admin only)"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Product Upload / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
          <div className="fixed inset-0 bg-black/50" onClick={() => setModalOpen(false)} />
          <form
            onSubmit={handleSave}
            className="relative z-10 w-full max-w-4xl bg-white rounded-2xl border border-bre-border shadow-2xl max-h-[92vh] flex flex-col overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-bre-border flex items-center justify-between">
              <h2 className="font-display font-bold text-base text-bre-ink">
                {editingId ? "Edit Product & Variations" : "Upload New Product"}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-bre-muted">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-5 text-xs">
              <div className="grid sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block font-semibold mb-1">Product Name *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-bre-border"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Base SKU *</label>
                  <input
                    type="text"
                    required
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-bre-border font-mono"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold mb-1">Brand *</label>
                  <select
                    value={brandId}
                    onChange={(e) => setBrandId(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-bre-border bg-white"
                  >
                    {brands.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Category *</label>
                  <select
                    value={categoryId}
                    onChange={(e) => {
                      const cid = e.target.value;
                      setCategoryId(cid);
                      const cat = categories.find((c) => c.id === cid);
                      setSubcategoryId(cat?.children[0]?.id || "");
                    }}
                    className="w-full h-9 px-3 rounded-lg border border-bre-border bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Subcategory</label>
                  <select
                    value={subcategoryId}
                    onChange={(e) => setSubcategoryId(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-bre-border bg-white"
                  >
                    <option value="">None</option>
                    {activeCategory?.children.map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {sub.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block font-semibold mb-1">Sale Price (৳) *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={price}
                    onChange={(e) => setPrice(Number(e.target.value))}
                    className="w-full h-9 px-3 rounded-lg border border-bre-border tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">MRP / Old Price (৳)</label>
                  <input
                    type="number"
                    value={compareAtPrice}
                    onChange={(e) => setCompareAtPrice(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-bre-border tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Stock *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={stock}
                    onChange={(e) => setStock(Number(e.target.value))}
                    className="w-full h-9 px-3 rounded-lg border border-bre-border tabular-nums"
                  />
                </div>
                {userRole === "ADMIN" && (
                  <div>
                    <label className="block font-semibold mb-1 text-bre-red">Cost Price (Admin Only)</label>
                    <input
                      type="number"
                      value={costPrice}
                      onChange={(e) => setCostPrice(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg border border-bre-border tabular-nums"
                    />
                  </div>
                )}
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold mb-1">Short Description</label>
                  <input
                    type="text"
                    value={shortDescription}
                    onChange={(e) => setShortDescription(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-bre-border"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Official Warranty</label>
                  <input
                    type="text"
                    value={warrantyText}
                    onChange={(e) => setWarrantyText(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-bre-border"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Full Product Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-bre-border"
                />
              </div>

              {/* Images */}
              <div className="p-3.5 rounded-xl bg-bre-surface border border-bre-border space-y-3">
                <div className="flex items-center justify-between">
                  <p className="font-bold text-bre-ink">Product Images</p>
                  <button
                    type="button"
                    onClick={() => setImages([...images, { url: "", isPrimary: false }])}
                    className="text-bre-blue font-semibold hover:underline"
                  >
                    + Add Image
                  </button>
                </div>
                {images.map((img, idx) => (
                  <div key={idx} className="grid sm:grid-cols-12 gap-2 items-end bg-white p-2.5 rounded-lg border border-bre-border">
                    <div className="sm:col-span-9">
                      <ImageUploader
                        label={`Image #${idx + 1}`}
                        value={img.url}
                        onChange={(url) => {
                          const next = [...images];
                          next[idx] = { ...next[idx], url };
                          setImages(next);
                        }}
                      />
                    </div>
                    <div className="sm:col-span-3 flex items-center justify-end gap-2">
                      <label className="inline-flex items-center gap-1 cursor-pointer">
                        <input
                          type="radio"
                          name="primaryImg"
                          checked={img.isPrimary}
                          onChange={() =>
                            setImages(images.map((im, i) => ({ ...im, isPrimary: i === idx })))
                          }
                        />
                        <span>Primary</span>
                      </label>
                      {images.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setImages(images.filter((_, i) => i !== idx))}
                          className="text-bre-red font-semibold"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Product Variations */}
              <div className="p-3.5 rounded-xl bg-bre-surface border border-bre-border space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-bold text-bre-ink">Product Variations (Capacity / Screen Size / Color)</p>
                    <p className="text-[11px] text-bre-muted">
                      Each variation gets its own SKU, BDT price & stock level.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setVariants([
                        ...variants,
                        {
                          attributeName: "Capacity",
                          label: "1.5 Ton",
                          sku: `${sku}-V${variants.length + 1}`,
                          price,
                          compareAtPrice: null,
                          stock: 5,
                          imageUrl: "",
                        },
                      ])
                    }
                    className="px-3 py-1.5 rounded-lg bg-bre-blue text-white font-semibold"
                  >
                    + Add Variation
                  </button>
                </div>

                {variants.map((v, idx) => (
                  <div key={idx} className="grid grid-cols-2 sm:grid-cols-6 gap-2 bg-white p-2.5 rounded-lg border border-bre-border">
                    <input
                      type="text"
                      placeholder="Attr (e.g. Capacity)"
                      value={v.attributeName}
                      onChange={(e) => {
                        const next = [...variants];
                        next[idx].attributeName = e.target.value;
                        setVariants(next);
                      }}
                      className="h-8 px-2 rounded border border-bre-border"
                    />
                    <input
                      type="text"
                      placeholder="Label (e.g. 1.5 Ton)"
                      value={v.label}
                      onChange={(e) => {
                        const next = [...variants];
                        next[idx].label = e.target.value;
                        setVariants(next);
                      }}
                      className="h-8 px-2 rounded border border-bre-border"
                    />
                    <input
                      type="text"
                      placeholder="Variant SKU"
                      value={v.sku}
                      onChange={(e) => {
                        const next = [...variants];
                        next[idx].sku = e.target.value;
                        setVariants(next);
                      }}
                      className="h-8 px-2 rounded border border-bre-border font-mono"
                    />
                    <input
                      type="number"
                      placeholder="Price"
                      value={v.price}
                      onChange={(e) => {
                        const next = [...variants];
                        next[idx].price = Number(e.target.value);
                        setVariants(next);
                      }}
                      className="h-8 px-2 rounded border border-bre-border tabular-nums"
                    />
                    <input
                      type="number"
                      placeholder="Stock"
                      value={v.stock}
                      onChange={(e) => {
                        const next = [...variants];
                        next[idx].stock = Number(e.target.value);
                        setVariants(next);
                      }}
                      className="h-8 px-2 rounded border border-bre-border tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => setVariants(variants.filter((_, i) => i !== idx))}
                      className="h-8 rounded border border-red-200 text-bre-red font-semibold hover:bg-red-50"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>

              {/* Specs & Video */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="p-3.5 rounded-xl bg-bre-surface border border-bre-border space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-bre-ink">Specifications</p>
                    <button
                      type="button"
                      onClick={() => setSpecs([...specs, { label: "", value: "" }])}
                      className="text-bre-blue font-semibold"
                    >
                      + Add Spec
                    </button>
                  </div>
                  {specs.map((s, idx) => (
                    <div key={idx} className="flex gap-1.5">
                      <input
                        type="text"
                        placeholder="Label"
                        value={s.label}
                        onChange={(e) => {
                          const next = [...specs];
                          next[idx].label = e.target.value;
                          setSpecs(next);
                        }}
                        className="w-1/2 h-8 px-2 rounded border border-bre-border bg-white"
                      />
                      <input
                        type="text"
                        placeholder="Value"
                        value={s.value}
                        onChange={(e) => {
                          const next = [...specs];
                          next[idx].value = e.target.value;
                          setSpecs(next);
                        }}
                        className="w-1/2 h-8 px-2 rounded border border-bre-border bg-white"
                      />
                    </div>
                  ))}
                </div>

                <div className="p-3.5 rounded-xl bg-bre-surface border border-bre-border space-y-3">
                  <p className="font-bold text-bre-ink">Optional Product Video & Custom Poster</p>
                  <input
                    type="text"
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    placeholder="YouTube URL (https://youtube.com/watch?v=...)"
                    className="w-full h-9 px-3 rounded-lg border border-bre-border bg-white"
                  />
                  <ImageUploader
                    label="Custom Video Poster / Iframe Thumbnail"
                    value={videoPosterUrl}
                    onChange={setVideoPosterUrl}
                  />
                </div>
              </div>

              {/* Featured, EMI & Status toggles */}
              <div className="flex flex-wrap items-center gap-5 pt-1">
                <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                  />
                  <span>Include in Featured Slider</span>
                </label>
                {isFeatured && (
                  <label className="inline-flex items-center gap-2">
                    <span className="font-semibold">Rotation Order:</span>
                    <input
                      type="number"
                      min={1}
                      value={featuredOrder}
                      onChange={(e) => setFeaturedOrder(Number(e.target.value))}
                      className="w-20 h-8 px-2 rounded border border-bre-border tabular-nums"
                    />
                  </label>
                )}
                <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={emiEligible}
                    onChange={(e) => setEmiEligible(e.target.checked)}
                  />
                  <span>EMI Eligible ({emiMonths} mo)</span>
                </label>
                <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                  />
                  <span>Published on Storefront</span>
                </label>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-bre-border flex items-center justify-end gap-2.5 bg-bre-surface">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="h-9 px-4 rounded-lg border border-bre-border bg-white text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-9 px-5 rounded-lg bg-bre-red hover:bg-bre-redHover text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                <Check className="w-4 h-4" />
                <span>{saving ? "Saving..." : "Save Product"}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
