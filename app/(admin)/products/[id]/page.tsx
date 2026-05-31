"use client";

import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronLeft, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

import { useAdminCategories } from "@/lib/api/categories";
import {
  ProductDraft,
  useAdminProduct,
  useCreateProduct,
  useUpdateProduct,
} from "@/lib/api/products";
import ProductImageUpload from "@/components/shared/product-image-upload";

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <label className="flex items-center justify-between cursor-pointer py-2">
      <span className="text-text-primary text-sm">{label}</span>
      <div
        onClick={onChange}
        className={`relative w-10 h-5 rounded-full transition-colors cursor-pointer ${
          checked ? "bg-accent" : "bg-surface-variant border border-divider"
        }`}
      >
        <div
          className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${
            checked ? "translate-x-5" : "translate-x-0.5"
          }`}
        />
      </div>
    </label>
  );
}

export default function ProductFormPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const isNew = id === "new";

  const existing = useAdminProduct(isNew ? null : id);
  const categories = useAdminCategories();
  const create = useCreateProduct();
  const update = useUpdateProduct(isNew ? "" : id);

  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [sku, setSku] = useState("");
  const [description, setDescription] = useState("");
  const [mrp, setMrp] = useState(0);
  const [salePrice, setSalePrice] = useState(0);
  const [stock, setStock] = useState(0);
  const [lowStockThreshold, setLowStockThreshold] = useState(5);
  const [category, setCategory] = useState("");
  const [subcategory, setSubcategory] = useState("");
  const [slug, setSlug] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isBestSeller, setIsBestSeller] = useState(false);
  const [isNewArrival, setIsNewArrival] = useState(false);
  const [images, setImages] = useState<string[]>([]);

  useEffect(() => {
    if (existing.data) {
      const p = existing.data;
      setName(p.name);
      setBrand(p.brand);
      setSku(p.sku ?? "");
      setDescription(p.description ?? "");
      setMrp(p.mrp);
      setSalePrice(p.salePrice);
      setStock(p.stock);
      setLowStockThreshold(p.lowStockThreshold);
      setCategory(p.category);
      setSubcategory(p.subcategory ?? "");
      setSlug(p.slug);
      setIsActive(p.status === "Active");
      setIsFeatured(p.featured);
      setIsBestSeller(p.bestSeller);
      setIsNewArrival(p.newArrival);
      setImages(p.images ?? (p.imageUrl ? [p.imageUrl] : []));
    }
  }, [existing.data]);

  const selectedCategory = (categories.data ?? []).find((c) => c.name === category);
  const discountPct = mrp > 0 ? Math.round(((mrp - salePrice) / mrp) * 100) : 0;

  const inputCls =
    "bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-primary w-full font-normal";
  const labelCls = "block text-text-secondary text-sm font-medium mb-2";

  const onSubmit = async (publishStatus: "Active" | "Draft") => {
    if (!name.trim() || !brand.trim() || !category || mrp <= 0 || salePrice <= 0) {
      toast.error("Fill name, brand, category, MRP and sale price");
      return;
    }
    const draft: ProductDraft = {
      name: name.trim(),
      brand: brand.trim(),
      sku: sku.trim() || undefined,
      slug: slug.trim() || undefined,
      category,
      subcategory: subcategory || undefined,
      description: description.trim() || undefined,
      mrp,
      salePrice,
      stock,
      lowStockThreshold,
      status: publishStatus === "Active" && isActive ? "Active" : "Draft",
      featured: isFeatured,
      bestSeller: isBestSeller,
      newArrival: isNewArrival,
      images,
      imageUrl: images[0],
    };
    try {
      if (isNew) {
        const created = await create.mutateAsync(draft);
        toast.success("Product created");
        router.push(`/products/${created.id}`);
      } else {
        await update.mutateAsync(draft);
        toast.success("Product saved");
      }
    } catch (err) {
      toast.error((err as Error).message || "Save failed");
    }
  };

  if (!isNew && existing.isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-64">
        <Loader2 className="w-6 h-6 text-text-tertiary animate-spin" />
        <p className="text-text-tertiary text-sm mt-3">Loading product…</p>
      </div>
    );
  }

  return (
    <div>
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
            {isNew ? "Add New Product" : `Edit: ${existing.data?.name ?? name}`}
          </h1>
        </div>
      </div>

      <div className="grid grid-cols-5 gap-5 pb-24">
        <div className="col-span-3 space-y-4">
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

          <div className="bg-surface rounded-card shadow-card p-5">
            <h3 className="text-text-primary font-semibold text-base mb-4">Pricing & Stock</h3>
            <div className="grid grid-cols-4 gap-4">
              <div>
                <label className={labelCls}>MRP (₹) <span className="text-error">*</span></label>
                <input className={inputCls} type="number" placeholder="0" value={mrp || ""} onChange={(e) => setMrp(Number(e.target.value))} />
              </div>
              <div>
                <label className={labelCls}>Sale Price (₹) <span className="text-error">*</span></label>
                <input className={inputCls} type="number" placeholder="0" value={salePrice || ""} onChange={(e) => setSalePrice(Number(e.target.value))} />
              </div>
              <div>
                <label className={labelCls}>Stock Qty</label>
                <input className={inputCls} type="number" placeholder="0" value={stock || ""} onChange={(e) => setStock(Number(e.target.value))} />
              </div>
              <div>
                <label className={labelCls}>Low Threshold</label>
                <input className={inputCls} type="number" placeholder="5" value={lowStockThreshold || ""} onChange={(e) => setLowStockThreshold(Number(e.target.value))} />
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
        </div>

        <div className="col-span-2 space-y-4">
          <div className="bg-surface rounded-card shadow-card p-5">
            <h3 className="text-text-primary font-semibold text-base mb-3">Product Images</h3>
            <ProductImageUpload
              images={images}
              onChange={setImages}
              productId={isNew ? "new" : id}
            />
          </div>

          <div className="bg-surface rounded-card shadow-card p-5">
            <h3 className="text-text-primary font-semibold text-base mb-4">Category</h3>
            <div className="space-y-3">
              <div>
                <label className={labelCls}>Category</label>
                <select
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value);
                    setSubcategory("");
                  }}
                  className="bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary focus:outline-none focus:border-primary w-full font-normal"
                >
                  <option value="">Select category</option>
                  {(categories.data ?? []).map((c) => (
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

          <div className="bg-surface rounded-card shadow-card p-5">
            <h3 className="text-text-primary font-semibold text-base mb-2">Status</h3>
            <div className="divide-y divide-divider">
              <Toggle checked={isActive} onChange={() => setIsActive(!isActive)} label="Active (visible on app)" />
              <Toggle checked={isFeatured} onChange={() => setIsFeatured(!isFeatured)} label="Featured" />
              <Toggle checked={isBestSeller} onChange={() => setIsBestSeller(!isBestSeller)} label="Best Seller" />
              <Toggle checked={isNewArrival} onChange={() => setIsNewArrival(!isNewArrival)} label="New Arrival" />
            </div>
          </div>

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

      <div className="fixed bottom-0 left-[240px] right-0 bg-surface border-t border-divider p-4 flex items-center justify-end gap-3 z-40">
        <Link href="/products">
          <button className="border border-divider text-text-secondary font-medium text-sm rounded-button h-11 px-5 hover:bg-surface-variant transition-colors">
            Cancel
          </button>
        </Link>
        <button
          onClick={() => onSubmit("Draft")}
          disabled={create.isPending || update.isPending}
          className="border border-primary text-primary font-medium text-sm rounded-button h-11 px-5 hover:bg-primary-surface transition-colors disabled:opacity-50"
        >
          Save Draft
        </button>
        <button
          onClick={() => onSubmit("Active")}
          disabled={create.isPending || update.isPending}
          className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-11 px-6 transition-colors disabled:opacity-60"
        >
          {create.isPending || update.isPending ? "Saving…" : isNew ? "Publish Product" : "Save Product"}
        </button>
      </div>
    </div>
  );
}
