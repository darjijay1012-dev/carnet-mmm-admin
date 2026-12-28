import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { ApiEnvelope, api, getPaged, patch, postDownload } from "./client";

export interface InventoryRow {
  productId: string;
  sku?: string | null;
  name: string;
  category?: string;
  stock: number;
  reserved: number;
  lowStockThreshold: number;
  lastRestocked?: string | null;
  /** "Draft" = hidden from the store (inactive product). */
  status: "In Stock" | "Low Stock" | "Out of Stock" | "Draft";
  imageUrl?: string | null;
  /** Set for a product with sizes, colours…: stock is kept for each combination. */
  choices?: { id: string; name: string; colorHex: string | null; sku: string | null; stock: number }[];
}

export interface InventoryListArgs {
  search?: string;
  status?: "All" | "In Stock" | "Low Stock" | "Out of Stock";
  category?: string;
  page?: number;
  limit?: number;
  sort?: string;
}

export function useInventory(args: InventoryListArgs) {
  return useQuery({
    queryKey: ["admin", "inventory", args],
    queryFn: () =>
      getPaged<InventoryRow[]>("/admin/inventory", { params: args }),
    placeholderData: keepPreviousData,
  });
}

/** Inline stock edit. */
export function useUpdateInventoryStock() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { productId: string; variantId?: string; stock: number; reason?: string }) =>
      patch<InventoryRow>(`/admin/inventory/${input.productId}/stock`, {
        stock: input.stock,
        variantId: input.variantId,
        reason: input.reason,
      }),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["admin", "inventory"] }),
  });
}

/** CSV import — multipart upload. */
export async function importInventoryCsv(file: File): Promise<{
  imported: number;
  failed: number;
  errors: { row: number; message: string }[];
}> {
  const form = new FormData();
  form.append("file", file);
  // No explicit Content-Type: the browser adds the multipart boundary.
  const resp = await api().post<ApiEnvelope<{
    imported: number;
    failed: number;
    errors: { row: number; message: string }[];
  }>>("/admin/inventory/import", form, { timeout: 120_000 });
  return resp.data.data;
}

export async function exportInventory(filters: Omit<InventoryListArgs, "page" | "limit" | "sort">) {
  const filename = `inventory-${Date.now()}.csv`;
  const body = {
    search: filters.search?.trim() || undefined,
    status: filters.status && filters.status !== "All" ? filters.status : undefined,
  };
  await postDownload("/admin/inventory/export", body, filename);
}
