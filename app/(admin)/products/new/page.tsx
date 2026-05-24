"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronLeft, ImagePlus } from "lucide-react";
import { mockCategories } from "@/lib/mock/categories";

export default function AddProductPage() {
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [sku, setSku] = useState("");
  const [description, setDescription] = useState("");
  const [mrp, setMrp] = useState(0);
  const [salePrice, setSalePrice] = useState(0);
  const [stock, setStock] = useState(0);
  const [lowStockThreshold, setLowStockThreshold] = useState(10);
  const [category, setCategory] = useState("");
  const [subcategory, setSubcategory] = useState("");
  const [slug, setSlug] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isBestSeller, setIsBestSeller] = useState(false);
  const [isNewArrival, setIsNewArrival] = useState(false);
  const [metaDescription, setMetaDescription] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");

  const selectedCategory = mockCategories.find((c) => c.name === category);
  const discountPct = mrp > 0 && salePrice > 0 ? Math.round(((mrp - salePrice) / mrp) * 100) : 0;

  function handleTagKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && tagInput.trim()) {
      e.preventDefault();
      if (!tags.includes(tagInput.trim())) {
        setTags([...tags, tagInput.trim()]);
      }
      setTagInput("");
    }
  }

  function removeTag(tag: string) {
    setTags(tags.filter((t) => t !== tag));
  }

  function handleNameChange(val: string) {
    setName(val);
    setSlug(val.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""));
  }

  const inputCls = "bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-primary w-full font-normal";
  const labelCls = "block text-text-secondary text-xs font-medium mb-1.5 uppercase tracking-wide";

  function Toggle({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
    return (
      <label className="flex items-center justify-between cursor-pointer py-2.5 border-b border-divider last:border-0">
        <span className="text-text-primary text-sm">{label}</span>
        <div
          onClick={onChange}
          className={`relative w-10 h-5 rounded-full transition-colors cursor-pointer flex-shrink-0 ${checked ? "bg-accent" : "bg-surface-variant border border-divider"}`}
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
            <span className="text-text-primary font-medium">Add New Product</span>
          </div>
          <h1 className="text-text-primary font-semibold text-xl mt-0.5">Add New Product</h1>
        </div>
      </div>

      {/* Form */}
      <div className="grid grid-cols-5 gap-5 pb-24">
        {/* LEFT — 3/5 */}
        <div className="col-span-3 space-y-4">
          {/* Basic Info */}
          <div className="bg-surface rounded-card shadow-card p-5">
            <h3 className="text-text-primary font-semibold text-base mb-4">Basic Info</h3>
            <div className="space-y-4">
              <div>
                <label className={labelCls}>Product Name <span className="text-error">*</span></label>
                <input
                  className={inputCls}
                  placeholder="e.g. Classmate Spiral Notebook A5"
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Description</label>
                <textarea
                  rows={4}
                  className="bg-surface-variant border border-divider rounded-input px-3 py-2.5 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-primary w-full font-normal resize-none"
                  placeholder="Describe the product for customers..."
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
              <div>
                <label className={labelCls}>Tags</label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 bg-primary-surface text-primary text-xs font-medium px-2.5 py-1 rounded-pill"
                    >
                      {tag}
                      <button onClick={() => removeTag(tag)} className="text-primary/60 hover:text-error ml-0.5">×</button>
                    </span>
                  ))}
                </div>
                <input
                  className={inputCls}
                  placeholder="Type a tag and press Enter..."
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={handleTagKeyDown}
                />
                <p className="text-text-tertiary text-xs mt-1">Press Enter to add each tag</p>
              </div>
            </div>
          </div>

          {/* Pricing & Stock */}
          <div className="bg-surface rounded-card shadow-card p-5">
            <h3 className="text-text-primary font-semibold text-base mb-4">Pricing & Stock</h3>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className={labelCls}>MRP (₹) <span className="text-error">*</span></label>
                <input className={inputCls} type="number" min="0" placeholder="0" value={mrp || ""} onChange={(e) => setMrp(Number(e.target.value))} />
              </div>
              <div>
                <label className={labelCls}>Sale Price (₹) <span className="text-error">*</span></label>
                <input className={inputCls} type="number" min="0" placeholder="0" value={salePrice || ""} onChange={(e) => setSalePrice(Number(e.target.value))} />
              </div>
              <div>
                <label className={labelCls}>Stock Qty <span className="text-error">*</span></label>
                <input className={inputCls} type="number" min="0" placeholder="0" value={stock || ""} onChange={(e) => setStock(Number(e.target.value))} />
              </div>
            </div>

            {discountPct > 0 && (
              <div className="mt-3 flex items-center gap-2">
                <span className="bg-success-surface text-success rounded-pill px-3 py-1 text-xs font-semibold">
                  {discountPct}% off
                </span>
                <span className="text-text-tertiary text-xs">This discount badge will appear on the app</span>
              </div>
            )}

            <div className="mt-4">
              <label className={labelCls}>Low Stock Alert Threshold</label>
              <input
                className={inputCls}
                type="number"
                min="1"
                placeholder="10"
                value={lowStockThreshold || ""}
                onChange={(e) => setLowStockThreshold(Number(e.target.value))}
                style={{ maxWidth: "160px" }}
              />
              <p className="text-text-tertiary text-xs mt-1">Alert when stock falls below this number</p>
            </div>
          </div>

          {/* Variants */}
          <div className="bg-surface rounded-card shadow-card p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-text-primary font-semibold text-base">Variants</h3>
              <span className="text-text-tertiary text-xs bg-surface-variant px-2.5 py-1 rounded-pill">Optional</span>
            </div>
            <p className="text-text-tertiary text-sm mb-3">
              Add variants for different sizes, packs, or colours. Each variant can have its own price and stock.
            </p>
            <button className="border border-dashed border-divider text-text-secondary font-medium text-sm rounded-button h-10 px-4 hover:border-primary hover:text-primary transition-colors w-full">
              + Add Variant
            </button>
          </div>
        </div>

        {/* RIGHT — 2/5 */}
        <div className="col-span-2 space-y-4">
          {/* Product Images */}
          <div className="bg-surface rounded-card shadow-card p-5">
            <h3 className="text-text-primary font-semibold text-base mb-3">Product Images</h3>
            <div className="border-2 border-dashed border-divider rounded-card p-8 flex flex-col items-center justify-center hover:border-accent/50 transition-colors cursor-pointer group">
              <ImagePlus className="w-10 h-10 text-text-tertiary group-hover:text-accent transition-colors mb-2" />
              <p className="text-text-secondary text-sm font-medium">Drag product photos here</p>
              <p className="text-text-tertiary text-xs mt-1">or <span className="text-accent font-medium cursor-pointer">Browse Files</span></p>
              <p className="text-text-tertiary text-[10px] mt-2">PNG, JPG up to 5MB · Recommended: 800×800px</p>
            </div>

            {/* Placeholder thumbnails */}
            <div className="grid grid-cols-4 gap-2 mt-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="aspect-square bg-surface-variant rounded-card border border-divider flex items-center justify-center">
                  <ImagePlus className="w-5 h-5 text-text-tertiary/40" />
                </div>
              ))}
            </div>
          </div>

          {/* Category */}
          <div className="bg-surface rounded-card shadow-card p-5">
            <h3 className="text-text-primary font-semibold text-base mb-4">Category</h3>
            <div className="space-y-3">
              <div>
                <label className={labelCls}>Category <span className="text-error">*</span></label>
                <select
                  value={category}
                  onChange={(e) => { setCategory(e.target.value); setSubcategory(""); }}
                  className="bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary focus:outline-none focus:border-primary w-full font-normal"
                >
                  <option value="">Select category</option>
                  {mockCategories.map((c) => (
                    <option key={c.id} value={c.name}>{c.icon} {c.name}</option>
                  ))}
                </select>
              </div>
              {selectedCategory && selectedCategory.subcategories.length > 0 && (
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
            <h3 className="text-text-primary font-semibold text-base mb-2">Status & Visibility</h3>
            <div>
              <Toggle checked={isActive} onChange={() => setIsActive(!isActive)} label="Active (visible in app)" />
              <Toggle checked={isFeatured} onChange={() => setIsFeatured(!isFeatured)} label="Featured on Homepage" />
              <Toggle checked={isBestSeller} onChange={() => setIsBestSeller(!isBestSeller)} label="Best Seller" />
              <Toggle checked={isNewArrival} onChange={() => setIsNewArrival(!isNewArrival)} label="New Arrival" />
            </div>
          </div>

          {/* SEO */}
          <div className="bg-surface rounded-card shadow-card p-5">
            <h3 className="text-text-primary font-semibold text-base mb-4">SEO</h3>
            <div className="space-y-4">
              <div>
                <label className={labelCls}>URL Slug</label>
                <input
                  className={inputCls}
                  placeholder="classmate-spiral-notebook-a5"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                />
                <p className="text-text-tertiary text-xs mt-1.5">
                  /products/<span className="text-accent font-medium">{slug || "url-slug"}</span>
                </p>
              </div>
              <div>
                <label className={labelCls}>Meta Description</label>
                <textarea
                  rows={2}
                  className="bg-surface-variant border border-divider rounded-input px-3 py-2.5 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-primary w-full font-normal resize-none"
                  placeholder="Brief description for search engines (max 160 chars)..."
                  value={metaDescription}
                  onChange={(e) => setMetaDescription(e.target.value)}
                  maxLength={160}
                />
                <p className="text-text-tertiary text-xs mt-1 text-right">{metaDescription.length}/160</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Footer */}
      <div className="fixed bottom-0 left-[240px] right-0 bg-surface border-t border-divider px-6 py-4 flex items-center justify-end gap-3 z-40">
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
