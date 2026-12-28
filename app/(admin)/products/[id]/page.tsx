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
import ColorsEditor, {
  blankColor,
  colorFromVariant,
  colorToVariant,
  colorsProblem,
  totalStock,
  type ColorDraft,
} from "@/components/features/products/colors-editor";
import ProductImageUpload from "@/components/shared/product-image-upload";
import { Switch } from "@/components/shared/switch";

/** Web address for a product saved with the slug left blank. Names repeat, so it ends in a few letters of its own. */
const slugFromName = (name: string) =>
  [name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""), Date.now().toString(36).slice(-5)]
    .filter(Boolean)
    .join("-");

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
      <Switch checked={checked} onChange={() => onChange()} label={label} />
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
  // Text, so decimals like "0.25" can be typed. "" = use the store default.
  const [weightKg, setWeightKg] = useState("");
  const [gstRate, setGstRate] = useState<string>("");
  const [hsnCode, setHsnCode] = useState("");
  const [category, setCategory] = useState("");
  const [subcategory, setSubcategory] = useState("");
  const [slug, setSlug] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isBestSeller, setIsBestSeller] = useState(false);
  const [isNewArrival, setIsNewArrival] = useState(false);
  const [images, setImages] = useState<string[]>([]);
  // A product is one item, or comes in colours with photos and stock for each.
  const [inColors, setInColors] = useState(false);
  const [colors, setColors] = useState<ColorDraft[]>([]);

  const chooseKind = (next: boolean) => {
    if (next === inColors) return;
    if (next && colors.length === 0 && (images.length > 0 || stock > 0)) {
      // What has been entered so far is one of the colours; it only needs a name.
      setColors([blankColor({ images, stock: stock ? String(stock) : "" })]);
    }
    if (!next && colors.length > 0) {
      setStock(totalStock(colors));
      setImages(colors.find((c) => c.images.length > 0)?.images ?? []);
    }
    setInColors(next);
  };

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
      setWeightKg(p.weightKg != null ? String(p.weightKg) : "");
      setGstRate(p.gstRate != null ? String(p.gstRate) : "");
      setHsnCode(p.hsnCode ?? "");
      setCategory(p.category);
      setSubcategory(p.subcategory ?? "");
      setSlug(p.slug);
      setIsActive(p.status === "Active");
      setIsFeatured(p.featured);
      setIsBestSeller(p.bestSeller);
      setIsNewArrival(p.newArrival);
      setImages(p.images ?? (p.imageUrl ? [p.imageUrl] : []));
      setInColors(p.hasColors);
      setColors(p.hasColors ? p.variants.map((v) => colorFromVariant(v, p.salePrice)) : []);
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
    const weight = weightKg.trim() === "" ? null : Number(weightKg);
    if (weight != null && (!Number.isFinite(weight) || weight < 0)) {
      toast.error("Weight must be a number of kg, e.g. 0.5");
      return;
    }
    if (hsnCode.trim() && !/^(\d{4}|\d{6}|\d{8})$/.test(hsnCode.trim())) {
      toast.error("HSN code must be 4, 6 or 8 digits");
      return;
    }
    const problem = inColors ? colorsProblem(colors, publishStatus === "Active" && isActive) : null;
    if (problem) {
      toast.error(problem);
      return;
    }
    const draft: ProductDraft = {
      name: name.trim(),
      brand: brand.trim(),
      sku: sku.trim() || undefined,
      slug: slug.trim() || (isNew ? slugFromName(name.trim()) : undefined),
      category,
      subcategory: subcategory || undefined,
      description: description.trim() || undefined,
      mrp,
      salePrice,
      stock: inColors ? totalStock(colors) : stock,
      lowStockThreshold,
      weightKg: weight,
      gstRate: gstRate === "" ? null : Number(gstRate),
      hsnCode: hsnCode.trim() || null,
      status: publishStatus === "Active" && isActive ? "Active" : "Draft",
      featured: isFeatured,
      bestSeller: isBestSeller,
      newArrival: isNewArrival,
      // In colours, the server lists the product with the first colour's photos.
      images: inColors ? [] : images,
      imageUrl: inColors ? undefined : images[0],
      variants: inColors
        ? colors.map(colorToVariant)
        : // Leave other kinds of variant, which this form does not show, alone.
          isNew || existing.data?.hasColors
          ? []
          : undefined,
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
            <h3 className="text-text-primary font-semibold text-base mb-3">What are you adding?</h3>
            <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="What are you adding?">
              {[
                { value: false, title: "Single product", note: "One item, one set of photos" },
                { value: true, title: "Comes in colours", note: "Photos and stock for each colour" },
              ].map((o) => (
                <button
                  key={o.title}
                  type="button"
                  role="radio"
                  aria-checked={inColors === o.value}
                  onClick={() => chooseKind(o.value)}
                  className={`text-left rounded-card border-2 px-4 py-3 transition-colors ${
                    inColors === o.value
                      ? "border-primary bg-primary-surface"
                      : "border-divider hover:border-text-tertiary"
                  }`}
                >
                  <span className="block text-text-primary text-sm font-semibold">{o.title}</span>
                  <span className="block text-text-secondary text-xs mt-0.5">{o.note}</span>
                </button>
              ))}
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
                {inColors ? (
                  <p className="h-11 flex items-center text-sm text-text-primary" title="Set the stock of each colour below">
                    {totalStock(colors)} in all colours
                  </p>
                ) : (
                  <input className={inputCls} type="number" placeholder="0" value={stock || ""} onChange={(e) => setStock(Number(e.target.value))} />
                )}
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

          {inColors && (
            <div className="bg-surface rounded-card shadow-card p-5">
              <h3 className="text-text-primary font-semibold text-base mb-1">Colours</h3>
              <p className="text-text-tertiary text-xs mb-4">
                In the app, choosing a colour shows its photos, price and stock. The first colour is the one shown in
                lists.
              </p>
              <ColorsEditor
                colors={colors}
                onChange={setColors}
                productId={isNew ? "new" : id}
                salePrice={salePrice}
              />
            </div>
          )}

          <div className="bg-surface rounded-card shadow-card p-5">
            <h3 className="text-text-primary font-semibold text-base mb-1">Shipping & Tax</h3>
            <p className="text-text-tertiary text-xs mb-4">
              Delivery is charged on the total weight of the order (weight × quantity), at the per-kg rate in Settings →
              Shipping for the customer&apos;s state.
            </p>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className={labelCls}>Weight per unit (kg)</label>
                <input
                  className={inputCls}
                  type="number"
                  step="0.01"
                  min="0"
                  inputMode="decimal"
                  placeholder="Store default"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                />
                <p className="text-text-tertiary text-xs mt-1.5">Packed weight. e.g. 0.25 for 250 g.</p>
              </div>
              <div>
                <label className={labelCls}>GST Rate</label>
                <select
                  value={gstRate}
                  onChange={(e) => setGstRate(e.target.value)}
                  className="bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary focus:outline-none focus:border-primary w-full font-normal"
                >
                  <option value="">Store default</option>
                  {[0, 5, 12, 18, 28].map((r) => (
                    <option key={r} value={r}>{r}%</option>
                  ))}
                </select>
                <p className="text-text-tertiary text-xs mt-1.5">Included in the sale price. Split CGST + SGST in your state, IGST outside.</p>
              </div>
              <div>
                <label className={labelCls}>HSN Code</label>
                <input
                  className={inputCls}
                  inputMode="numeric"
                  maxLength={8}
                  placeholder="e.g. 4820"
                  value={hsnCode}
                  onChange={(e) => setHsnCode(e.target.value.replace(/\D/g, ""))}
                />
                <p className="text-text-tertiary text-xs mt-1.5">Printed on the tax invoice.</p>
              </div>
            </div>
          </div>
        </div>

        <div className="col-span-2 space-y-4">
          {!inColors && (
            <div className="bg-surface rounded-card shadow-card p-5">
              <h3 className="text-text-primary font-semibold text-base mb-3">Product Images</h3>
              <ProductImageUpload
                images={images}
                onChange={setImages}
                productId={isNew ? "new" : id}
              />
            </div>
          )}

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
