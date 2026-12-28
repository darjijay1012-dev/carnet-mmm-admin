import { useCallback } from "react";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { ApiEnvelope, ApiError, api, del, get, getPaged, patch, post } from "./client";
import { toApiStatus } from "./status-param";

export interface AdminProductVariant {
  /** Set by the server. Send it back when saving, or the colour becomes a new one. */
  id?: string;
  /** "color" = one of the colours the product comes in. */
  type: string;
  /** The colour's name. */
  value: string;
  priceOffset?: number;
  /** null when saving = the product's sale price. */
  salePrice?: number | null;
  stock: number;
  sku?: string | null;
  /** "#RRGGBB" */
  colorHex?: string | null;
  images?: string[];
}

export interface AdminProduct {
  id: string;
  name: string;
  brand: string;
  sku?: string | null;
  category: string;
  subcategory?: string | null;
  description?: string;
  mrp: number;
  salePrice: number;
  /** For a product in colours: all of them together. */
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
  hasColors: boolean;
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
  slug?: string;
  category: string;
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
      post<AdminProduct>("/admin/products", draft),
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
  const resp = await api().post<ApiEnvelope<{
    imported: number;
    failed: number;
    errors: { row: number; field?: string; message: string }[];
  }>>("/admin/products/import", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return resp.data.data;
}
