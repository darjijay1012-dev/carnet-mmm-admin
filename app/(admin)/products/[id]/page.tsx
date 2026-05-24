"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import { ChevronLeft, ImagePlus } from "lucide-react";
import { mockProducts } from "@/lib/mock/products";
import { mockCategories } from "@/lib/mock/categories";

export default function ProductFormPage() {
  const params = useParams();
  const isNew = params.id === "new";
  const existing = isNew ? null : mockProducts.find((p) => p.id === params.id);

  const [name, setName] = useState(existing?.name ?? "");
  const [brand, setBrand] = useState(existing?.brand ?? "");
  const [sku, setSku] = useState(existing?.sku ?? "");
  const [description, setDescription] = useState(existing?.description ?? "");
  const [mrp, setMrp] = useState(existing?.mrp ?? 0);
  const [salePrice, setSalePrice] = useState(existing?.salePrice ?? 0);
  const [stock, setStock] = useState(existing?.stock ?? 0);
  const [category, setCategory] = useState(existing?.category ?? "");
  const [subcategory, setSubcategory] = useState(existing?.subcategory ?? "");
  const [slug, setSlug] = useState(existing?.slug ?? "");
  const [isActive, setIsActive] = useState(existing ? existing.status === "Active" : true);
  const [isFeatured, setIsFeatured] = useState(existing?.featured ?? false);
  const [isBestSeller, setIsBestSeller] = useState(existing?.bestSeller ?? false);
  const [isNewArrival, setIsNewArrival] = useState(existing?.newArrival ?? false);

  const selectedCategory = mockCategories.find((c) => c.name === category);
  const discountPct = mrp > 0 ? Math.round(((mrp - salePrice) / mrp) * 100) : 0;

  const inputCls = "bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-primary w-full font-normal";
  const labelCls = "block text-text-secondary text-sm font-medium mb-2";

  function Toggle({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
    return (
      <label className="flex items-center justify-between cursor-pointer py-2">
        <span className="text-text-primary text-sm">{label}</span>
        <div
          onClick={onChange}
          className={`relative w-10 h-5 rounded-full transition-colors cursor-pointer ${checked ? "bg-accent" : "bg-surface-variant border border-divider"}`}
        >
          <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${checked ? "translate-x-5" : "translate-x-0.5"}`} />
        </div>
      </label>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Link href="/products">
          <button className="text-text-tertiary hover:text-text-primary transition-colors p-1 rounded-lg border border-divider">
            <ChevronLeft className="w-5 h-5" />
          </button>
        </Link>
        <div>
          <div className="flex items-center gap-2 text-sm">
            <Link href="/products" className="text-text-secondary hover:text-accent transition-colors">Products</Link>
            <span className="text-text-tertiary">›</span>
            <span className="text-text-primary font-medium">{isNew ? "Add New Product" : "Edit Product"}</span>
          </div>
          <h1 className="text-text-primary font-semibold text-xl mt-0.5">
            {isNew ? "Add New Product" : `Edit: ${existing?.name}`}
          </h1>
        </div>
      </div>

      {/* Form Body */}
      <div className="grid grid-cols-5 gap-5 pb-24">
        {/* LEFT — 3/5 */}
        <div className="col-span-3 space-y-4">
          {/* Basic Info */}
          <div className="bg-surface rounded-card shadow-card p-5">
            <h3 className="text-text-primary font-semibold text-base mb-4">Basic Info</h3>
            <div className="space-y-4">
              <div>
                <label className={labelCls}>Product Name <span className="text-error">*</span></label>
                <input className={inputCls} placeholder="e.g. Classmate Spiral Notebook A5" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div>
                <label className={labelCls}>Description</label>
                <textarea
                  rows={4}
                  className="bg-surface-variant border border-divider rounded-input px-3 py-2.5 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-primary w-full font-normal resize-none"
                  placeholder="Product description for customers…"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Brand <span className="text-error">*</span></label>
                  <input className={inputCls} placeholder="e.g. Classmate" value={brand} onChange={(e) => setBrand(e.target.value)} />
                </div>
                <div>
                  <label className={labelCls}>SKU</label>
                  <input className={inputCls} placeholder="e.g. CLS-NB-A5-001" value={sku} onChange={(e) => setSku(e.target.value)} />
                </div>
              </div>
            </div>
          </div>

          {/* Pricing */}
          <div className="bg-surface rounded-card shadow-card p-5">
            <h3 className="text-text-primary font-semibold text-base mb-4">Pricing & Stock</h3>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className={labelCls}>MRP (₹) <span className="text-error">*</span></label>
                <input className={inputCls} type="number" placeholder="0" value={mrp || ""} onChange={(e) => setMrp(Number(e.target.value))} />
              </div>
              <div>
                <label className={labelCls}>Sale Price (₹) <span className="text-error">*</span></label>
                <input className={inputCls} type="number" placeholder="0" value={salePrice || ""} onChange={(e) => setSalePrice(Number(e.target.value))} />
              </div>
              <div>
                <label className={labelCls}>Stock Qty <span className="text-error">*</span></label>
                <input className={inputCls} type="number" placeholder="0" value={stock || ""} onChange={(e) => setStock(Number(e.target.value))} />
              </div>
            </div>
            {discountPct > 0 && (
              <div className="mt-3 flex items-center gap-2">
                <span className="bg-success-surface text-success rounded-pill px-3 py-1 text-xs font-semibold">
                  {discountPct}% off
                </span>
                <span className="text-text-tertiary text-xs">Customer sees this discount badge</span>
              </div>
            )}
          </div>

          {/* Variants */}
          <div className="bg-surface rounded-card shadow-card p-5">
            <h3 className="text-text-primary font-semibold text-base mb-3">Variants</h3>
            <p className="text-text-tertiary text-sm">No variants added yet. Use variants for different sizes, packs, or colours.</p>
            <button className="mt-3 border border-dashed border-divider text-text-secondary font-medium text-sm rounded-button h-10 px-4 hover:border-primary hover:text-primary transition-colors w-full">
              + Add Variant
            </button>
          </div>
        </div>

        {/* RIGHT — 2/5 */}
        <div className="col-span-2 space-y-4">
          {/* Image Upload */}
          <div className="bg-surface rounded-card shadow-card p-5">
            <h3 className="text-text-primary font-semibold text-base mb-3">Product Images</h3>
            <div className="border-2 border-dashed border-divider rounded-card p-8 flex flex-col items-center justify-center hover:border-primary transition-colors cursor-pointer">
              <ImagePlus className="w-8 h-8 text-text-tertiary mb-2" />
              <p className="text-text-secondary text-sm font-medium">Drop images here or click to upload</p>
              <p className="text-text-tertiary text-xs mt-1">PNG, JPG up to 5MB each</p>
            </div>
            {existing?.imageUrl && (
              <div className="mt-3 bg-surface-variant rounded-card h-24 flex items-center justify-center text-text-tertiary text-sm">
                Existing image: {existing.imageUrl}
              </div>
            )}
          </div>

          {/* Category */}
          <div className="bg-surface rounded-card shadow-card p-5">
            <h3 className="text-text-primary font-semibold text-base mb-4">Category</h3>
            <div className="space-y-3">
              <div>
                <label className={labelCls}>Category</label>
                <select
                  value={category}
                  onChange={(e) => { setCategory(e.target.value); setSubcategory(""); }}
                  className="bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary focus:outline-none focus:border-primary w-full font-normal"
                >
                  <option value="">Select category</option>
                  {mockCategories.map((c) => (
                    <option key={c.id} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </div>
              {selectedCategory && (
                <div>
                  <label className={labelCls}>Subcategory</label>
                  <select
                    value={subcategory}
                    onChange={(e) => setSubcategory(e.target.value)}
                    className="bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary focus:outline-none focus:border-primary w-full font-normal"
                  >
                    <option value="">Select subcategory</option>
                    {selectedCategory.subcategories.map((s) => (
                      <option key={s.id} value={s.name}>{s.name}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>

          {/* Status Toggles */}
          <div className="bg-surface rounded-card shadow-card p-5">
            <h3 className="text-text-primary font-semibold text-base mb-2">Status</h3>
            <div className="divide-y divide-divider">
              <Toggle checked={isActive} onChange={() => setIsActive(!isActive)} label="Active (visible on app)" />
              <Toggle checked={isFeatured} onChange={() => setIsFeatured(!isFeatured)} label="Featured" />
              <Toggle checked={isBestSeller} onChange={() => setIsBestSeller(!isBestSeller)} label="Best Seller" />
              <Toggle checked={isNewArrival} onChange={() => setIsNewArrival(!isNewArrival)} label="New Arrival" />
            </div>
          </div>

          {/* SEO */}
          <div className="bg-surface rounded-card shadow-card p-5">
            <h3 className="text-text-primary font-semibold text-base mb-4">SEO</h3>
            <div>
              <label className={labelCls}>URL Slug</label>
              <input
                className={inputCls}
                placeholder="classmate-spiral-notebook-a5"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
              />
              <p className="text-text-tertiary text-xs mt-1.5">
                /products/<span className="text-accent">{slug || "url-slug"}</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Footer */}
      <div className="fixed bottom-0 left-[240px] right-0 bg-surface border-t border-divider p-4 flex items-center justify-end gap-3 z-40">
        <Link href="/products">
          <button className="border border-divider text-text-secondary font-medium text-sm rounded-button h-11 px-5 hover:bg-surface-variant transition-colors">
            Cancel
          </button>
        </Link>
        <button className="border border-primary text-primary font-medium text-sm rounded-button h-11 px-5 hover:bg-primary-surface transition-colors">
          Save Draft
        </button>
        <button className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-11 px-6 transition-colors">
          Publish Product
        </button>
      </div>
    </div>
  );
}
