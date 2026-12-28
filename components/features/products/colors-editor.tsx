"use client";

import { useCallback, useRef } from "react";
import { ArrowUp, Plus, Trash2 } from "lucide-react";

import ProductImageUpload from "@/components/shared/product-image-upload";
import type { AdminProductVariant } from "@/lib/api/products";

/** One colour while it is being edited. Numbers are text so they can be blank. */
export interface ColorDraft {
  /** Stable while editing; not sent. */
  key: string;
  /** Set once saved. Sent back so carts and orders keep pointing at it. */
  id?: string;
  name: string;
  hex: string;
  stock: string;
  sku: string;
  /** "" = same as the product's sale price. */
  price: string;
  images: string[];
}

const PRESETS: { name: string; hex: string }[] = [
  { name: "Red", hex: "#D42B3C" },
  { name: "Blue", hex: "#2B5CD4" },
  { name: "Green", hex: "#117A47" },
  { name: "Yellow", hex: "#FFC62E" },
  { name: "Black", hex: "#1A1A1A" },
  { name: "White", hex: "#FFFFFF" },
  { name: "Pink", hex: "#F28AB2" },
  { name: "Orange", hex: "#F27A1A" },
  { name: "Purple", hex: "#7B4FC9" },
  { name: "Brown", hex: "#7A4B2A" },
  { name: "Grey", hex: "#8A8F9C" },
  { name: "Navy", hex: "#14204A" },
];

const newKey = () =>
  typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;

export const blankColor = (over: Partial<ColorDraft> = {}): ColorDraft => ({
  key: newKey(),
  name: "",
  hex: "#8A8F9C",
  stock: "",
  sku: "",
  price: "",
  images: [],
  ...over,
});

export const colorFromVariant = (v: AdminProductVariant, productPrice: number): ColorDraft => ({
  key: v.id ?? newKey(),
  id: v.id,
  name: v.value,
  hex: v.colorHex ?? "#8A8F9C",
  stock: String(v.stock),
  sku: v.sku ?? "",
  price: v.salePrice != null && v.salePrice !== productPrice ? String(v.salePrice) : "",
  images: v.images ?? [],
});

export const colorToVariant = (c: ColorDraft): AdminProductVariant => ({
  id: c.id,
  type: "color",
  value: c.name.trim(),
  colorHex: c.hex,
  stock: Number(c.stock || 0),
  sku: c.sku.trim() || null,
  salePrice: c.price.trim() === "" ? null : Number(c.price),
  images: c.images,
});

export const totalStock = (colors: ColorDraft[]) => colors.reduce((sum, c) => sum + (Number(c.stock) || 0), 0);

/** The first thing to fix before saving, or null. Photos are only needed to publish. */
export function colorsProblem(
  colors: ColorDraft[],
  { publishing, mrp }: { publishing: boolean; mrp: number | null },
): string | null {
  if (colors.length === 0) return "Add at least one colour, or choose Single product";
  const seen = new Set<string>();
  for (const c of colors) {
    const name = c.name.trim();
    if (!name) return "Give every colour a name";
    if (seen.has(name.toLowerCase())) return `"${name}" is listed twice`;
    seen.add(name.toLowerCase());
    const stock = Number(c.stock || 0);
    if (!Number.isInteger(stock) || stock < 0) return `${name}: stock must be a whole number`;
    if (c.price.trim() !== "" && !(Number(c.price) > 0)) return `${name}: price must be more than 0, or left blank`;
    if (mrp && Number(c.price) > mrp) return `${name}: price can't be more than the MRP`;
    if (publishing && c.images.length === 0) return `${name}: add at least one photo`;
  }
  return null;
}

interface ColorsEditorProps {
  colors: ColorDraft[];
  onChange: (update: (colors: ColorDraft[]) => ColorDraft[]) => void;
  salePrice: number;
  /** True while photos of any colour are uploading, so the form can hold off saving. */
  onBusyChange?: (busy: boolean) => void;
  disabled?: boolean;
}

/** One colour's photos. Its own component so each reports its uploads separately. */
function ColorPhotos({
  colorKey,
  images,
  onChange,
  onBusy,
  disabled,
}: {
  colorKey: string;
  images: string[];
  onChange: (images: string[]) => void;
  onBusy: (key: string, busy: boolean) => void;
  disabled?: boolean;
}) {
  const report = useCallback((busy: boolean) => onBusy(colorKey, busy), [colorKey, onBusy]);
  return <ProductImageUpload compact images={images} onChange={onChange} onBusyChange={report} disabled={disabled} />;
}

/** The colours a product comes in, each with its own photos, stock and price. */
export default function ColorsEditor({ colors, onChange, salePrice, onBusyChange, disabled }: ColorsEditorProps) {
  const uploading = useRef(new Set<string>());
  const onBusy = useCallback(
    (key: string, busy: boolean) => {
      if (busy) uploading.current.add(key);
      else uploading.current.delete(key);
      onBusyChange?.(uploading.current.size > 0);
    },
    [onBusyChange],
  );

  const edit = (key: string, change: Partial<ColorDraft>) =>
    onChange((list) => list.map((c) => (c.key === key ? { ...c, ...change } : c)));
  const remove = (key: string) => onChange((list) => list.filter((c) => c.key !== key));
  const makeFirst = (key: string) =>
    onChange((list) => [...list.filter((c) => c.key === key), ...list.filter((c) => c.key !== key)]);

  const rename = (c: ColorDraft, name: string) => {
    // Typing a known colour picks its swatch, unless one was chosen by hand.
    const known = (n: string) => PRESETS.find((p) => p.name.toLowerCase() === n.trim().toLowerCase());
    const untouched = c.hex === "#8A8F9C" || c.hex === known(c.name)?.hex;
    const match = known(name);
    edit(c.key, { name, ...(match && untouched ? { hex: match.hex } : {}) });
  };

  const used = new Set(colors.map((c) => c.name.trim().toLowerCase()));
  const unused = PRESETS.filter((p) => !used.has(p.name.toLowerCase()));

  const inputCls =
    "bg-surface-variant border border-divider rounded-input h-10 px-3 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-primary w-full font-normal";
  const labelCls = "block text-text-secondary text-xs font-medium mb-1.5";

  return (
    <div className="space-y-3">
      {colors.map((c, i) => {
        const title = c.name.trim() || "New colour";
        return (
          <div key={c.key} data-testid={`color-${i}`} className="border border-divider rounded-card p-4">
            <div className="flex items-center gap-3 mb-3">
              <span
                className="w-6 h-6 rounded-full border border-black/10 flex-shrink-0"
                style={{ backgroundColor: c.hex }}
                aria-hidden
              />
              <span className="text-text-primary text-sm font-semibold truncate">{title}</span>
              {i === 0 ? (
                <span className="bg-primary-surface text-primary rounded-pill px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap">
                  Shown first
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => makeFirst(c.key)}
                  className="text-text-tertiary hover:text-primary text-xs flex items-center gap-1 whitespace-nowrap"
                >
                  <ArrowUp className="w-3 h-3" /> Show first
                </button>
              )}
              <button
                type="button"
                onClick={() => remove(c.key)}
                className="ml-auto text-text-tertiary hover:text-error p-1.5 rounded"
                aria-label={`Remove ${title}`}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-3">
              <div className="col-span-2">
                <label className={labelCls} htmlFor={`color-name-${c.key}`}>
                  Colour name <span className="text-error">*</span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    aria-label={`Swatch for ${title}`}
                    className="h-10 w-11 flex-shrink-0 bg-surface-variant border border-divider rounded-input p-1 cursor-pointer"
                    value={c.hex}
                    onChange={(e) => edit(c.key, { hex: e.target.value.toUpperCase() })}
                  />
                  <input
                    id={`color-name-${c.key}`}
                    className={inputCls}
                    placeholder="e.g. Red"
                    maxLength={40}
                    value={c.name}
                    onChange={(e) => rename(c, e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label className={labelCls} htmlFor={`color-stock-${c.key}`}>Stock</label>
                <input
                  id={`color-stock-${c.key}`}
                  className={inputCls}
                  type="number"
                  min="0"
                  placeholder="0"
                  value={c.stock}
                  onChange={(e) => edit(c.key, { stock: e.target.value })}
                />
              </div>
              <div>
                <label className={labelCls} htmlFor={`color-price-${c.key}`}>Price (₹)</label>
                <input
                  id={`color-price-${c.key}`}
                  className={inputCls}
                  type="number"
                  min="0"
                  placeholder={salePrice > 0 ? `Same, ${salePrice}` : "Same"}
                  value={c.price}
                  onChange={(e) => edit(c.key, { price: e.target.value })}
                />
              </div>
              <div>
                <label className={labelCls} htmlFor={`color-sku-${c.key}`}>SKU</label>
                <input
                  id={`color-sku-${c.key}`}
                  className={inputCls}
                  placeholder="Optional"
                  value={c.sku}
                  onChange={(e) => edit(c.key, { sku: e.target.value })}
                />
              </div>
            </div>

            <p className={labelCls}>Photos of the {c.name.trim() ? `${c.name.trim()} one` : "product in this colour"}</p>
            <ColorPhotos
              colorKey={c.key}
              images={c.images}
              onChange={(images) => edit(c.key, { images })}
              onBusy={onBusy}
              disabled={disabled}
            />
          </div>
        );
      })}

      <div className="flex flex-wrap items-center gap-2">
        {unused.map((p) => (
          <button
            key={p.name}
            type="button"
            onClick={() => onChange((list) => [...list, blankColor(p)])}
            className="inline-flex items-center gap-1.5 border border-divider rounded-pill pl-1.5 pr-3 py-1 text-xs text-text-secondary hover:border-primary hover:text-text-primary transition-colors"
          >
            <span className="w-4 h-4 rounded-full border border-black/10" style={{ backgroundColor: p.hex }} aria-hidden />
            {p.name}
          </button>
        ))}
        <button
          type="button"
          onClick={() => onChange((list) => [...list, blankColor()])}
          className="inline-flex items-center gap-1.5 border border-dashed border-primary text-primary rounded-pill px-3 py-1 text-xs font-medium hover:bg-primary-surface transition-colors"
        >
          <Plus className="w-3 h-3" /> Other colour
        </button>
      </div>
    </div>
  );
}
