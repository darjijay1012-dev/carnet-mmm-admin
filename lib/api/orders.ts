import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { ApiEnvelope, get, getPaged, patch, post, postDownload } from "./client";

export const ADMIN_ORDER_STATUSES = [
  "Placed",
  "Confirmed",
  "Packed",
  "Dispatched",
  "Out for Delivery",
  "Delivered",
  "Cancelled",
  "Return Requested",
] as const;
export type AdminOrderStatus = (typeof ADMIN_ORDER_STATUSES)[number];

export type AdminPaymentMethod = "UPI" | "Card" | "COD" | "Wallet";

export interface AdminOrderListRow {
  id: string;
  internalId?: string;
  customer: string;
  customerPhone: string;
  customerEmail?: string;
  city: string;
  address: string;
  itemCount: number;
  total: number;
  deliveryCharge?: number;
  discount?: number;
  paymentMethod: AdminPaymentMethod;
  razorpayId?: string | null;
  status: AdminOrderStatus;
  date: string;
  awb?: string | null;
  agent?: string | null;
  zone?: string | null;
}

export interface AdminOrderItemLine {
  productId: string;
  name: string;
  variant?: string | null;
  qty: number;
  unitPrice: number;
  total: number;
  imageUrl?: string | null;
}

export interface AdminOrderTimelineStep {
  action: string;
  timestamp: string;
  by?: string;
}

export interface AdminOrderDetail extends AdminOrderListRow {
  items: AdminOrderItemLine[];
  timeline: AdminOrderTimelineStep[];
  internalNote?: string | null;
}

export interface OrdersListArgs {
  status?: AdminOrderStatus | "All";
  search?: string;
  dateFrom?: string;
  dateTo?: string;
  paymentMethod?: AdminPaymentMethod | "All";
  city?: string;
  page?: number;
  limit?: number;
  sort?: string;
}

export function useAdminOrders(args: OrdersListArgs) {
  return useQuery({
    queryKey: ["admin", "orders", args],
    queryFn: () =>
      getPaged<AdminOrderListRow[]>("/admin/orders", { params: args }),
    placeholderData: keepPreviousData,
  });
}

export function useAdminOrderCounts() {
  return useQuery({
    queryKey: ["admin", "orders", "counts"],
    queryFn: () =>
      get<Record<AdminOrderStatus | "All", number>>("/admin/orders/counts"),
    refetchInterval: 60_000,
  });
}

export function useAdminOrderDetail(id: string | null) {
  return useQuery({
    queryKey: ["admin", "orders", id],
    enabled: !!id,
    queryFn: () => get<AdminOrderDetail>(`/admin/orders/${id}`),
  });
}

export interface UpdateOrderStatusInput {
  status: AdminOrderStatus;
  awb?: string;
  agent?: string;
  note?: string;
}

export function useUpdateOrderStatus(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdateOrderStatusInput) =>
      patch<AdminOrderDetail>(`/admin/orders/${id}/status`, body),
    onSuccess: (data) => {
      qc.setQueryData(["admin", "orders", id], data);
      qc.invalidateQueries({ queryKey: ["admin", "orders"] });
      qc.invalidateQueries({ queryKey: ["admin", "orders", "counts"] });
    },
  });
}

export function useUpdateOrderInternalNote(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (internalNote: string) =>
      patch<AdminOrderDetail>(`/admin/orders/${id}/internal-note`, {
        internalNote,
      }),
    onSuccess: (data) => qc.setQueryData(["admin", "orders", id], data),
  });
}

export function useCancelAdminOrder(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { reason: string; refund?: boolean }) =>
      post<{ order: AdminOrderDetail; refundRequested: boolean }>(
        `/admin/orders/${id}/cancel`,
        input,
      ),
    onSuccess: (data) => {
      qc.setQueryData(["admin", "orders", id], data.order);
      qc.invalidateQueries({ queryKey: ["admin", "orders"] });
    },
  });
}

/**
 * Bulk status update — POST /v1/admin/orders/bulk-status
 * (One of the 5 missing endpoints we built earlier in the session.)
 */
export interface BulkStatusInput {
  ids: string[];
  status: AdminOrderStatus;
  note?: string;
}

export function useBulkUpdateOrderStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: BulkStatusInput) =>
      post<{ matched: number; modified: number; errors: { id: string; message: string }[] }>(
        "/admin/orders/bulk-status",
        input,
      ),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "orders"] });
      qc.invalidateQueries({ queryKey: ["admin", "orders", "counts"] });
    },
  });
}

/** Export — POST not GET; streams CSV back. */
export async function exportOrders(filters: Omit<OrdersListArgs, "page" | "limit" | "sort">) {
  const filename = `orders-${Date.now()}.csv`;
  await postDownload("/admin/orders/export", filters, filename);
}
export type { ApiEnvelope };
