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
  status: "In Stock" | "Low Stock" | "Out of Stock";
  imageUrl?: string | null;
  /** Set for a product that comes in colours: stock is kept for each. */
  colors?: { id: string; name: string; colorHex: string | null; sku: string | null; stock: number }[];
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
  const resp = await api().post<ApiEnvelope<{
    imported: number;
    failed: number;
    errors: { row: number; message: string }[];
  }>>("/admin/inventory/import", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return resp.data.data;
}

export async function exportInventory(filters: Omit<InventoryListArgs, "page" | "limit" | "sort">) {
  const filename = `inventory-${Date.now()}.csv`;
  await postDownload("/admin/inventory/export", filters, filename);
}
