import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { getPaged, patch } from "./client";

export type ReturnStatus = "requested" | "approved" | "rejected" | "picked_up" | "refunded";

export interface AdminReturnRow {
  id: string;
  orderId: string;
  orderNumber: string;
  customer: string;
  reason: string;
  description?: string;
  status: ReturnStatus;
  requestedAt: string;
  resolvedAt?: string | null;
  refundAmount?: number;
}

export interface ReturnsListArgs {
  status?: ReturnStatus | "all";
  search?: string;
  page?: number;
  limit?: number;
}

export function useAdminReturns(args: ReturnsListArgs) {
  return useQuery({
    queryKey: ["admin", "returns", args],
    queryFn: () =>
      getPaged<AdminReturnRow[]>("/admin/returns", { params: args }),
    placeholderData: keepPreviousData,
  });
}

export function useUpdateReturnStatus(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { status: ReturnStatus; note?: string }) =>
      patch<AdminReturnRow>(`/admin/returns/${id}/status`, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "returns"] }),
  });
}
