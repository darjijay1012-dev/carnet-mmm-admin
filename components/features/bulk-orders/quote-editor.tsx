"use client";

import { useEffect, useRef, useState } from "react";
import { ClipboardCopy, Link2, Loader2, Minus, Plus, Search, Trash2, X } from "lucide-react";
import toast from "react-hot-toast";

import { AdminProduct, useAdminProductLookup, useAdminProducts } from "@/lib/api/products";
import { BulkQuote, BulkQuoteInput, BulkRequestedItem } from "@/lib/api/bulk-orders";

import { ItemThumb, inputCls, inr2, labelCls, textareaCls, useDebounced } from "./bulk-ui";

/* ── Draft model ───────────────────────────────────────────────────────── */

/** One editable line. Numbers stay as text while typing. */
export interface DraftLine {
  key: string;
  productId: string | null;
  name: string;
  hsnCode: string;
  /** null = the store's default GST rate (server decides). */
  gstRate: number | null;
  qty: string;
  unitPrice: string;
}

export interface DraftQuote {
  lines: DraftLine[];
  discount: string;
  delivery: string;
  notes: string;
  /** YYYY-MM-DD or "". */
  validUntil: string;
}

let seq = 0;
const newKey = () => `l${Date.now().toString(36)}${(seq++).toString(36)}`;

export const blankLine = (patch: Partial<DraftLine> = {}): DraftLine => ({
  key: newKey(),
  productId: null,
  name: "",
  hsnCode: "",
  gstRate: null,
  qty: "1",
  unitPrice: "",
  ...patch,
});

export const emptyDraft = (): DraftQuote => ({
  lines: [],
  discount: "",
  delivery: "",
  notes: "",
  validUntil: "",
});

const numText = (n: number | null | undefined) => (n == null || n === 0 ? "" : String(n));

export function draftFromQuote(q: BulkQuote | null | undefined): DraftQuote {
  if (!q) return emptyDraft();
  return {
    lines: (q.lines ?? []).map((l) =>
      blankLine({
        productId: l.productId ?? null,
        name: l.name ?? "",
        hsnCode: l.hsnCode ?? "",
        gstRate: l.gstRate ?? null,
        qty: String(l.qty ?? 1),
        unitPrice: String(l.unitPrice ?? 0),
      }),
    ),
    discount: numText(q.discount),
    delivery: numText(q.delivery),
    notes: q.notes ?? "",
    validUntil: q.validUntil ? q.validUntil.slice(0, 10) : "",
  };
}

/**
 * Lines pre-filled from what the customer asked for.
 *  - A requested product still in the catalog (`products[productId]`) becomes a
 *    catalog line: name / HSN / GST from the product, its current sale price as
 *    the starting unit price.
 *  - A product that no longer exists, a category or a custom item becomes a
 *    custom line with the requested name and price 0 for the admin to fill.
 */
export function linesFromRequested(
  items: BulkRequestedItem[],
  products: Record<string, AdminProduct | null | undefined> = {},
): DraftLine[] {
  return items.map((it) => {
    const qty = String(Math.max(1, Math.round(it.qty || 1)));
    const p = it.kind === "product" && it.productId ? products[it.productId] : null;
    return p ? blankLine({ ...productToLine(p), qty }) : blankLine({ name: it.name, qty, unitPrice: "0" });
  });
}

/** Comparable form of a draft, to detect unsaved edits. */
export function draftSignature(d: DraftQuote): string {
  return JSON.stringify({
    lines: d.lines.map((l) => [l.productId, l.name.trim(), l.hsnCode.trim(), l.gstRate, Number(l.qty), Number(l.unitPrice || 0)]),
    discount: Number(d.discount || 0),
    delivery: Number(d.delivery || 0),
    notes: d.notes.trim(),
    validUntil: d.validUntil,
  });
}

const r2 = (n: number) => Math.round(n * 100) / 100;

export interface LineIssue {
  name?: string;
  qty?: string;
  unitPrice?: string;
}

export function validateDraft(d: DraftQuote): {
  issues: Record<string, LineIssue>;
  discount?: string;
  delivery?: string;
  count: number;
} {
  const issues: Record<string, LineIssue> = {};
  let count = 0;
  for (const l of d.lines) {
    const li: LineIssue = {};
    if (!l.name.trim()) li.name = "Name required";
    const q = Number(l.qty);
    if (!Number.isInteger(q) || q < 1) li.qty = "Whole number, 1 or more";
    const p = l.unitPrice.trim() === "" ? 0 : Number(l.unitPrice);
    if (!Number.isFinite(p) || p < 0) li.unitPrice = "0 or more";
    if (Object.keys(li).length) {
      issues[l.key] = li;
      count += Object.keys(li).length;
    }
  }
  const disc = d.discount.trim() === "" ? 0 : Number(d.discount);
  const del = d.delivery.trim() === "" ? 0 : Number(d.delivery);
  const discount = !Number.isFinite(disc) || disc < 0 ? "Enter 0 or more" : undefined;
  const delivery = !Number.isFinite(del) || del < 0 ? "Enter 0 or more" : undefined;
  if (discount) count++;
  if (delivery) count++;
  return { issues, discount, delivery, count };
}

export function draftToInput(d: DraftQuote): BulkQuoteInput {
  return {
    lines: d.lines.map((l) => ({
      ...(l.productId ? { productId: l.productId } : {}),
      name: l.name.trim(),
      ...(l.hsnCode.trim() ? { hsnCode: l.hsnCode.trim() } : {}),
      ...(l.gstRate != null ? { gstRate: l.gstRate } : {}),
      qty: Number(l.qty),
      unitPrice: r2(l.unitPrice.trim() === "" ? 0 : Number(l.unitPrice)),
    })),
    discount: r2(Number(d.discount || 0)),
    delivery: r2(Number(d.delivery || 0)),
    notes: d.notes.trim(),
    validUntil: d.validUntil || null,
  };
}

/**
 * Client-side estimate only (prices are GST-inclusive). The discount is spread
 * across lines in proportion to their value; delivery is shown untaxed. The
 * server's figures after saving are the ones that count.
 */
export function previewTotals(d: DraftQuote) {
  const rows = d.lines.map((l) => {
    const qty = Number(l.qty);
    const price = Number(l.unitPrice || 0);
    const total = Number.isFinite(qty) && Number.isFinite(price) ? r2(qty * price) : 0;
    return { total, rate: l.gstRate };
  });
  const subtotal = r2(rows.reduce((s, r) => s + r.total, 0));
  const discount = Math.min(Math.max(0, Number(d.discount || 0) || 0), subtotal);
  const delivery = Math.max(0, Number(d.delivery || 0) || 0);
  const factor = subtotal > 0 ? (subtotal - discount) / subtotal : 0;
  let tax = 0;
  let defaultRateLines = 0;
  for (const r of rows) {
    if (r.rate == null) {
      if (r.total > 0) defaultRateLines++;
      continue;
    }
    const net = r.total * factor;
    tax += net - net / (1 + r.rate / 100);
  }
  return {
    subtotal,
    discount: r2(discount),
    delivery: r2(delivery),
    tax: r2(tax),
    total: r2(subtotal - discount + delivery),
    defaultRateLines,
  };
}

export const lineTotal = (l: DraftLine) => {
  const t = Number(l.qty) * Number(l.unitPrice || 0);
  return Number.isFinite(t) ? r2(t) : 0;
};

/* ── Product search ────────────────────────────────────────────────────── */

export function productToLine(p: AdminProduct): Partial<DraftLine> {
  return {
    productId: p.id,
    name: p.name,
    hsnCode: p.hsnCode ?? "",
    gstRate: p.gstRate ?? null,
    unitPrice: String(p.salePrice ?? 0),
  };
}

function ProductSearch({
  onPick,
  placeholder = "Search catalog by name or SKU…",
  autoFocus = false,
  onClose,
}: {
  onPick: (p: AdminProduct) => void;
  placeholder?: string;
  autoFocus?: boolean;
  onClose?: () => void;
}) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  // The dropdown is position:fixed so the table's scroll container can't clip it.
  const [rect, setRect] = useState<{ left: number; top: number; width: number } | null>(null);
  const debounced = useDebounced(q.trim(), 250);
  const enabled = debounced.length >= 2;
  const { data, isFetching, isError } = useAdminProducts({ search: debounced, limit: 8, page: 1 }, { enabled });
  const results = enabled ? data?.data ?? [] : [];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
        onClose?.();
      }
    };
    const measure = () => {
      const r = ref.current?.getBoundingClientRect();
      if (r) setRect({ left: r.left, top: r.bottom + 4, width: Math.max(r.width, 380) });
    };
    measure();
    document.addEventListener("mousedown", onDown);
    window.addEventListener("scroll", measure, true);
    window.addEventListener("resize", measure);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("scroll", measure, true);
      window.removeEventListener("resize", measure);
    };
  }, [open, onClose]);

  return (
    <div className="relative" ref={ref}>
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-tertiary w-4 h-4 pointer-events-none" />
      <input
        value={q}
        autoFocus={autoFocus}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            setOpen(false);
            onClose?.();
          }
        }}
        placeholder={placeholder}
        className={`${inputCls} pl-9`}
      />
      {open && rect && q.trim().length > 0 && (
        <div
          className="fixed bg-surface rounded-input shadow-modal border border-divider z-[60] max-h-72 overflow-y-auto"
          style={{ left: rect.left, top: rect.top, width: rect.width }}
        >
          {!enabled ? (
            <p className="px-3 py-3 text-xs text-text-tertiary">Type at least 2 characters…</p>
          ) : isError ? (
            <p className="px-3 py-3 text-xs text-error">Couldn&apos;t search the catalog.</p>
          ) : isFetching && results.length === 0 ? (
            <p className="px-3 py-3 text-xs text-text-tertiary flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Searching…
            </p>
          ) : results.length === 0 ? (
            <p className="px-3 py-3 text-xs text-text-tertiary">No products match “{debounced}”.</p>
          ) : (
            results.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  onPick(p);
                  setQ("");
                  setOpen(false);
                }}
                className="w-full text-left flex items-center gap-3 px-3 py-2 hover:bg-surface-variant border-b border-divider last:border-0"
              >
                <ItemThumb imageUrl={p.imageUrl ?? p.images?.[0]} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-text-primary truncate">{p.name}</p>
                  <p className="text-[11px] text-text-tertiary truncate">
                    {[p.sku, p.hsnCode ? `HSN ${p.hsnCode}` : null, p.gstRate != null ? `GST ${p.gstRate}%` : "GST default", `stock ${p.stock}`]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <span className="text-sm font-medium text-text-primary whitespace-nowrap">{inr2(p.salePrice)}</span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

/* ── Editor ────────────────────────────────────────────────────────────── */

const GST_RATES = [0, 5, 12, 18, 28];

const cellInput =
  "w-full bg-surface border border-divider rounded-input h-9 px-2 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-primary disabled:bg-surface-variant";

export function QuoteEditor({
  value,
  onChange,
  disabled = false,
  requestedItems,
  showErrors = false,
}: {
  value: DraftQuote;
  onChange: (next: DraftQuote) => void;
  disabled?: boolean;
  /** When given, shows "Copy requested items". */
  requestedItems?: BulkRequestedItem[];
  /** Highlight invalid fields (after a save attempt). */
  showErrors?: boolean;
}) {
  const [pickingFor, setPickingFor] = useState<string | null>(null);
  const [copying, setCopying] = useState(false);
  const lookupProduct = useAdminProductLookup();
  // Latest draft, for the async "Copy requested items" (edits made while it loads are kept).
  const valueRef = useRef(value);
  valueRef.current = value;
  const v = validateDraft(value);
  const totals = previewTotals(value);

  const setLines = (lines: DraftLine[]) => onChange({ ...value, lines });
  const patchLine = (key: string, patch: Partial<DraftLine>) =>
    setLines(value.lines.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  const removeLine = (key: string) => setLines(value.lines.filter((l) => l.key !== key));
  const stepQty = (l: DraftLine, delta: number) => {
    const cur = Number.isInteger(Number(l.qty)) ? Number(l.qty) : 1;
    patchLine(l.key, { qty: String(Math.max(1, cur + delta)) });
  };

  const copyRequested = async () => {
    if (!requestedItems?.length || copying) return;
    const replace =
      value.lines.length > 0 &&
      window.confirm(
        "Replace the current quote lines with the requested items?\n\nOK = replace, Cancel = add them below the current lines.",
      );
    // Requested products are priced from the catalog as it is now.
    const ids = [
      ...new Set(requestedItems.filter((it) => it.kind === "product" && it.productId).map((it) => it.productId as string)),
    ];
    let products: Record<string, AdminProduct | null> = {};
    if (ids.length) {
      setCopying(true);
      try {
        const found = await Promise.all(ids.map((id) => lookupProduct(id)));
        products = Object.fromEntries(ids.map((id, i) => [id, found[i]]));
      } catch {
        toast.error("Couldn't load the requested products from the catalog. Try again.");
        return;
      } finally {
        setCopying(false);
      }
      const gone = ids.filter((id) => !products[id]).length;
      if (gone) {
        toast(
          `${gone} requested product${gone === 1 ? " is" : "s are"} no longer in the catalog — added as custom line${gone === 1 ? "" : "s"} at ₹0.`,
        );
      }
    }
    const lines = linesFromRequested(requestedItems, products);
    const current = valueRef.current;
    onChange({ ...current, lines: replace ? lines : [...current.lines, ...lines] });
  };

  const err = (key: string, f: keyof LineIssue) => (showErrors ? v.issues[key]?.[f] : undefined);

  return (
    <div className="space-y-4">
      {!disabled && (
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex-1 min-w-[260px]">
            <ProductSearch onPick={(p) => setLines([...value.lines, blankLine(productToLine(p))])} placeholder="Add a product: search catalog by name or SKU…" />
          </div>
          <button type="button" onClick={() => setLines([...value.lines, blankLine()])} className="inline-flex items-center gap-1.5 border border-divider text-text-primary font-medium text-sm rounded-button h-10 px-3 hover:bg-surface-variant">
            <Plus className="w-4 h-4" /> Custom line
          </button>
          {requestedItems && (
            <button
              type="button"
              onClick={() => void copyRequested()}
              disabled={!requestedItems.length || copying}
              title={requestedItems.length ? "Pre-fill lines from what the customer asked for" : "The customer didn't list any items"}
              className="inline-flex items-center gap-1.5 border border-primary text-primary font-medium text-sm rounded-button h-10 px-3 hover:bg-primary-surface disabled:opacity-40"
            >
              {copying ? <Loader2 className="w-4 h-4 animate-spin" /> : <ClipboardCopy className="w-4 h-4" />} Copy requested items
            </button>
          )}
        </div>
      )}

      <div className="border border-divider rounded-card overflow-x-auto">
        <table className="w-full text-sm min-w-[860px]">
          <thead>
            <tr className="text-left text-text-tertiary text-xs border-b border-divider bg-surface-variant/50">
              <th className="px-3 py-2 font-medium w-8">#</th>
              <th className="px-3 py-2 font-medium">Item</th>
              <th className="px-3 py-2 font-medium w-28">HSN</th>
              <th className="px-3 py-2 font-medium w-28">GST %</th>
              <th className="px-3 py-2 font-medium w-40">Qty</th>
              <th className="px-3 py-2 font-medium w-32">Unit price (₹, incl. GST)</th>
              <th className="px-3 py-2 font-medium w-28 text-right">Line total</th>
              {!disabled && <th className="px-2 py-2 w-10" />}
            </tr>
          </thead>
          <tbody>
            {value.lines.length === 0 ? (
              <tr>
                <td colSpan={disabled ? 7 : 8} className="px-3 py-8 text-center text-text-tertiary text-sm">
                  No lines yet. Search the catalog, add a custom line{requestedItems ? ", or copy the requested items" : ""}.
                </td>
              </tr>
            ) : (
              value.lines.map((l, i) => {
                const gstOptions = l.gstRate != null && !GST_RATES.includes(l.gstRate) ? [...GST_RATES, l.gstRate].sort((a, b) => a - b) : GST_RATES;
                return (
                  <tr key={l.key} className="border-b border-divider last:border-0 align-top">
                    <td className="px-3 py-2.5 text-text-tertiary text-xs pt-4">{i + 1}</td>
                    <td className="px-3 py-2">
                      {pickingFor === l.key ? (
                        <div className="flex items-center gap-1">
                          <div className="flex-1">
                            <ProductSearch
                              autoFocus
                              onPick={(p) => {
                                patchLine(l.key, productToLine(p));
                                setPickingFor(null);
                              }}
                              onClose={() => setPickingFor(null)}
                            />
                          </div>
                          <button type="button" onClick={() => setPickingFor(null)} className="p-1.5 text-text-tertiary hover:text-text-primary" aria-label="Cancel product search">
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-1">
                            <input
                              value={l.name}
                              disabled={disabled}
                              onChange={(e) => patchLine(l.key, { name: e.target.value })}
                              placeholder="Item / book name"
                              maxLength={200}
                              className={`${cellInput} ${err(l.key, "name") ? "border-error" : ""}`}
                            />
                            {!disabled && (
                              <button
                                type="button"
                                onClick={() => setPickingFor(l.key)}
                                title="Pick a catalog product for this line"
                                aria-label="Pick a catalog product for this line"
                                className="p-2 text-text-tertiary hover:text-primary rounded-input hover:bg-surface-variant flex-shrink-0"
                              >
                                <Search className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                          <div className="mt-1 flex items-center gap-2 text-[11px]">
                            {l.productId ? (
                              <span className="inline-flex items-center gap-1 text-primary">
                                <Link2 className="w-3 h-3" /> Catalog product
                                {!disabled && (
                                  <button type="button" onClick={() => patchLine(l.key, { productId: null })} className="text-text-tertiary hover:text-error ml-1 underline">
                                    unlink
                                  </button>
                                )}
                              </span>
                            ) : (
                              <span className="text-text-tertiary">Custom line</span>
                            )}
                            {err(l.key, "name") && <span className="text-error">{err(l.key, "name")}</span>}
                          </div>
                        </>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      <input
                        value={l.hsnCode}
                        disabled={disabled}
                        onChange={(e) => patchLine(l.key, { hsnCode: e.target.value.replace(/[^0-9]/g, "").slice(0, 8) })}
                        placeholder="4901"
                        inputMode="numeric"
                        className={cellInput}
                      />
                    </td>
                    <td className="px-3 py-2">
                      <select
                        value={l.gstRate == null ? "" : String(l.gstRate)}
                        disabled={disabled}
                        onChange={(e) => patchLine(l.key, { gstRate: e.target.value === "" ? null : Number(e.target.value) })}
                        className={cellInput}
                      >
                        <option value="">Default</option>
                        {gstOptions.map((r) => (
                          <option key={r} value={r}>{r}%</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={disabled || Number(l.qty) <= 1}
                          onClick={() => stepQty(l, -1)}
                          aria-label="Decrease quantity"
                          className="w-8 h-9 flex items-center justify-center rounded-input border border-divider text-text-secondary hover:bg-surface-variant disabled:opacity-40 flex-shrink-0"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <input
                          value={l.qty}
                          disabled={disabled}
                          onChange={(e) => patchLine(l.key, { qty: e.target.value.replace(/[^0-9]/g, "") })}
                          inputMode="numeric"
                          aria-label="Quantity"
                          className={`${cellInput} text-center ${err(l.key, "qty") ? "border-error" : ""}`}
                        />
                        <button
                          type="button"
                          disabled={disabled}
                          onClick={() => stepQty(l, 1)}
                          aria-label="Increase quantity"
                          className="w-8 h-9 flex items-center justify-center rounded-input border border-divider text-text-secondary hover:bg-surface-variant disabled:opacity-40 flex-shrink-0"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      {err(l.key, "qty") && <p className="text-error text-[11px] mt-1">{err(l.key, "qty")}</p>}
                    </td>
                    <td className="px-3 py-2">
                      <input
                        value={l.unitPrice}
                        disabled={disabled}
                        onChange={(e) => patchLine(l.key, { unitPrice: e.target.value.replace(/[^0-9.]/g, "") })}
                        inputMode="decimal"
                        placeholder="0.00"
                        aria-label="Unit price"
                        className={`${cellInput} text-right ${err(l.key, "unitPrice") ? "border-error" : ""} ${
                          Number(l.unitPrice || 0) === 0 ? "bg-warning-surface/60" : ""
                        }`}
                      />
                      {Number(l.unitPrice || 0) === 0 && !err(l.key, "unitPrice") && (
                        <p className="text-accent-dark text-[11px] mt-1">Price not set</p>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold text-text-primary whitespace-nowrap pt-4">{inr2(lineTotal(l))}</td>
                    {!disabled && (
                      <td className="px-2 py-2">
                        <button
                          type="button"
                          onClick={() => removeLine(l.key)}
                          aria-label="Remove line"
                          title="Remove line"
                          className="p-2 text-text-tertiary hover:text-error rounded-input hover:bg-error-surface"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls} htmlFor="q-discount">Discount (₹)</label>
            <input
              id="q-discount"
              value={value.discount}
              disabled={disabled}
              onChange={(e) => onChange({ ...value, discount: e.target.value.replace(/[^0-9.]/g, "") })}
              inputMode="decimal"
              placeholder="0"
              className={`${inputCls} ${showErrors && v.discount ? "border-error" : ""}`}
            />
            {showErrors && v.discount && <p className="text-error text-[11px] mt-1">{v.discount}</p>}
          </div>
          <div>
            <label className={labelCls} htmlFor="q-delivery">Delivery (₹)</label>
            <input
              id="q-delivery"
              value={value.delivery}
              disabled={disabled}
              onChange={(e) => onChange({ ...value, delivery: e.target.value.replace(/[^0-9.]/g, "") })}
              inputMode="decimal"
              placeholder="0"
              className={`${inputCls} ${showErrors && v.delivery ? "border-error" : ""}`}
            />
            {showErrors && v.delivery && <p className="text-error text-[11px] mt-1">{v.delivery}</p>}
          </div>
          <div>
            <label className={labelCls} htmlFor="q-valid">Valid until</label>
            <input
              id="q-valid"
              type="date"
              value={value.validUntil}
              disabled={disabled}
              onChange={(e) => onChange({ ...value, validUntil: e.target.value })}
              className={inputCls}
            />
          </div>
          <div className="col-span-2">
            <label className={labelCls} htmlFor="q-notes">Notes on the quote / invoice</label>
            <textarea
              id="q-notes"
              rows={2}
              maxLength={1000}
              value={value.notes}
              disabled={disabled}
              onChange={(e) => onChange({ ...value, notes: e.target.value })}
              placeholder="e.g. Delivery in 5 working days after payment. Prices include GST."
              className={textareaCls}
            />
          </div>
        </div>

        <div className="bg-surface-variant/60 rounded-card p-4 text-sm space-y-1.5 self-start">
          <p className="text-[11px] uppercase tracking-wide font-semibold text-text-tertiary mb-2">Live estimate</p>
          <Row label={`Subtotal (${value.lines.length} line${value.lines.length === 1 ? "" : "s"})`} value={inr2(totals.subtotal)} />
          {totals.discount > 0 && <Row label="Discount" value={`− ${inr2(totals.discount)}`} tone="success" />}
          {totals.delivery > 0 && <Row label="Delivery" value={inr2(totals.delivery)} />}
          <Row label="GST included (est.)" value={inr2(totals.tax)} muted />
          <div className="border-t border-divider pt-2 mt-2">
            <Row label="Total" value={inr2(totals.total)} strong />
          </div>
          <p className="text-[11px] text-text-tertiary pt-1 leading-snug">
            Prices include GST. The server works out the final tax split (CGST/SGST or IGST) and totals when you save
            {totals.defaultRateLines > 0 ? `; ${totals.defaultRateLines} line(s) on the store default rate are not in this estimate` : ""}.
          </p>
        </div>
      </div>
    </div>
  );
}

function Row({
  label,
  value,
  strong,
  muted,
  tone,
}: {
  label: string;
  value: string;
  strong?: boolean;
  muted?: boolean;
  tone?: "success";
}) {
  return (
    <div className="flex justify-between gap-3">
      <span className={muted ? "text-text-tertiary" : "text-text-secondary"}>{label}</span>
      <span
        className={`${strong ? "font-semibold text-base text-text-primary" : muted ? "text-text-tertiary" : "text-text-primary"} ${
          tone === "success" ? "text-success" : ""
        } whitespace-nowrap`}
      >
        {value}
      </span>
    </div>
  );
}

/** The saved quote's totals as the server computed them. */
export function ServerTotals({ quote }: { quote: BulkQuote }) {
  const t = quote.tax ?? { cgst: 0, sgst: 0, igst: 0, total: 0 };
  const intra = (t.cgst ?? 0) > 0 || (t.sgst ?? 0) > 0;
  return (
    <div className="text-sm space-y-1.5">
      <Row label="Subtotal" value={inr2(quote.subtotal)} />
      {quote.discount > 0 && <Row label="Discount" value={`− ${inr2(quote.discount)}`} tone="success" />}
      {quote.delivery > 0 && <Row label="Delivery" value={inr2(quote.delivery)} />}
      <Row label="Taxable value" value={inr2(quote.taxableValue)} />
      {intra ? (
        <>
          <Row label="CGST" value={inr2(t.cgst)} />
          <Row label="SGST" value={inr2(t.sgst)} />
        </>
      ) : (
        <Row label="IGST" value={inr2(t.igst)} />
      )}
      <Row label="Total GST" value={inr2(t.total)} muted />
      <div className="border-t border-divider pt-2 mt-2">
        <Row label="Total payable" value={inr2(quote.total)} strong />
      </div>
    </div>
  );
}
