import { useCallback } from "react";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { ApiEnvelope, ApiError, api, del, get, getPaged, patch, post } from "./client";
import { createWithSlug } from "./create-with-slug";
import { toApiStatus } from "./status-param";

export interface AdminProductVariant {
  type: string;
  value: string;
  priceOffset: number;
  stock: number;
  sku?: string | null;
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
  tags: string[];
  slug: string;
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
  tags?: string[];
  variants?: AdminProductVariant[];
}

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

/** CSV import — multipart upload. */
export async function importProductsCsv(file: File): Promise<{
  imported: number;
  failed: number;
  errors: { row: number; field?: string; message: string }[];
}> {
  const form = new FormData();
  form.append("file", file);
  // No explicit Content-Type: the browser must add the multipart boundary.
  const resp = await api().post<ApiEnvelope<{
    imported: number;
    failed: number;
    errors: { row: number; field?: string; message: string }[];
  }>>("/admin/products/import", form, { timeout: 120_000 });
  return resp.data.data;
}
