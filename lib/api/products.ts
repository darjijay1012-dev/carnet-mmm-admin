import { useCallback } from "react";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { ApiEnvelope, ApiError, api, del, get, getPaged, patch, post, postDownload } from "./client";
import { createWithSlug } from "./create-with-slug";
import { toApiStatus } from "./status-param";

export interface AdminProductVariant {
  /** Set by the server. Send it back when saving, or it becomes a new one. */
  id?: string;
  /** "option" = one combination of the product's choices ("color": an older, colours-only kind). */
  type: string;
  /** Its name, "A4 · Single line · Red". Worked out by the server from `options`. */
  value?: string;
  /** Which combination: { size: "A4", lines: "Single line", color: "Red" }. */
  options?: Record<string, string> | null;
  priceOffset?: number;
  /** null when saving = the product's sale price. */
  salePrice?: number | null;
  mrp?: number | null;
  stock: number;
  sku?: string | null;
  colorHex?: string | null;
  images?: string[];
}

/** Size, Lines, Colour… and what there is of each. One value is a fact, more are a choice. */
export interface AdminOptionGroup {
  key: string;
  label: string;
  /** How the customer picks it; older backends don't say. */
  style?: "buttons" | "colors" | "list" | "photos" | null;
  note?: string;
  values: { value: string; hex?: string | null; images?: string[] }[];
}

/** Something the customer writes, e.g. "Name to print". */
export interface AdminTextField {
  key: string;
  label: string;
  note?: string;
  required: boolean;
  max: number;
}

/** A choice the shop made up for some product, offered again for the next. */
export interface AdminOwnChoice {
  label: string;
  style: "buttons" | "colors" | "list" | "photos" | "text";
  note?: string;
  values: { value: string; hex?: string | null; images?: string[] }[];
  required?: boolean;
  max?: number;
  /** The kinds of item (book, pen…) it was made for; not sent by older backends. */
  kinds?: string[];
}

export interface AdminProduct {
  id: string;
  name: string;
  brand: string;
  sku?: string | null;
  /** Category display name. */
  category: string;
  subcategory?: string | null;
  /** Ids behind `category` / `subcategory` (newer backends; may be absent). */
  categoryId?: string | null;
  subcategoryId?: string | null;
  description?: string;
  mrp: number;
  salePrice: number;
  /** For a product with sizes or colours: all of them together. */
  stock: number;
  lowStockThreshold: number;
  /** Per unit, kg. null = the store's default weight (Settings → Shipping). */
  weightKg: number | null;
  /** null = the store's default GST rate (Settings → Tax). */
  gstRate: number | null;
  hsnCode: string | null;
  status: "Active" | "Draft" | "Out of Stock";
  featured: boolean;
  bestSeller: boolean;
  newArrival: boolean;
  imageUrl?: string | null;
  images: string[];
  /** Colour behind the photo on the colourful product page; null = automatic. */
  backdrop?: string | null;
  /** The automatic one. Not sent by an older backend. */
  autoBackdrop?: string;
  tags: string[];
  slug: string;
  /** book, pen, paper, art, other: which choices the form offers. */
  kind?: string | null;
  optionGroups?: AdminOptionGroup[];
  textFields?: AdminTextField[];
  hasChoices?: boolean;
  variants: AdminProductVariant[];
  lastRestocked?: string | null;
}

export interface ProductListArgs {
  category?: string;
  status?: "Active" | "Draft" | "Out of Stock" | "All";
  featured?: boolean;
  lowStock?: boolean;
  search?: string;
  page?: number;
  limit?: number;
  sort?: string;
}

export function useAdminProducts(args: ProductListArgs, opts: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: ["admin", "products", args],
    enabled: opts.enabled ?? true,
    queryFn: () =>
      getPaged<AdminProduct[]>("/admin/products", {
        // products.validation.js enum: All | Active | Draft | "Out of Stock"
        params: { ...args, status: toApiStatus(args.status) },
      }),
    placeholderData: keepPreviousData,
  });
}

export function useLowStockProducts() {
  return useQuery({
    queryKey: ["admin", "products", "low-stock"],
    queryFn: () => get<AdminProduct[]>("/admin/products/low-stock"),
    refetchInterval: 60_000,
  });
}

/** Nothing (an older backend, a hiccup) just means nothing is offered. */
export function useOwnChoices() {
  return useQuery({
    queryKey: ["admin", "products", "own-choices"],
    queryFn: () => get<AdminOwnChoice[]>("/admin/products/own-choices").catch((): AdminOwnChoice[] => []),
    staleTime: 60_000,
  });
}

export function useAdminProduct(id: string | null) {
  return useQuery({
    queryKey: ["admin", "products", id],
    enabled: !!id && id !== "new",
    queryFn: () => get<AdminProduct>(`/admin/products/${id}`),
  });
}

/**
 * Imperative read of one product, sharing useAdminProduct's cache. Resolves to
 * null when the product no longer exists (404); other failures throw.
 */
export function useAdminProductLookup() {
  const qc = useQueryClient();
  return useCallback(
    async (id: string): Promise<AdminProduct | null> => {
      try {
        return await qc.fetchQuery({
          queryKey: ["admin", "products", id],
          queryFn: () => get<AdminProduct>(`/admin/products/${id}`),
          staleTime: 30_000,
        });
      } catch (e) {
        if (e instanceof ApiError && e.status === 404) return null;
        throw e;
      }
    },
    [qc],
  );
}

export interface ProductDraft {
  name: string;
  brand: string;
  sku?: string;
  /** Leave out to derive it from the name. */
  slug?: string;
  /** Category id (a name or slug is accepted too). */
  category: string;
  /** Subcategory id; "" clears it. */
  subcategory?: string;
  description?: string;
  mrp: number;
  salePrice: number;
  stock: number;
  lowStockThreshold?: number;
  weightKg?: number | null;
  gstRate?: number | null;
  hsnCode?: string | null;
  status?: "Active" | "Draft";
  featured?: boolean;
  bestSeller?: boolean;
  newArrival?: boolean;
  imageUrl?: string;
  images?: string[];
  backdrop?: string | null;
  tags?: string[];
  kind?: string | null;
  optionGroups?: AdminOptionGroup[];
  textFields?: AdminTextField[];
  variants?: AdminProductVariant[];
}

/** The photo a product is listed with, as a file whose colours can be read. */
export async function productPhoto(id: string): Promise<Blob> {
  return (await api().get<Blob>(`/admin/products/${id}/photo`, { responseType: "blob", timeout: 30_000 })).data;
}

export const saveBackdrops = (items: { id: string; backdrop: string }[]) =>
  patch<{ matched: number }>("/admin/products/backdrops", { items });

export function useCreateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (draft: ProductDraft) =>
      createWithSlug(draft, ({ slug }) => post<AdminProduct>("/admin/products", { ...draft, slug }), "product"),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "products"] }),
  });
}

export function useUpdateProduct(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patchBody: Partial<ProductDraft>) =>
      patch<AdminProduct>(`/admin/products/${id}`, patchBody),
    onSuccess: (data) => {
      qc.setQueryData(["admin", "products", id], data);
      qc.invalidateQueries({ queryKey: ["admin", "products"] });
    },
  });
}

export function useDeleteProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => del<{ deleted: boolean }>(`/admin/products/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "products"] }),
  });
}

export function useBulkPatchProducts() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { ids: string[]; patch: Partial<Pick<AdminProduct, "featured" | "bestSeller" | "newArrival" | "status">> }) =>
      patch<{ matched: number; modified: number }>("/admin/products/bulk", input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "products"] }),
  });
}

/**
 * Product duplicate — POST /v1/admin/products/:id/duplicate
 * (One of the 5 missing endpoints we built earlier in the session.)
 */
export function useDuplicateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      post<AdminProduct>(`/admin/products/${id}/duplicate`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "products"] }),
  });
}

// ---------------------------------------------------------------------------
// CSV import / export (products.import.js on the backend)
// ---------------------------------------------------------------------------

export type ImportRowAction = "create" | "update" | "error";

export interface ImportRowResult {
  /** Line number in the file (the header is line 1). */
  row: number;
  action: ImportRowAction;
  name: string | null;
  sku: string | null;
  productId?: string | null;
  field?: string | null;
  message?: string;
  /** Something worth knowing about a row that is fine. */
  note?: string;
  /** The row's own cells, for error rows (to rebuild a "fix these" file). */
  values?: string[];
}

export interface ProductImportResult {
  dryRun: boolean;
  total: number;
  created: number;
  updated: number;
  failed: number;
  imported: number;
  errors: { row: number; field?: string; message: string }[];
  rows: ImportRowResult[];
  headers: string[];
  warnings: string[];
  images: {
    /** Distinct image links that are (or would be) downloaded. */
    links: number;
    /** Attached file names the CSV uses (lower case). */
    files: string[];
    downloaded: number;
    reused: number;
  };
}

/** An older backend answers only { imported, failed, errors }. */
function normaliseImportResult(raw: Partial<ProductImportResult>, dryRun: boolean): ProductImportResult {
  const errors = raw.errors ?? [];
  const rows =
    raw.rows ??
    errors.map((e) => ({ row: e.row, action: "error" as const, name: null, sku: null, field: e.field, message: e.message }));
  return {
    dryRun: raw.dryRun ?? dryRun,
    total: raw.total ?? (raw.imported ?? 0) + (raw.failed ?? 0),
    created: raw.created ?? raw.imported ?? 0,
    updated: raw.updated ?? 0,
    failed: raw.failed ?? errors.length,
    imported: raw.imported ?? 0,
    errors,
    rows,
    headers: raw.headers ?? [],
    warnings: raw.warnings ?? [],
    images: raw.images ?? { links: 0, files: [], downloaded: 0, reused: 0 },
  };
}

interface ImportOptions {
  /** Names of the image files attached in the import window. */
  imageFiles?: string[];
  /** Attached file name → URL it was uploaded to (real import only). */
  imageMap?: Record<string, string>;
}

function importForm(file: File, opts: ImportOptions) {
  const form = new FormData();
  form.append("file", file);
  if (opts.imageFiles?.length) form.append("imageFiles", JSON.stringify(opts.imageFiles));
  if (opts.imageMap && Object.keys(opts.imageMap).length) form.append("imageMap", JSON.stringify(opts.imageMap));
  return form;
}

/**
 * Checks a product CSV without saving anything: what each row would do.
 * A server without the check endpoint answers 404 (ApiError status 404).
 */
export async function checkProductsCsv(file: File, opts: ImportOptions = {}): Promise<ProductImportResult> {
  // No explicit Content-Type: the browser must add the multipart boundary.
  const resp = await api().post<ApiEnvelope<ProductImportResult>>(
    "/admin/products/import/check",
    importForm(file, opts),
    { timeout: 120_000 },
  );
  return normaliseImportResult(resp.data.data, true);
}

/** Imports a product CSV: creates new products, updates ones it names by id or SKU. */
export async function importProductsCsv(file: File, opts: ImportOptions = {}): Promise<ProductImportResult> {
  // Downloading many image links takes a while: allow up to 15 minutes.
  const resp = await api().post<ApiEnvelope<ProductImportResult>>(
    "/admin/products/import",
    importForm(file, opts),
    { timeout: 15 * 60_000 },
  );
  return normaliseImportResult(resp.data.data, false);
}

/** Every product matching the list filters, as a CSV in the import format. */
export async function exportProductsCsv(filters: Pick<ProductListArgs, "search" | "category" | "status">) {
  const body = {
    search: filters.search?.trim() || undefined,
    category: filters.category && filters.category !== "All" ? filters.category : undefined,
    status: toApiStatus(filters.status),
  };
  const day = new Date().toISOString().slice(0, 10);
  await postDownload("/admin/products/export", body, `carnet-products-${day}.csv`);
}
