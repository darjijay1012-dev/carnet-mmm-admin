"use client";

import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, BookOpen, ChevronDown, ChevronLeft, FileText, Loader2, Package, Palette, PenLine } from "lucide-react";
import toast from "react-hot-toast";

import { ColourPick } from "@/components/features/app-look/colour-pick";
import { AppPreview } from "@/components/features/products/form/app-preview";
import { ChoicesStep } from "@/components/features/products/form/choices-step";
import { ColourPhotos } from "@/components/features/products/form/photos-step";
import { PriceEditor, StockEditor } from "@/components/features/products/form/price-stock-step";
import { FieldError, Step, boxCls, labelCls } from "@/components/features/products/form/ui";
import { ModalWrapper } from "@/components/shared/modal-wrapper";
import { QueryError } from "@/components/shared/query-error";
import ProductImageUpload from "@/components/shared/product-image-upload";
import { Switch } from "@/components/shared/switch";
import { ApiError } from "@/lib/api/client";
import { useAdminCategories } from "@/lib/api/categories";
import { useAppLook } from "@/lib/api/app-look";
import { AdminProduct, ProductDraft, productPhoto, useAdminProduct, useCreateProduct, useUpdateProduct } from "@/lib/api/products";
import { useCan } from "@/lib/hooks/use-can";
import { cn } from "@/lib/utils/cn";
import { backgroundsFor } from "@/lib/utils/read-photo";
import {
  KINDS,
  carryStock,
  cellKey,
  chosen,
  combinations,
  guessKind,
  hasChoice,
  kindOfCategory,
  priceFor,
  priceKey,
  priceProblem,
  priceRows,
  readPrices,
  soldCells,
  stockProblem,
  styleOf,
  type Cells,
  type ChoiceGroup,
  type KindId,
  type Price,
  type PriceBy,
  type TextField,
} from "@/lib/utils/product-choices";
import { KIND_WORDS, renameValues, switchKind } from "@/lib/utils/own-choices";
import { slugify } from "@/lib/utils/slug";

type Field =
  | "name"
  | "brand"
  | "category"
  | "photos"
  | "price"
  | "stock"
  | "weightKg"
  | "sku"
  | "lowStockThreshold"
  | "hsnCode"
  | "slug";
type Errors = Partial<Record<Field, string>>;

/** In the order they are on the page, so the first problem is the one shown. */
const FIELD_ORDER: Field[] = [
  "name", "brand", "category", "photos", "price", "stock", "weightKg", "sku", "lowStockThreshold", "hsnCode", "slug",
];
const MORE_FIELDS: Field[] = ["weightKg", "sku", "lowStockThreshold", "hsnCode", "slug"];

/** Names the server uses for things this form calls something else. */
const SERVER_FIELD: Record<string, Field> = {
  variants: "stock", optionGroups: "stock", mrp: "price", salePrice: "price", images: "photos", imageUrl: "photos",
};

const KIND_ICON: Record<KindId, typeof BookOpen> = { book: BookOpen, pen: PenLine, paper: FileText, art: Palette, other: Package };

const NO_PRICE: Price = { mrp: "", sale: "" };
const coloursOf = (groups: ChoiceGroup[]) => groups.find((g) => g.key === "color")?.values ?? [];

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
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [subcategoryId, setSubcategoryId] = useState("");

  // null = not chosen; the name usually says what it is.
  const [pickedKind, setPickedKind] = useState<KindId | null>(null);
  const guessed = guessKind(name) ?? kindOfCategory((categories.data ?? []).find((c) => c.id === categoryId)?.name ?? "") ?? "book";
  const kind = pickedKind ?? guessed;
  /** What was ticked under the kind before, for when they switch straight back. */
  const parked = useRef<{ kind: KindId; now: ChoiceGroup[]; was: { groups: ChoiceGroup[]; cells: Cells; plainStock: string; by: PriceBy; prices: Record<string, Price> } } | null>(null);
  /** A saved product about to lose choices, with their stock: asked first. */
  const [switching, setSwitching] = useState<{ to: KindId; groups: ChoiceGroup[]; gone: string[] } | null>(null);
  const [groups, setGroups] = useState<ChoiceGroup[]>([]);
  const [texts, setTexts] = useState<TextField[]>([]);
  const [cells, setCells] = useState<Cells>({});
  const [plainStock, setPlainStock] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  // Behind the photo on the colourful product page; null = the app picks.
  const [backdrop, setBackdrop] = useState<string | null>(null);
  const [fromPhoto, setFromPhoto] = useState<string[]>([]);
  const look = useAppLook({ enabled: can("banners:read") });
  const colourful = look.data?.productPage === "colour";

  // Numbers are edited as text so a field can be empty and decimals can be typed.
  const [priceBy, setPriceBy] = useState<PriceBy>("same");
  const [base, setBase] = useState<Price>(NO_PRICE);
  const [prices, setPrices] = useState<Record<string, Price>>({});

  const [isActive, setIsActive] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isBestSeller, setIsBestSeller] = useState(false);
  const [isNewArrival, setIsNewArrival] = useState(false);

  const [moreOpen, setMoreOpen] = useState(false);
  const [sku, setSku] = useState("");
  const [lowStockThreshold, setLowStockThreshold] = useState("5");
  const [weightKg, setWeightKg] = useState(""); // "" = use the store default
  const [gstRate, setGstRate] = useState<string>("");
  const [hsnCode, setHsnCode] = useState("");
  const [slug, setSlug] = useState("");

  const [errors, setErrors] = useState<Errors>({});
  const [dirty, setDirty] = useState(false);

  const loadedFor = useRef<string | null>(null);
  // Category names from an older backend that only returns names, resolved to
  // ids once the category list is in.
  const pendingCategoryNames = useRef<{ category: string; subcategory: string | null } | null>(null);

  /** Sizes, colours, stock and prices as saved, ids included. */
  const loadChoices = (p: AdminProduct) => {
    const saved = (p.optionGroups ?? []).map((g) => ({ ...g, values: g.values.map((v) => ({ ...v, images: v.images ?? [] })) }));
    const variants = p.variants.filter((v) => v.options);
    setGroups(saved);
    setTexts((p.textFields ?? []).map((f) => ({ ...f, note: f.note ?? "" })));
    // With no photo of its own it is listed with a design's: that is not one to keep.
    const own = p.images?.length ? p.images : p.imageUrl ? [p.imageUrl] : [];
    const design = saved.filter((g) => g.key !== "color").flatMap((g) => g.values).find((v) => v.images.length)?.images[0];
    setImages(own.length === 1 && own[0] === design ? [] : own);
    setCells(
      Object.fromEntries(variants.map((v) => [cellKey(v.options!), { options: v.options!, id: v.id, stock: String(v.stock) }])),
    );
    setPlainStock(String(p.stock ?? 0));
    const read = readPrices(
      saved,
      variants.map((v) => ({
        options: v.options!,
        price: { mrp: String(v.mrp ?? p.mrp ?? ""), sale: String(v.salePrice ?? p.salePrice ?? "") },
      })),
      { mrp: String(p.mrp ?? ""), sale: String(p.salePrice ?? "") },
    );
    setPriceBy(read.by);
    setBase(read.base);
    setPrices(read.prices);
  };

  useEffect(() => {
    const p = existing.data;
    // Fill the form once per product, so a background refetch never wipes edits.
    if (!p || loadedFor.current === p.id) return;
    loadedFor.current = p.id;
    setName(p.name);
    setBrand(p.brand);
    setDescription(p.description ?? "");
    // With choices saved it is settled: typing another name must not change them.
    setPickedKind(KINDS.some((k) => k.id === p.kind) ? (p.kind as KindId) : p.optionGroups?.length ? (guessKind(p.name) ?? "book") : null);
    loadChoices(p);
    setBackdrop(p.backdrop ?? null);
    setIsActive(p.status !== "Draft");
    setIsFeatured(p.featured);
    setIsBestSeller(p.bestSeller);
    setIsNewArrival(p.newArrival);
    setSku(p.sku ?? "");
    setLowStockThreshold(String(p.lowStockThreshold ?? 5));
    setWeightKg(p.weightKg != null ? String(p.weightKg) : "");
    setGstRate(p.gstRate != null ? String(p.gstRate) : "");
    setHsnCode(p.hsnCode ?? "");
    setSlug(p.slug ?? "");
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
    const sub = cat.subcategories.find((s) => s.name === pendingNames.subcategory || s.id === pendingNames.subcategory);
    setSubcategoryId(sub?.id ?? "");
    // Either can arrive first: with the categories already loaded, waiting for
    // them alone left the category blank.
  }, [categories.data, existing.data]);

  // Colours that go with the photo it has now, read once.
  const savedPhoto = existing.data?.imageUrl;
  useEffect(() => {
    if (!colourful || !savedPhoto || isNew) return;
    let here = true;
    productPhoto(id)
      .then(backgroundsFor)
      .then((found) => here && setFromPhoto((now) => (now.length ? now : found)))
      // Only suggestions: without them there are the ready colours.
      .catch(() => {});
    return () => {
      here = false;
    };
  }, [colourful, savedPhoto, id, isNew]);

  /** A new first photo: suggest its colours, and use the best unless one was chosen. */
  const photoAdded = async (file: File) => {
    const found = await backgroundsFor(file);
    setFromPhoto(found);
    if (found.length) setBackdrop((now) => now ?? found[0]);
  };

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
  const slugPreview = useMemo(() => slugify(slug || name), [slug, name]);
  const saving = create.isPending || update.isPending;
  const choosing = hasChoice(groups);
  const colours = coloursOf(groups);
  const byColour = colours.length > 1;

  const touched = (...fields: Field[]) => {
    setDirty(true);
    if (fields.some((f) => errors[f])) setErrors((prev) => ({ ...prev, ...Object.fromEntries(fields.map((f) => [f, undefined])) }));
  };
  /** Wraps a setter so editing a field clears its error and marks the form dirty. */
  const edit =
    <T,>(setter: (v: T) => void, ...fields: Field[]) =>
    (v: T) => {
      setter(v);
      touched(...fields);
    };

  const changePriceBy = (by: PriceBy, within = groups, given = prices) => {
    // Start from the prices already entered, so nothing has to be typed twice.
    const next: Record<string, Price> = {};
    let first: Price | null = null;
    for (const o of combinations(within)) {
      const now = priceFor(priceBy, base, given, o);
      const known = now.mrp || now.sale ? now : base;
      first ??= known;
      const key = priceKey(by, o);
      if (!next[key]?.mrp && !next[key]?.sale) next[key] = known;
    }
    if (by === "same" && first) setBase(first);
    setPriceBy(by);
    setPrices(by === "same" ? {} : next);
    touched("price");
  };

  const changeGroups = (wanted: ChoiceGroup[], renamed?: { key: string; renames: Record<string, string> }) => {
    if (uploading) {
      toast.error("Wait for the photos to finish uploading");
      return;
    }
    // From the first tick on the kind only changes when they say so.
    setPickedKind(kind);
    // Another name for the same thing: its stock, price and id go along.
    const from = renamed
      ? renameValues({ groups, cells, prices, by: priceBy }, renamed.key, renamed.renames)
      : { groups, cells, prices };
    if (from.prices !== prices) setPrices(from.prices);
    let next = wanted;
    const [was, now] = [coloursOf(from.groups), coloursOf(wanted)];
    if (now.length > 1 && was.length <= 1 && images.length && !now[0].images.length) {
      // The photos so far are of the first colour.
      next = wanted.map((g) => (g.key === "color" ? { ...g, values: g.values.map((v, i) => (i ? v : { ...v, images })) } : g));
    } else if (now.length <= 1 && was.length > 1) {
      const kept = now[0]?.images.length ? now[0].images : was.find((c) => c.images.length)?.images;
      if (kept) setImages(kept);
    }
    const moved = carryStock(from.groups, next, from.cells, plainStock);
    setCells(moved.cells);
    setPlainStock(moved.plainStock);
    setGroups(next);
    if (priceBy !== "same" && !(priceBy === "each" ? hasChoice(next) : next.some((g) => g.key === priceBy && g.values.length > 1))) {
      changePriceBy("same", next, from.prices);
    }
    touched("photos", "price", "stock");
    return next;
  };

  const applyKind = (to: KindId, wanted: ChoiceGroup[], gone: string[]) => {
    const was = { groups, cells, plainStock, by: priceBy, prices };
    const now = changeGroups(wanted);
    if (!now) return;
    parked.current = { kind, now, was };
    setPickedKind(to);
    setSwitching(null);
    toast(`Taken off, because it doesn't go with ${KIND_WORDS[to]}: ${gone.join(", ")}`, { duration: 6000 });
  };

  /** Another kind of item: its own choices come up, and what makes no sense for it goes. */
  const pickKind = (to: KindId) => {
    if (to === kind) return setPickedKind(to);
    const back = parked.current;
    if (back?.kind === to && back.now === groups) {
      parked.current = null;
      setGroups(back.was.groups);
      setCells(back.was.cells);
      setPlainStock(back.was.plainStock);
      setPriceBy(back.was.by);
      setPrices(back.was.prices);
      setPickedKind(to);
      return touched("price", "stock");
    }
    const next = switchKind(groups, kind, to);
    if (!next.gone.length) return edit(setPickedKind)(to);
    if (isNew) applyKind(to, next.groups, next.gone);
    else setSwitching({ to, ...next });
  };

  const setColours = (change: (colours: ChoiceGroup["values"]) => ChoiceGroup["values"]) => {
    setGroups((all) => all.map((g) => (g.key === "color" ? { ...g, values: change(g.values) } : g)));
    touched("photos");
  };

  const validate = (publishing: boolean): Errors => {
    const e: Errors = {};
    if (!name.trim()) e.name = "Write the product's name";
    if (!brand.trim()) e.brand = "Write the brand";
    if (!categoryId) e.category = "Pick a category";
    if (publishing && byColour) {
      const without = colours.find((c) => !c.images.length);
      if (without) e.photos = `Add a photo of the ${without.value.toLowerCase()} one`;
    }
    const wrongPrice =
      priceBy === "same"
        ? priceProblem(base)
        : priceRows(groups, cells, priceBy)
            .map((r) => priceProblem(prices[r.key] ?? NO_PRICE, r.label))
            .find(Boolean);
    if (wrongPrice) e.price = wrongPrice.charAt(0).toUpperCase() + wrongPrice.slice(1);
    const wrongStock = choosing ? stockProblem(groups, cells) : null;
    if (wrongStock) e.stock = wrongStock;
    const thresholdNum = parseNum(lowStockThreshold) ?? 0;
    if (!Number.isInteger(thresholdNum) || thresholdNum < 0) e.lowStockThreshold = "Must be a whole number, 0 or more";
    const weight = parseNum(weightKg);
    if (weight !== null && (!Number.isFinite(weight) || weight < 0 || weight > 1000)) e.weightKg = "Weight must be in kg, e.g. 0.5";
    if (hsnCode.trim() && !/^(\d{4}|\d{6}|\d{8})$/.test(hsnCode.trim())) e.hsnCode = "HSN code must be 4, 6 or 8 digits";
    if (slug.trim() && !slugify(slug)) e.slug = "Web address must contain letters or numbers";
    return e;
  };

  const goTo = (field: Field) => {
    if (MORE_FIELDS.includes(field)) setMoreOpen(true);
    // After "More settings" has opened, if it had to.
    setTimeout(() => {
      const el = document.getElementById(`product-${field === "stock" ? "price" : field}`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      el?.focus({ preventScroll: true });
    }, 50);
  };

  const onSubmit = async (mode: "draft" | "publish") => {
    if (saving) return;
    if (uploading) {
      toast.error("Wait for the photos to finish uploading");
      return;
    }
    // New products: "Publish" makes them live. Existing: "Save" keeps the
    // Active switch's choice. "Save as draft" always hides the product.
    const status: "Active" | "Draft" = mode === "draft" ? "Draft" : isNew || isActive ? "Active" : "Draft";
    const found = validate(status === "Active");
    setErrors(found);
    const firstBad = FIELD_ORDER.find((f) => found[f]);
    if (firstBad) {
      toast.error(found[firstBad]!);
      goTo(firstBad);
      return;
    }

    const sold = choosing ? soldCells(groups, cells) : [];
    const asNumbers = (p: Price) => ({ mrp: Number(p.mrp), salePrice: Number(p.sale) });
    const priced = sold.map((c) => ({ cell: c, ...asNumbers(priceFor(priceBy, base, prices, c.options)) }));
    const listed = priced.length ? priced.reduce((a, b) => (b.salePrice < a.salePrice ? b : a)) : asNumbers(base);
    // Variants of some other kind, which this form does not show, are left alone.
    const unknownVariants = (existing.data?.variants ?? []).some((v) => !v.options);

    const draft: ProductDraft = {
      name: name.trim(),
      brand: brand.trim(),
      sku: sku.trim() || undefined,
      slug: slug.trim() ? slugify(slug) : undefined,
      category: categoryId,
      // "" clears the subcategory on every backend version.
      subcategory: subcategoryId || "",
      description: description.trim(),
      mrp: listed.mrp,
      salePrice: listed.salePrice,
      stock: choosing ? sold.reduce((sum, c) => sum + Number(c.stock), 0) : (parseNum(plainStock) ?? 0),
      lowStockThreshold: parseNum(lowStockThreshold) ?? 0,
      weightKg: parseNum(weightKg),
      gstRate: gstRate === "" ? null : Number(gstRate),
      hsnCode: hsnCode.trim() || null,
      status,
      featured: isFeatured,
      bestSeller: isBestSeller,
      newArrival: isNewArrival,
      // With several colours, the server lists the product with the first one's photos.
      images: byColour ? [] : images,
      ...(!byColour && images[0] ? { imageUrl: images[0] } : {}),
      // Unknown to a server from before the looks, which would refuse it.
      ...(look.data ? { backdrop } : {}),
      kind,
      optionGroups: chosen(groups).map((g) => ({
        key: g.key,
        label: g.label,
        style: styleOf(g),
        note: g.note ?? "",
        values: g.values.map((v) => ({
          value: v.value,
          ...(styleOf(g) === "colors" || g.key === "color" ? { hex: v.hex ?? null } : {}),
          images: g.key === "color" ? (byColour ? v.images : []) : styleOf(g) === "photos" ? v.images : [],
        })),
      })),
      textFields: texts,
      ...(unknownVariants
        ? {}
        : {
            variants: priced.map((v) => ({
              id: v.cell.id,
              type: "option",
              options: v.cell.options,
              mrp: v.mrp,
              salePrice: v.salePrice,
              stock: Number(v.cell.stock),
            })),
          }),
    };
    try {
      if (isNew) {
        const created = await create.mutateAsync(draft);
        setDirty(false);
        toast.success(status === "Active" ? "Published in the app" : "Draft saved");
        router.replace(`/products/${created.id}`);
      } else {
        const saved = await update.mutateAsync(draft);
        // What was new has its id now; without it, changing it later would make
        // it a different item to the carts it is in.
        loadChoices(saved);
        setDirty(false);
        setIsActive(saved.status !== "Draft");
        setSlug(saved.slug ?? slug);
        toast.success(status === "Active" ? "Saved" : "Saved as draft (hidden from the app)");
      }
    } catch (err) {
      const e = err as ApiError;
      const named = e.field?.split(".")[0] ?? "";
      const field = SERVER_FIELD[named] ?? (named as Field);
      if (FIELD_ORDER.includes(field)) {
        setErrors((prev) => ({ ...prev, [field]: e.message }));
        goTo(field);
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

  const noCategories = !categories.isLoading && (categories.data ?? []).length === 0;
  const showSwitches = [
    { on: isActive, set: setIsActive, label: "Show in the app", note: "Turn off to hide it without deleting" },
    { on: isNewArrival, set: setIsNewArrival, label: "New arrival", note: "Adds a “New” badge" },
    { on: isBestSeller, set: setIsBestSeller, label: "Best seller", note: "Marks it as popular" },
    { on: isFeatured, set: setIsFeatured, label: "Featured", note: "For products you want to push" },
  ];

  return (
    <div>
      <div className="flex items-center gap-3 mb-5">
        <Link
          href="/products"
          aria-label="Back to products"
          className="text-text-secondary hover:text-text-primary transition-colors p-2 rounded-button border border-divider bg-surface"
        >
          <ChevronLeft className="w-5 h-5" />
        </Link>
        <h1 className="text-text-primary font-semibold text-xl truncate">
          {isNew ? "Add a product" : (existing.data?.name ?? name)}
        </h1>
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
        className="grid gap-6 pb-28 xl:grid-cols-[minmax(0,1fr)_290px]"
      >
        <fieldset disabled={!canWrite} className="space-y-4 min-w-0">
          <Step id="about" n={1} title="What are you selling?">
            <div className="grid grid-cols-2 md:grid-cols-5 gap-2 mb-6" role="radiogroup" aria-label="Kind of product">
              {KINDS.map((k) => {
                const Icon = KIND_ICON[k.id];
                const on = kind === k.id;
                return (
                  <button
                    key={k.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => pickKind(k.id)}
                    className={cn(
                      "rounded-card border-2 px-3 py-3.5 text-left flex flex-col items-start transition-colors disabled:opacity-60",
                      on ? "border-primary bg-primary-surface" : "border-divider hover:border-text-tertiary",
                    )}
                  >
                    <Icon className={cn("w-6 h-6 mb-2", on ? "text-primary" : "text-text-tertiary")} />
                    <span className="block text-text-primary text-sm font-semibold leading-tight">{k.title}</span>
                    <span className="block text-text-secondary text-xs mt-1 leading-snug">{k.note}</span>
                  </button>
                );
              })}
            </div>

            <div className="space-y-4">
              <div>
                <label htmlFor="product-name" className={labelCls}>
                  Product name
                </label>
                <input
                  id="product-name"
                  className={boxCls(Boolean(errors.name))}
                  maxLength={200}
                  placeholder={kind === "book" ? "e.g. Vision Long Book" : kind === "pen" ? "e.g. Natraj 621 Pencil" : "e.g. Vision Drawing Sheet"}
                  value={name}
                  onChange={(e) => edit(setName, "name")(e.target.value)}
                />
                {errors.name ? (
                  <FieldError msg={errors.name} />
                ) : (
                  <p className="text-text-secondary text-xs mt-1.5">
                    Don&apos;t write the size or colour here. Tick them in step 2, so all of them stay in one product.
                  </p>
                )}
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="product-brand" className={labelCls}>
                    Brand
                  </label>
                  <input
                    id="product-brand"
                    className={boxCls(Boolean(errors.brand))}
                    maxLength={100}
                    placeholder="e.g. Vision"
                    value={brand}
                    onChange={(e) => edit(setBrand, "brand")(e.target.value)}
                  />
                  <FieldError msg={errors.brand} />
                </div>
                <div>
                  <label htmlFor="product-category" className={labelCls}>
                    Category
                  </label>
                  <select
                    id="product-category"
                    value={categoryId}
                    onChange={(e) => {
                      edit(setCategoryId, "category")(e.target.value);
                      setSubcategoryId("");
                    }}
                    className={boxCls(Boolean(errors.category))}
                  >
                    <option value="">{categories.isLoading ? "Loading categories…" : "Pick a category"}</option>
                    {(categories.data ?? []).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                        {c.active ? "" : " (hidden)"}
                      </option>
                    ))}
                  </select>
                  <FieldError msg={errors.category} />
                  {noCategories && (
                    <p className="text-text-secondary text-xs mt-1.5">
                      No categories yet.{" "}
                      <Link href="/categories" className="text-primary font-medium underline">
                        Make one first
                      </Link>
                    </p>
                  )}
                  {categories.isError && (
                    <p className="text-error text-xs mt-1.5">
                      Couldn&apos;t load categories.{" "}
                      <button type="button" className="underline" onClick={() => categories.refetch()}>
                        Try again
                      </button>
                    </p>
                  )}
                </div>
                {selectedCategory && selectedCategory.subcategories.length > 0 && (
                  <div className="sm:col-start-2">
                    <label htmlFor="product-subcategory" className={labelCls}>
                      Subcategory <span className="text-text-tertiary font-normal">(optional)</span>
                    </label>
                    <select
                      id="product-subcategory"
                      value={subcategoryId}
                      onChange={(e) => edit(setSubcategoryId)(e.target.value)}
                      className={boxCls()}
                    >
                      <option value="">None</option>
                      {selectedCategory.subcategories.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                          {s.active === false ? " (hidden)" : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
              <div>
                <label htmlFor="product-description" className={labelCls}>
                  Description <span className="text-text-tertiary font-normal">(optional)</span>
                </label>
                <textarea
                  id="product-description"
                  rows={3}
                  maxLength={5000}
                  className={cn(boxCls(), "h-auto py-3 resize-y")}
                  placeholder="A few words about it for the customer"
                  value={description}
                  onChange={(e) => edit(setDescription)(e.target.value)}
                />
              </div>
            </div>
          </Step>

          <Step
            id="choices"
            n={2}
            title={kind === "book" ? "Which sizes, lines and colours?" : "Which ones do you sell?"}
            hint="Tick everything you have. If there is only one, tick just that one. Skip what doesn't matter."
          >
            <ChoicesStep
              // Another kind starts with its own suggestions.
              key={kind}
              kind={kind}
              groups={groups}
              onChange={changeGroups}
              texts={texts}
              onTextsChange={edit(setTexts)}
              disabled={!canWrite}
            />
          </Step>

          <Step
            id="photos"
            n={3}
            title="Photos"
            hint={
              byColour
                ? "The app shows these photos when the customer taps that colour."
                : "The first photo is the one customers see in the list."
            }
            error={errors.photos}
          >
            {byColour ? (
              <ColourPhotos colours={colours} onChange={setColours} onBusyChange={setUploading} onFirstPhoto={photoAdded} disabled={!canWrite} />
            ) : (
              <ProductImageUpload
                images={images}
                onChange={edit(setImages, "photos")}
                onBusyChange={setUploading}
                onFirstPhoto={photoAdded}
                disabled={!canWrite}
              />
            )}
            {colourful && (
              <div className="border-t border-divider mt-6 pt-5">
                <p className="text-text-primary text-[15px] font-semibold">Colour behind the photo</p>
                <p className="text-text-secondary text-[13px] mt-0.5 mb-3">On the product&apos;s page in the app.</p>
                <ColourPick
                  label="Colour behind the photo"
                  value={backdrop}
                  onChange={edit(setBackdrop)}
                  fromPhoto={fromPhoto}
                  auto="The app picks"
                  disabled={!canWrite}
                />
              </div>
            )}
          </Step>

          <Step id="price" n={4} title="Price and stock" error={errors.price ?? errors.stock}>
            <PriceEditor
              groups={groups}
              cells={cells}
              by={priceBy}
              onByChange={(by) => changePriceBy(by)}
              base={base}
              onBaseChange={edit(setBase, "price")}
              prices={prices}
              onPriceChange={(key, p) => {
                setPrices((all) => ({ ...all, [key]: p }));
                touched("price");
              }}
              bad={Boolean(errors.price)}
            />
            <div className="border-t border-divider mt-6 pt-6">
              <StockEditor
                groups={groups}
                cells={cells}
                onCellsChange={edit(setCells, "stock")}
                plain={plainStock}
                onPlainChange={edit(setPlainStock, "stock")}
                bad={Boolean(errors.stock)}
              />
            </div>
          </Step>

          <Step id="show" n={5} title="Show it to customers">
            <ul className="grid sm:grid-cols-2 gap-x-8 gap-y-4">
              {showSwitches.map((s) => (
                <li key={s.label} className="flex items-start justify-between gap-3">
                  <span>
                    <span className="block text-text-primary text-[15px] font-medium">{s.label}</span>
                    <span className="block text-text-secondary text-[13px]">{s.note}</span>
                  </span>
                  <Switch checked={s.on} onChange={() => edit(s.set)(!s.on)} label={s.label} />
                </li>
              ))}
            </ul>
          </Step>

          <section className="bg-surface rounded-card shadow-card">
            <button
              type="button"
              aria-expanded={moreOpen}
              onClick={() => setMoreOpen((o) => !o)}
              className="w-full flex items-center justify-between gap-3 p-5 sm:px-6 text-left"
            >
              <span>
                <span className="block text-text-primary font-semibold text-[15px]">More settings</span>
                <span className="block text-text-secondary text-[13px]">
                  Weight for delivery, GST, HSN, SKU. You can leave these as they are.
                </span>
              </span>
              <ChevronDown className={cn("w-5 h-5 text-text-tertiary transition-transform", moreOpen && "rotate-180")} />
            </button>
            {moreOpen && (
              <div className="px-5 sm:px-6 pb-6 grid sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="product-weightKg" className={labelCls}>
                    Weight of one (kg)
                  </label>
                  <input
                    id="product-weightKg"
                    className={boxCls(Boolean(errors.weightKg))}
                    inputMode="decimal"
                    placeholder="Shop default"
                    value={weightKg}
                    onChange={(e) => edit(setWeightKg, "weightKg")(e.target.value)}
                  />
                  {errors.weightKg ? (
                    <FieldError msg={errors.weightKg} />
                  ) : (
                    <p className="text-text-secondary text-xs mt-1.5">Decides the delivery charge. 250 g is 0.25.</p>
                  )}
                </div>
                <div>
                  <label htmlFor="product-gstRate" className={labelCls}>
                    GST
                  </label>
                  <select id="product-gstRate" value={gstRate} onChange={(e) => edit(setGstRate)(e.target.value)} className={boxCls()}>
                    <option value="">Shop default</option>
                    {[0, 5, 12, 18, 28].map((r) => (
                      <option key={r} value={r}>
                        {r}%
                      </option>
                    ))}
                  </select>
                  <p className="text-text-secondary text-xs mt-1.5">Already inside your price.</p>
                </div>
                <div>
                  <label htmlFor="product-hsnCode" className={labelCls}>
                    HSN code
                  </label>
                  <input
                    id="product-hsnCode"
                    className={boxCls(Boolean(errors.hsnCode))}
                    inputMode="numeric"
                    maxLength={8}
                    placeholder="e.g. 4820"
                    value={hsnCode}
                    onChange={(e) => edit(setHsnCode, "hsnCode")(e.target.value.replace(/\D/g, ""))}
                  />
                  {errors.hsnCode ? (
                    <FieldError msg={errors.hsnCode} />
                  ) : (
                    <p className="text-text-secondary text-xs mt-1.5">Printed on the bill.</p>
                  )}
                </div>
                <div>
                  <label htmlFor="product-lowStockThreshold" className={labelCls}>
                    Warn me when stock is below
                  </label>
                  <input
                    id="product-lowStockThreshold"
                    className={boxCls(Boolean(errors.lowStockThreshold))}
                    inputMode="numeric"
                    placeholder="5"
                    value={lowStockThreshold}
                    onChange={(e) => edit(setLowStockThreshold, "lowStockThreshold")(e.target.value)}
                  />
                  <FieldError msg={errors.lowStockThreshold} />
                </div>
                <div>
                  <label htmlFor="product-sku" className={labelCls}>
                    Your own code (SKU)
                  </label>
                  <input
                    id="product-sku"
                    className={boxCls(Boolean(errors.sku))}
                    maxLength={64}
                    placeholder="e.g. VLB-01"
                    value={sku}
                    onChange={(e) => edit(setSku, "sku")(e.target.value)}
                  />
                  <FieldError msg={errors.sku} />
                </div>
                <div>
                  <label htmlFor="product-slug" className={labelCls}>
                    Web address
                  </label>
                  <input
                    id="product-slug"
                    className={boxCls(Boolean(errors.slug))}
                    maxLength={120}
                    placeholder="Made from the name"
                    value={slug}
                    onChange={(e) => edit(setSlug, "slug")(e.target.value)}
                  />
                  {errors.slug ? (
                    <FieldError msg={errors.slug} />
                  ) : (
                    <p className="text-text-secondary text-xs mt-1.5 truncate">/products/{slugPreview || "name"}</p>
                  )}
                </div>
              </div>
            )}
          </section>
        </fieldset>

        <aside className="hidden xl:block">
          <div className="sticky top-4">
            <p className="text-text-secondary text-[13px] mb-2.5">How customers will see it. Tap the choices to try.</p>
            <AppPreview
              name={name}
              brand={brand}
              images={images}
              groups={groups}
              texts={texts}
              cells={cells}
              plainStock={plainStock}
              by={priceBy}
              base={base}
              prices={prices}
              backdrop={colourful ? (backdrop ?? existing.data?.autoBackdrop ?? "#8FE8BF") : null}
            />
          </div>
        </aside>
      </form>

      <ModalWrapper
        open={Boolean(switching)}
        onClose={() => setSwitching(null)}
        title={`Is it ${switching ? KIND_WORDS[switching.to] : ""}?`}
        width="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setSwitching(null)}
              className="h-11 px-5 rounded-button border border-divider text-text-primary text-sm font-medium hover:bg-surface-variant"
            >
              Leave it as it is
            </button>
            <button
              type="button"
              onClick={() => switching && applyKind(switching.to, switching.groups, switching.gone)}
              className="h-11 px-5 rounded-button bg-accent hover:bg-accent-dark text-text-primary text-sm font-semibold"
            >
              Yes, take them off
            </button>
          </>
        }
      >
        <p className="text-text-primary text-[15px] leading-relaxed">
          {`These don't go with ${switching ? KIND_WORDS[switching.to] : ""} and will be taken off: `}
          <strong>{switching?.gone.join(", ")}</strong>
          {". Check the stock afterwards. Nothing changes in the app until you save."}
        </p>
      </ModalWrapper>

      <div className="fixed bottom-0 left-0 lg:left-[240px] right-0 bg-surface border-t border-divider px-4 lg:px-5 py-3 lg:py-3.5 flex items-center justify-end gap-2 lg:gap-3 z-30">
        {uploading && (
          <span className="text-text-secondary text-sm flex items-center gap-1.5 mr-auto">
            <Loader2 className="w-4 h-4 animate-spin" /> Uploading photos…
          </span>
        )}
        <Link
          href="/products"
          className={cn("items-center text-text-secondary font-medium text-sm rounded-button h-12 px-4 hover:text-text-primary transition-colors", canWrite ? "hidden sm:inline-flex" : "inline-flex")}
        >
          {canWrite ? "Cancel" : "Back"}
        </Link>
        {canWrite && (
          <>
            <button
              type="button"
              onClick={() => onSubmit("draft")}
              disabled={saving || uploading}
              className="border border-primary text-primary font-medium text-sm rounded-button h-12 px-4 lg:px-5 whitespace-nowrap hover:bg-primary-surface transition-colors disabled:opacity-50"
            >
              Save as draft
            </button>
            <button
              type="button"
              onClick={() => onSubmit("publish")}
              disabled={saving || uploading}
              className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-[15px] rounded-button h-12 px-5 lg:px-7 flex-1 sm:flex-none whitespace-nowrap transition-colors disabled:opacity-60"
            >
              {saving ? "Saving…" : isNew ? "Publish in the app" : "Save"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
