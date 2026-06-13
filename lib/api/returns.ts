import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { getPaged, patch, post } from "./client";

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

// ── Mutations ──────────────────────────────────────────────────────────────
// The backend exposes action routes (returns.routes.js), NOT a generic
// `PATCH /status`. Each lifecycle transition has its own endpoint + payload:
//   PATCH /admin/returns/:id/approve  { refundAmount, refundMethod? }
//   PATCH /admin/returns/:id/reject   { reason }
//   POST  /admin/returns/:id/refund   { amount, method?, idempotencyKey? }
//   PATCH /admin/returns/:id/complete (no body)

function useReturnsInvalidate() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ["admin", "returns"] });
}

export function useApproveReturn(id: string) {
  const invalidate = useReturnsInvalidate();
  return useMutation({
    mutationFn: (input: {
      refundAmount: number;
      refundMethod?: "original" | "wallet" | "manual";
    }) => patch<AdminReturnRow>(`/admin/returns/${id}/approve`, input),
    onSuccess: invalidate,
  });
}

export function useRejectReturn(id: string) {
  const invalidate = useReturnsInvalidate();
  return useMutation({
    mutationFn: (input: { reason: string }) =>
      patch<AdminReturnRow>(`/admin/returns/${id}/reject`, input),
    onSuccess: invalidate,
  });
}

export function useRefundReturn(id: string) {
  const invalidate = useReturnsInvalidate();
  return useMutation({
    mutationFn: (input: {
      amount: number;
      method?: "razorpay" | "wallet" | "manual";
      idempotencyKey?: string;
    }) => post<AdminReturnRow>(`/admin/returns/${id}/refund`, input),
    onSuccess: invalidate,
  });
}

export function useCompleteReturn(id: string) {
  const invalidate = useReturnsInvalidate();
  return useMutation({
    mutationFn: () => patch<AdminReturnRow>(`/admin/returns/${id}/complete`),
    onSuccess: invalidate,
  });
}
