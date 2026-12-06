import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { get, getPaged, patch, post } from "./client";

/** Backend DB codes (admin/returns/returns.service.js). */
export type ReturnStatus =
  | "requested"
  | "approved"
  | "picked"
  | "item_received"
  | "received"
  | "refunded"
  | "rejected";

/** Next steps the server allows for a return, so the panel only offers valid ones. */
export type ReturnAction =
  | "approve"
  | "reject"
  | "book_pickup"
  | "manual_pickup"
  | "mark_picked"
  | "mark_received"
  | "refund"
  | "check_refund"
  | "restock";

export interface AdminReturnItem {
  orderItemId: string;
  productId?: string | null;
  name: string;
  variant?: string | null;
  imageUrl?: string | null;
  qty: number;
  unitPrice: number;
}

export interface AdminReturnPickup {
  method: "shiprocket" | "manual";
  awb: string | null;
  courier: string | null;
  courierLabel: string | null;
  trackingUrl: string | null;
  /** Raw status from the courier's last scan. */
  courierStatus: string | null;
  shipmentId: string | null;
  scheduledAt: string | null;
  pickedAt: string | null;
  deliveredAt: string | null;
  lastSyncedAt: string | null;
  /** Last Shiprocket booking error, shown so it can be retried or entered by hand. */
  error: string | null;
}

export interface AdminRefund {
  id: string;
  amount: number;
  method: "razorpay" | "manual" | "wallet" | null;
  status: "pending" | "processed" | "failed";
  providerRefundId?: string | null;
  /** Bank reference (RRN / ARN) from Razorpay once processed, when known. */
  bankReference?: string | null;
  reference?: string | null;
  failureReason?: string | null;
  createdAt?: string;
  processedAt?: string | null;
}

export interface AdminReturnEvent {
  code: string;
  label: string;
  note: string | null;
  at: string;
}

export interface AdminReturnRow {
  id: string;
  orderId: string;
  orderNumber: string;
  customer: string;
  customerPhone?: string;
  customerEmail?: string;
  pickupAddress?: string;
  items: AdminReturnItem[];
  reason: string;
  description?: string | null;
  status: ReturnStatus;
  statusLabel: string;
  paymentMethod?: "online" | "cod" | null;
  paymentStatus?: string | null;
  /** How a refund would be paid now: Razorpay (online orders) or manual (COD). */
  refundMethod: "razorpay" | "manual";
  orderTotal: number;
  maxRefundable: number;
  /** Refunded amount once a refund exists, otherwise the expected refund. */
  refundAmount?: number;
  expectedRefund?: number;
  refund: AdminRefund | null;
  refunds: AdminRefund[];
  pickup: AdminReturnPickup | null;
  restocked: boolean;
  events: AdminReturnEvent[];
  actions: ReturnAction[];
  requestedAt: string;
  resolvedAt?: string | null;
  imagesUrls?: string[];
  /** Admin Test Mode order: never shipped, so no courier pickup. */
  isTest?: boolean;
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

export function useAdminReturn(id: string | null) {
  return useQuery({
    queryKey: ["admin", "returns", "detail", id],
    enabled: !!id,
    queryFn: () => get<AdminReturnRow>(`/admin/returns/${id}`),
  });
}

// ── Mutations ──────────────────────────────────────────────────────────────
// One endpoint per lifecycle step (returns.routes.js). Each returns the
// updated return, so the detail panel re-renders from the server's view.
//   PATCH /:id/approve        { schedulePickup? }
//   PATCH /:id/reject         { reason }
//   POST  /:id/pickup         { method: "shiprocket" } | { method: "manual", courier, awb }
//   PATCH /:id/picked
//   PATCH /:id/received       { restock }
//   PATCH /:id/restock
//   POST  /:id/refund         { amount, method?, reference?, idempotencyKey? }
//   POST  /:id/refund-status

function useReturnMutation<I>(id: string, fn: (input: I) => Promise<AdminReturnRow>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (data) => {
      qc.setQueryData(["admin", "returns", "detail", id], data);
      qc.invalidateQueries({ queryKey: ["admin", "returns"] });
      // The order page shows the return's status and pickup AWB.
      qc.invalidateQueries({ queryKey: ["admin", "orders"] });
    },
  });
}

export function useApproveReturn(id: string) {
  return useReturnMutation(id, (input: { schedulePickup?: boolean }) =>
    patch<AdminReturnRow & { pickupError?: string | null }>(`/admin/returns/${id}/approve`, input),
  );
}

export function useRejectReturn(id: string) {
  return useReturnMutation(id, (input: { reason: string }) =>
    patch<AdminReturnRow>(`/admin/returns/${id}/reject`, input),
  );
}

export type PickupInput = { method: "shiprocket" } | { method: "manual"; courier: string; awb: string };

export function useReturnPickup(id: string) {
  return useReturnMutation(id, (input: PickupInput) => post<AdminReturnRow>(`/admin/returns/${id}/pickup`, input));
}

export function useMarkReturnPicked(id: string) {
  return useReturnMutation<void>(id, () => patch<AdminReturnRow>(`/admin/returns/${id}/picked`));
}

export function useMarkReturnReceived(id: string) {
  return useReturnMutation(id, (input: { restock: boolean }) =>
    patch<AdminReturnRow>(`/admin/returns/${id}/received`, input),
  );
}

export function useRestockReturn(id: string) {
  return useReturnMutation<void>(id, () => patch<AdminReturnRow>(`/admin/returns/${id}/restock`));
}

export function useRefundReturn(id: string) {
  return useReturnMutation(
    id,
    (input: { amount: number; method?: "razorpay" | "manual"; reference?: string; idempotencyKey?: string }) =>
      post<AdminReturnRow>(`/admin/returns/${id}/refund`, input),
  );
}

export function useCheckRefundStatus(id: string) {
  return useReturnMutation<void>(id, () => post<AdminReturnRow>(`/admin/returns/${id}/refund-status`));
}
