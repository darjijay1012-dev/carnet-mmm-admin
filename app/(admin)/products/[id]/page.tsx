"use client";

import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, ChevronLeft, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

import ColorsEditor, {
  blankColor,
  colorFromVariant,
  colorToVariant,
  colorsProblem,
  totalStock,
  type ColorDraft,
} from "@/components/features/products/colors-editor";
import { QueryError } from "@/components/shared/query-error";
import ProductImageUpload from "@/components/shared/product-image-upload";
import { Switch } from "@/components/shared/switch";
import { ApiError } from "@/lib/api/client";
import { useAdminCategories } from "@/lib/api/categories";
import { ProductDraft, useAdminProduct, useCreateProduct, useUpdateProduct } from "@/lib/api/products";
import { useCan } from "@/lib/hooks/use-can";
import { slugify } from "@/lib/utils/slug";

type Field =
  | "name"
  | "brand"
  | "sku"
  | "category"
  | "subcategory"
  | "mrp"
  | "salePrice"
  | "stock"
  | "lowStockThreshold"
  | "weightKg"
  | "hsnCode"
  | "slug"
  | "images"
  | "colors";
type Errors = Partial<Record<Field, string>>;

const FIELD_ORDER: Field[] = [
  "name",
  "brand",
  "sku",
  "mrp",
  "salePrice",
  "stock",
  "lowStockThreshold",
  "colors",
  "weightKg",
  "hsnCode",
  "images",
  "category",
  "subcategory",
  "slug",
];

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return (
    <label className="flex items-center justify-between cursor-pointer py-2">
      <span className="text-text-primary text-sm">{label}</span>
      <Switch checked={checked} onChange={() => onChange()} label={label} />
    </label>
  );
}

function FieldError({ msg }: { msg?: string }) {
  return msg ? <p className="text-error text-xs mt-1.5">{msg}</p> : null;
}

/** "" → null; otherwise the parsed number (NaN when it isn't one). */
const parseNum = (v: string): number | null => (v.trim() === "" ? null : Number(v));

export default function ProductFormPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const isNew = id === "new";
  const { can } = useCan();
  const canWrite = can("products:write");

  const existing = useAdminProduct(isNew ? null : id);
  const categories = useAdminCategories();
  const create = useCreateProduct();
  const update = useUpdateProduct(isNew ? "" : id);

  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [sku, setSku] = useState("");
  const [description, setDescription] = useState("");
  // Numbers are edited as text so a field can be empty and decimals can be typed.
  const [mrp, setMrp] = useState("");
  const [salePrice, setSalePrice] = useState("");
  const [stock, setStock] = useState("0");
  const [lowStockThreshold, setLowStockThreshold] = useState("5");
  // "" = use the store default.
  const [weightKg, setWeightKg] = useState("");
  const [gstRate, setGstRate] = useState<string>("");
  const [hsnCode, setHsnCode] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [subcategoryId, setSubcategoryId] = useState("");
  const [slug, setSlug] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isBestSeller, setIsBestSeller] = useState(false);
  const [isNewArrival, setIsNewArrival] = useState(false);
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  // A product is one item, or comes in colours with photos and stock for each.
  const [inColors, setInColors] = useState(false);
  const [colors, setColors] = useState<ColorDraft[]>([]);
  const [errors, setErrors] = useState<Errors>({});
  const [dirty, setDirty] = useState(false);

  const loadedFor = useRef<string | null>(null);
  // Category names from an older backend that only returns names, resolved to
  // ids once the category list is in.
  const pendingCategoryNames = useRef<{ category: string; subcategory: string | null } | null>(null);

  useEffect(() => {
    const p = existing.data;
    // Fill the form once per product, so a background refetch never wipes edits.
    if (!p || loadedFor.current === p.id) return;
    loadedFor.current = p.id;
    setName(p.name);
    setBrand(p.brand);
    setSku(p.sku ?? "");
    setDescription(p.description ?? "");
    setMrp(String(p.mrp ?? ""));
    setSalePrice(String(p.salePrice ?? ""));
    setStock(String(p.stock ?? 0));
    setLowStockThreshold(String(p.lowStockThreshold ?? 5));
    setWeightKg(p.weightKg != null ? String(p.weightKg) : "");
    setGstRate(p.gstRate != null ? String(p.gstRate) : "");
    setHsnCode(p.hsnCode ?? "");
    setSlug(p.slug ?? "");
    setIsActive(p.status !== "Draft");
    setIsFeatured(p.featured);
    setIsBestSeller(p.bestSeller);
    setIsNewArrival(p.newArrival);
    setImages(p.images?.length ? p.images : p.imageUrl ? [p.imageUrl] : []);
    setInColors(Boolean(p.hasColors));
    setColors(p.hasColors ? p.variants.map((v) => colorFromVariant(v, p.salePrice)) : []);
    if (p.categoryId) {
      setCategoryId(p.categoryId);
      setSubcategoryId(p.subcategoryId ?? "");
    } else {
      pendingCategoryNames.current = { category: p.category, subcategory: p.subcategory ?? null };
    }
    setDirty(false);
  }, [existing.data]);

  useEffect(() => {
    const pendingNames = pendingCategoryNames.current;
    if (!pendingNames || !categories.data) return;
    pendingCategoryNames.current = null;
    const cat = categories.data.find((c) => c.name === pendingNames.category || c.id === pendingNames.category);
    if (!cat) return;
    setCategoryId(cat.id);
    const sub = cat.subcategories.find(
      (s) => s.name === pendingNames.subcategory || s.id === pendingNames.subcategory,
    );
    setSubcategoryId(sub?.id ?? "");
    // Either can arrive first: with the categories already loaded, waiting for
    // them alone left the category blank.
  }, [categories.data, existing.data]);

  // Warn before leaving with unsaved edits.
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const selectedCategory = (categories.data ?? []).find((c) => c.id === categoryId);
  const mrpNum = parseNum(mrp);
  const saleNum = parseNum(salePrice);
  const discountPct =
    mrpNum && saleNum && mrpNum > 0 && saleNum > 0 && saleNum <= mrpNum
      ? Math.round(((mrpNum - saleNum) / mrpNum) * 100)
      : 0;
  const slugPreview = useMemo(() => slugify(slug || name), [slug, name]);
  const saving = create.isPending || update.isPending;

  /** Wraps a setter so editing a field clears its error and marks the form dirty. */
  const edit =
    <T,>(setter: (v: T) => void, field?: Field) =>
    (v: T) => {
      setter(v);
      setDirty(true);
      if (field) setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
    };

  const chooseKind = (next: boolean) => {
    if (next === inColors) return;
    if (uploading) {
      toast.error("Wait for the images to finish uploading");
      return;
    }
    if (next && colors.length === 0 && (images.length > 0 || (parseNum(stock) ?? 0) > 0)) {
      // What has been entered so far is one of the colours; it only needs a name.
      setColors([blankColor({ images, stock })]);
    }
    if (!next && colors.length > 0) {
      setStock(String(totalStock(colors)));
      setImages(colors.find((c) => c.images.length > 0)?.images ?? []);
    }
    edit(setInColors, "colors")(next);
  };

  const validate = (publishing: boolean): Errors => {
    const e: Errors = {};
    if (!name.trim()) e.name = "Product name is required";
    if (!brand.trim()) e.brand = "Brand is required";
    if (!categoryId) e.category = "Pick a category";
    if (mrpNum === null) e.mrp = "MRP is required";
    else if (!Number.isFinite(mrpNum) || mrpNum <= 0) e.mrp = "MRP must be a number greater than 0";
    if (saleNum === null) e.salePrice = "Sale price is required";
    else if (!Number.isFinite(saleNum) || saleNum <= 0) e.salePrice = "Sale price must be a number greater than 0";
    else if (mrpNum && Number.isFinite(mrpNum) && saleNum > mrpNum) e.salePrice = "Sale price can't be more than the MRP";
    const stockNum = parseNum(stock) ?? 0;
    if (inColors) {
      const problem = colorsProblem(colors, { publishing, mrp: mrpNum });
      if (problem) e.colors = problem;
    } else if (!Number.isInteger(stockNum) || stockNum < 0) e.stock = "Stock must be a whole number, 0 or more";
    const thresholdNum = parseNum(lowStockThreshold) ?? 0;
    if (!Number.isInteger(thresholdNum) || thresholdNum < 0) e.lowStockThreshold = "Must be a whole number, 0 or more";
    const weight = parseNum(weightKg);
    if (weight !== null && (!Number.isFinite(weight) || weight < 0 || weight > 1000)) {
      e.weightKg = "Weight must be in kg, e.g. 0.5";
    }
    if (hsnCode.trim() && !/^(\d{4}|\d{6}|\d{8})$/.test(hsnCode.trim())) e.hsnCode = "HSN code must be 4, 6 or 8 digits";
    if (slug.trim() && !slugify(slug)) e.slug = "Slug must contain letters or numbers";
    return e;
  };

  const onSubmit = async (mode: "draft" | "publish") => {
    if (saving) return;
    if (uploading) {
      toast.error("Wait for the images to finish uploading");
      return;
    }
    // New products: "Publish" makes them live. Existing: "Save" keeps the
    // Active switch's choice. "Save Draft" always hides the product.
    const status: "Active" | "Draft" = mode === "draft" ? "Draft" : isNew || isActive ? "Active" : "Draft";
    const found = validate(status === "Active");
    setErrors(found);
    const firstBad = FIELD_ORDER.find((f) => found[f]);
    if (firstBad) {
      toast.error(found[firstBad]!);
      document.getElementById(`product-${firstBad}`)?.focus();
      return;
    }

    const draft: ProductDraft = {
      name: name.trim(),
      brand: brand.trim(),
      sku: sku.trim() || undefined,
      slug: slug.trim() ? slugify(slug) : undefined,
      category: categoryId,
      // "" clears the subcategory on every backend version.
      subcategory: subcategoryId || "",
      description: description.trim(),
      mrp: mrpNum!,
      salePrice: saleNum!,
      stock: inColors ? totalStock(colors) : (parseNum(stock) ?? 0),
      lowStockThreshold: parseNum(lowStockThreshold) ?? 0,
      weightKg: parseNum(weightKg),
      gstRate: gstRate === "" ? null : Number(gstRate),
      hsnCode: hsnCode.trim() || null,
      status,
      featured: isFeatured,
      bestSeller: isBestSeller,
      newArrival: isNewArrival,
      // In colours, the server lists the product with the first colour's photos.
      images: inColors ? [] : images,
      ...(!inColors && images[0] ? { imageUrl: images[0] } : {}),
      // Other kinds of variant, which this form does not show, are left alone.
      ...(inColors
        ? { variants: colors.map(colorToVariant) }
        : existing.data?.hasColors
          ? { variants: [] }
          : {}),
    };
    try {
      if (isNew) {
        const created = await create.mutateAsync(draft);
        setDirty(false);
        toast.success(status === "Active" ? "Product published" : "Draft saved");
        router.replace(`/products/${created.id}`);
      } else {
        const saved = await update.mutateAsync(draft);
        setDirty(false);
        setIsActive(saved.status !== "Draft");
        setSlug(saved.slug ?? slug);
        // New colours have their ids now; without them, renaming one later
        // would make it a different colour to the carts it is in.
        if (saved.hasColors) setColors(saved.variants.map((v) => colorFromVariant(v, saved.salePrice)));
        toast.success(status === "Active" ? "Product saved" : "Saved as draft (hidden from the app)");
      }
    } catch (err) {
      const e = err as ApiError;
      const named = e.field?.split(".")[0];
      const field = (named === "variants" ? "colors" : named) as Field | undefined;
      if (field && FIELD_ORDER.includes(field)) {
        setErrors((prev) => ({ ...prev, [field]: e.message }));
        document.getElementById(`product-${field}`)?.focus();
      }
      toast.error(e.message || "Couldn't save the product", { duration: 6000 });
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

  if (!isNew && existing.isError) {
    const notFound = (existing.error as ApiError)?.status === 404;
    return (
      <div className="bg-surface rounded-card shadow-card">
        <QueryError
          title={notFound ? "Product not found" : "Couldn't load this product"}
          description={notFound ? "It may have been deleted." : undefined}
          detail={notFound ? undefined : (existing.error as Error)?.message}
          onRetry={notFound ? undefined : () => existing.refetch()}
          retrying={existing.isFetching}
        />
        <div className="pb-8 text-center">
          <Link href="/products" className="text-accent-dark text-sm font-medium">
            ← Back to products
          </Link>
        </div>
      </div>
    );
  }

  const inputCls = (field?: Field) =>
    `bg-surface-variant border rounded-input h-11 px-3 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none w-full font-normal disabled:opacity-60 ${
      field && errors[field] ? "border-error focus:border-error" : "border-divider focus:border-primary"
    }`;
  const selectCls = (field?: Field) => inputCls(field);
  const labelCls = "block text-text-secondary text-sm font-medium mb-2";
  const noCategories = !categories.isLoading && (categories.data ?? []).length === 0;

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
            <Link href="/products" className="text-text-secondary hover:text-accent transition-colors">
              Products
            </Link>
            <span className="text-text-tertiary">›</span>
            <span className="text-text-primary font-medium">{isNew ? "Add New Product" : "Edit Product"}</span>
          </div>
          <h1 className="text-text-primary font-semibold text-xl mt-0.5">
            {isNew ? "Add New Product" : `Edit: ${existing.data?.name ?? name}`}
          </h1>
        </div>
      </div>

      {!canWrite && (
        <div className="mb-4 flex items-center gap-3 bg-warning-surface rounded-input border-l-4 border-warning px-4 py-3">
          <AlertTriangle className="w-4 h-4 text-warning flex-shrink-0" />
          <p className="text-text-primary text-sm">You can view this product, but your role can&apos;t edit products.</p>
        </div>
      )}

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void onSubmit("publish");
        }}
      >
        <fieldset disabled={!canWrite} className="grid grid-cols-5 gap-5 pb-24 min-w-0">
          <div className="col-span-3 space-y-4">
            <div className="bg-surface rounded-card shadow-card p-5">
              <h3 className="text-text-primary font-semibold text-base mb-4">Basic Info</h3>
              <div className="space-y-4">
                <div>
                  <label htmlFor="product-name" className={labelCls}>
                    Product Name <span className="text-error">*</span>
                  </label>
                  <input
                    id="product-name"
                    className={inputCls("name")}
                    maxLength={200}
                    placeholder="e.g. Classmate Spiral Notebook A5"
                    value={name}
                    onChange={(e) => edit(setName, "name")(e.target.value)}
                  />
                  <FieldError msg={errors.name} />
                </div>
                <div>
                  <label htmlFor="product-description" className={labelCls}>
                    Description
                  </label>
                  <textarea
                    id="product-description"
                    rows={4}
                    maxLength={5000}
                    className="bg-surface-variant border border-divider rounded-input px-3 py-2.5 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-primary w-full font-normal resize-none disabled:opacity-60"
                    placeholder="Product description for customers…"
                    value={description}
                    onChange={(e) => edit(setDescription)(e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="product-brand" className={labelCls}>
                      Brand <span className="text-error">*</span>
                    </label>
                    <input
                      id="product-brand"
                      className={inputCls("brand")}
                      maxLength={100}
                      placeholder="e.g. Classmate"
                      value={brand}
                      onChange={(e) => edit(setBrand, "brand")(e.target.value)}
                    />
                    <FieldError msg={errors.brand} />
                  </div>
                  <div>
                    <label htmlFor="product-sku" className={labelCls}>
                      SKU <span className="text-text-tertiary font-normal">(optional)</span>
                    </label>
                    <input
                      id="product-sku"
                      className={inputCls("sku")}
                      maxLength={64}
                      placeholder="e.g. CLS-NB-A5-001"
                      value={sku}
                      onChange={(e) => edit(setSku, "sku")(e.target.value)}
                    />
                    <FieldError msg={errors.sku} />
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
                    className={`text-left rounded-card border-2 px-4 py-3 transition-colors disabled:opacity-60 ${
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
                  <label htmlFor="product-mrp" className={labelCls}>
                    MRP (₹) <span className="text-error">*</span>
                  </label>
                  <input
                    id="product-mrp"
                    className={inputCls("mrp")}
                    type="number"
                    min="0"
                    step="0.01"
                    inputMode="decimal"
                    placeholder="0"
                    value={mrp}
                    onChange={(e) => edit(setMrp, "mrp")(e.target.value)}
                  />
                  <FieldError msg={errors.mrp} />
                </div>
                <div>
                  <label htmlFor="product-salePrice" className={labelCls}>
                    Sale Price (₹) <span className="text-error">*</span>
                  </label>
                  <input
                    id="product-salePrice"
                    className={inputCls("salePrice")}
                    type="number"
                    min="0"
                    step="0.01"
                    inputMode="decimal"
                    placeholder="0"
                    value={salePrice}
                    onChange={(e) => edit(setSalePrice, "salePrice")(e.target.value)}
                  />
                  <FieldError msg={errors.salePrice} />
                </div>
                <div>
                  <label htmlFor="product-stock" className={labelCls}>
                    Stock Qty
                  </label>
                  {inColors ? (
                    <p
                      className="h-11 flex items-center text-sm text-text-primary"
                      title="Set the stock of each colour below"
                    >
                      {totalStock(colors)} in all colours
                    </p>
                  ) : (
                    <input
                      id="product-stock"
                      className={inputCls("stock")}
                      type="number"
                      min="0"
                      step="1"
                      inputMode="numeric"
                      placeholder="0"
                      value={stock}
                      onChange={(e) => edit(setStock, "stock")(e.target.value)}
                    />
                  )}
                  <FieldError msg={errors.stock} />
                </div>
                <div>
                  <label htmlFor="product-lowStockThreshold" className={labelCls}>
                    Low Threshold
                  </label>
                  <input
                    id="product-lowStockThreshold"
                    className={inputCls("lowStockThreshold")}
                    type="number"
                    min="0"
                    step="1"
                    inputMode="numeric"
                    placeholder="5"
                    value={lowStockThreshold}
                    onChange={(e) => edit(setLowStockThreshold, "lowStockThreshold")(e.target.value)}
                  />
                  <FieldError msg={errors.lowStockThreshold} />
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
              <div className="bg-surface rounded-card shadow-card p-5" id="product-colors" tabIndex={-1}>
                <h3 className="text-text-primary font-semibold text-base mb-1">Colours</h3>
                <p className="text-text-tertiary text-xs mb-4">
                  In the app, choosing a colour shows its photos, price and stock. The first colour is the one shown in
                  lists.
                </p>
                <ColorsEditor
                  colors={colors}
                  onChange={(change) => edit<Parameters<typeof setColors>[0]>(setColors, "colors")(change)}
                  salePrice={saleNum ?? 0}
                  onBusyChange={setUploading}
                  disabled={!canWrite}
                />
                <FieldError msg={errors.colors} />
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
                  <label htmlFor="product-weightKg" className={labelCls}>
                    Weight per unit (kg)
                  </label>
                  <input
                    id="product-weightKg"
                    className={inputCls("weightKg")}
                    type="number"
                    step="0.01"
                    min="0"
                    inputMode="decimal"
                    placeholder="Store default"
                    value={weightKg}
                    onChange={(e) => edit(setWeightKg, "weightKg")(e.target.value)}
                  />
                  {errors.weightKg ? (
                    <FieldError msg={errors.weightKg} />
                  ) : (
                    <p className="text-text-tertiary text-xs mt-1.5">Packed weight. e.g. 0.25 for 250 g.</p>
                  )}
                </div>
                <div>
                  <label htmlFor="product-gstRate" className={labelCls}>
                    GST Rate
                  </label>
                  <select
                    id="product-gstRate"
                    value={gstRate}
                    onChange={(e) => edit(setGstRate)(e.target.value)}
                    className={selectCls()}
                  >
                    <option value="">Store default</option>
                    {[0, 5, 12, 18, 28].map((r) => (
                      <option key={r} value={r}>
                        {r}%
                      </option>
                    ))}
                  </select>
                  <p className="text-text-tertiary text-xs mt-1.5">
                    Included in the sale price. Split CGST + SGST in your state, IGST outside.
                  </p>
                </div>
                <div>
                  <label htmlFor="product-hsnCode" className={labelCls}>
                    HSN Code
                  </label>
                  <input
                    id="product-hsnCode"
                    className={inputCls("hsnCode")}
                    inputMode="numeric"
                    maxLength={8}
                    placeholder="e.g. 4820"
                    value={hsnCode}
                    onChange={(e) => edit(setHsnCode, "hsnCode")(e.target.value.replace(/\D/g, ""))}
                  />
                  {errors.hsnCode ? (
                    <FieldError msg={errors.hsnCode} />
                  ) : (
                    <p className="text-text-tertiary text-xs mt-1.5">Printed on the tax invoice.</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="col-span-2 space-y-4">
            {!inColors && (
              <div className="bg-surface rounded-card shadow-card p-5" id="product-images" tabIndex={-1}>
                <h3 className="text-text-primary font-semibold text-base mb-3">Product Images</h3>
                <ProductImageUpload
                  images={images}
                  onChange={edit(setImages, "images")}
                  onBusyChange={setUploading}
                  disabled={!canWrite}
                />
                <FieldError msg={errors.images} />
              </div>
            )}

            <div className="bg-surface rounded-card shadow-card p-5">
              <h3 className="text-text-primary font-semibold text-base mb-4">Category</h3>
              <div className="space-y-3">
                <div>
                  <label htmlFor="product-category" className={labelCls}>
                    Category <span className="text-error">*</span>
                  </label>
                  <select
                    id="product-category"
                    value={categoryId}
                    onChange={(e) => {
                      edit(setCategoryId, "category")(e.target.value);
                      setSubcategoryId("");
                    }}
                    className={selectCls("category")}
                  >
                    <option value="">{categories.isLoading ? "Loading categories…" : "Select category"}</option>
                    {(categories.data ?? []).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                        {c.active ? "" : " (hidden)"}
                      </option>
                    ))}
                  </select>
                  <FieldError msg={errors.category} />
                  {noCategories && (
                    <p className="text-text-tertiary text-xs mt-1.5">
                      No categories yet —{" "}
                      <Link href="/categories" className="text-accent-dark font-medium">
                        create one first
                      </Link>
                      .
                    </p>
                  )}
                  {categories.isError && (
                    <p className="text-error text-xs mt-1.5">
                      Couldn&apos;t load categories.{" "}
                      <button type="button" className="underline" onClick={() => categories.refetch()}>
                        Retry
                      </button>
                    </p>
                  )}
                </div>
                {selectedCategory && selectedCategory.subcategories.length > 0 && (
                  <div>
                    <label htmlFor="product-subcategory" className={labelCls}>
                      Subcategory <span className="text-text-tertiary font-normal">(optional)</span>
                    </label>
                    <select
                      id="product-subcategory"
                      value={subcategoryId}
                      onChange={(e) => edit(setSubcategoryId, "subcategory")(e.target.value)}
                      className={selectCls("subcategory")}
                    >
                      <option value="">None</option>
                      {selectedCategory.subcategories.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                          {s.active === false ? " (hidden)" : ""}
                        </option>
                      ))}
                    </select>
                    <FieldError msg={errors.subcategory} />
                  </div>
                )}
              </div>
            </div>

            <div className="bg-surface rounded-card shadow-card p-5">
              <h3 className="text-text-primary font-semibold text-base mb-2">Status</h3>
              <div className="divide-y divide-divider">
                <Toggle
                  checked={isActive}
                  onChange={() => edit(setIsActive)(!isActive)}
                  label="Active (visible on app)"
                />
                <Toggle checked={isFeatured} onChange={() => edit(setIsFeatured)(!isFeatured)} label="Featured" />
                <Toggle checked={isBestSeller} onChange={() => edit(setIsBestSeller)(!isBestSeller)} label="Best Seller" />
                <Toggle checked={isNewArrival} onChange={() => edit(setIsNewArrival)(!isNewArrival)} label="New Arrival" />
              </div>
            </div>

            <div className="bg-surface rounded-card shadow-card p-5">
              <h3 className="text-text-primary font-semibold text-base mb-4">SEO</h3>
              <div>
                <label htmlFor="product-slug" className={labelCls}>
                  URL Slug <span className="text-text-tertiary font-normal">(optional)</span>
                </label>
                <input
                  id="product-slug"
                  className={inputCls("slug")}
                  maxLength={120}
                  placeholder="Generated from the name"
                  value={slug}
                  onChange={(e) => edit(setSlug, "slug")(e.target.value)}
                />
                {errors.slug ? (
                  <FieldError msg={errors.slug} />
                ) : (
                  <p className="text-text-tertiary text-xs mt-1.5">
                    /products/<span className="text-accent">{slugPreview || "url-slug"}</span>
                  </p>
                )}
              </div>
            </div>
          </div>
        </fieldset>
      </form>

      <div className="fixed bottom-0 left-[240px] right-0 bg-surface border-t border-divider p-4 flex items-center justify-end gap-3 z-40">
        {uploading && (
          <span className="text-text-tertiary text-xs flex items-center gap-1.5 mr-auto">
            <Loader2 className="w-3.5 h-3.5 animate-spin" /> Uploading images…
          </span>
        )}
        <Link href="/products">
          <button className="border border-divider text-text-secondary font-medium text-sm rounded-button h-11 px-5 hover:bg-surface-variant transition-colors">
            {canWrite ? "Cancel" : "Back"}
          </button>
        </Link>
        {canWrite && (
          <>
            <button
              type="button"
              onClick={() => onSubmit("draft")}
              disabled={saving || uploading}
              className="border border-primary text-primary font-medium text-sm rounded-button h-11 px-5 hover:bg-primary-surface transition-colors disabled:opacity-50"
            >
              Save Draft
            </button>
            <button
              type="button"
              onClick={() => onSubmit("publish")}
              disabled={saving || uploading}
              className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-11 px-6 transition-colors disabled:opacity-60"
            >
              {saving ? "Saving…" : isNew ? "Publish Product" : "Save Product"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
