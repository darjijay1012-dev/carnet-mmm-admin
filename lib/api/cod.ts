import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { getPaged, patch } from "./client";
import { toApiStatus } from "./status-param";

export interface CodOrderRow {
  id: string;
  orderNumber: string;
  customer: string;
  city: string;
  total: number;
  status: "pending_collection" | "collected" | "remitted";
  collectedAt?: string | null;
  agent?: string | null;
  collectedBy?: string | null;
  placedAt: string;
}

export interface CodListArgs {
  status?: CodOrderRow["status"] | "all";
  search?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  limit?: number;
}

export function useCodOrders(args: CodListArgs) {
  return useQuery({
    queryKey: ["admin", "cod", args],
    queryFn: () =>
      getPaged<CodOrderRow[]>("/admin/cod/orders", {
        // cod.validation.js enum: All | Pending | Collected | Failed
        params: { ...args, status: toApiStatus(args.status) },
      }),
    placeholderData: keepPreviousData,
  });
}

export function useMarkCodCollected() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { orderId: string; amount: number; note?: string }) =>
      patch<CodOrderRow>(`/admin/cod/${input.orderId}/confirm-collection`, {
        amount: input.amount,
        note: input.note,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "cod"] });
      qc.invalidateQueries({ queryKey: ["admin", "orders"] });
    },
  });
}

export interface CodSummary {
  pendingCount: number;
  pendingAmount: number;
  collectedToday: number;
  collectedTodayAmount: number;
}

export function useCodSummary() {
  return useQuery({
    queryKey: ["admin", "cod", "summary"],
    queryFn: async () => {
      const resp = await getPaged<CodSummary>("/admin/cod/summary");
      return resp.data;
    },
    refetchInterval: 60_000,
  });
}
