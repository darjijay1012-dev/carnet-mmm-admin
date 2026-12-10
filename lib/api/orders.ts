import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { ApiEnvelope, api, get, getPaged, patch, post, postDownload } from "./client";
import { toApiStatus } from "./status-param";
import { localDayBound } from "@/lib/utils/date";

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
  courier?: string | null;
  courierLabel?: string | null;
  trackingUrl?: string | null;
  agent?: string | null;
  /** Expected delivery date set by the admin; the app shows it to the customer. */
  expectedDeliveryAt?: string | null;
  zone?: string | null;
  /** Placed from admin Test Mode: never shipped, left out of revenue. */
  isTest?: boolean;
  /** Paid with Razorpay test keys (no real money). */
  testGateway?: boolean;
  /** DB payment status: pending | authorized | paid | failed | refunded | cancelled. */
  paymentStatus?: string | null;
  /** "bulk" = placed through the bulk-order flow (tier discount, online payment only). */
  orderType?: AdminOrderType;
  /** Bulk pricing snapshot; null for regular orders. */
  bulk?: AdminOrderBulkInfo | null;
  /** Line items (the list endpoint returns them too). */
  items?: AdminOrderItemLine[];
}

export type AdminOrderType = "regular" | "bulk";

export interface AdminOrderBulkInfo {
  qty: number;
  /** Min qty of the tier that applied. */
  tierMinQty: number | null;
  discountPct: number;
  unitPriceBefore: number;
  unitPriceAfter: number;
  gstin?: string | null;
  businessName?: string | null;
  chargeableWeightKg?: number | null;
}

export interface AdminOrderRefund {
  id: string;
  amount: number;
  method: "razorpay" | "manual" | "wallet" | null;
  status: "pending" | "processed" | "failed";
  reason: string | null;
  failureReason: string | null;
  providerRefundId: string | null;
  /** Bank reference (RRN / ARN) from Razorpay once processed, when known. */
  bankReference?: string | null;
  createdAt: string;
  processedAt: string | null;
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

export interface AdminOrderShipment {
  shiprocketOrderId: string | null;
  shipmentId: string | null;
  labelUrl: string | null;
  pickupScheduledAt: string | null;
  cancelledAt: string | null;
  lastSyncedAt: string | null;
  /** Last Shiprocket error for this order, if the automatic booking failed. */
  error: string | null;
}

export interface AdminOrderDetail extends AdminOrderListRow {
  items: AdminOrderItemLine[];
  timeline: AdminOrderTimelineStep[];
  internalNote?: string | null;
  shipment?: AdminOrderShipment | null;
  /** False until the order is confirmed AND paid, and for cancelled orders. */
  invoiceAvailable?: boolean;
  /** Why the invoice is locked; null when `invoiceAvailable`. */
  invoiceUnavailableReason?: "CANCELLED" | "NOT_CONFIRMED" | "PAYMENT_PENDING" | null;
  invoiceNumber?: string | null;
  /** Every refund on the order (cancellation and returns), newest first. */
  refunds?: AdminOrderRefund[];
  /** A cancellation refund failed at Razorpay and can be sent again. */
  canRetryRefund?: boolean;
  /** Latest return on the order. Its pickup AWB is separate from `awb` (the delivery). */
  returnRequest?: {
    id: string;
    status: string;
    statusLabel: string;
    reason: string;
    requestedAt: string;
    pickup: { awb: string; courierLabel: string | null; trackingUrl: string | null } | null;
  } | null;
}

export interface OrdersListArgs {
  status?: AdminOrderStatus | "All";
  search?: string;
  dateFrom?: string;
  dateTo?: string;
  paymentMethod?: AdminPaymentMethod | "All";
  city?: string;
  /** Omit (or "All") for every order. */
  type?: AdminOrderType | "All";
  page?: number;
  limit?: number;
  sort?: string;
}

/** The filters as the API validates them (orders.validation.js). */
function toApiOrderFilters(args: Omit<OrdersListArgs, "page" | "limit" | "sort">) {
  const filters = {
    // ADMIN_ORDER_STATUSES | "All" (Title Case)
    status: toApiStatus(args.status),
    search: args.search?.trim() || undefined,
    dateFrom: localDayBound(args.dateFrom, false),
    dateTo: localDayBound(args.dateTo, true),
    paymentMethod: args.paymentMethod && args.paymentMethod !== "All" ? args.paymentMethod : undefined,
    city: args.city?.trim() || undefined,
    type: args.type && args.type !== "All" ? args.type : undefined,
  };
  return Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== undefined));
}

export function useAdminOrders(args: OrdersListArgs) {
  return useQuery({
    queryKey: ["admin", "orders", args],
    queryFn: () =>
      getPaged<AdminOrderListRow[]>("/admin/orders", {
        params: { ...toApiOrderFilters(args), page: args.page, limit: args.limit, sort: args.sort },
      }),
    placeholderData: keepPreviousData,
  });
}

export function useAdminOrderCounts() {
  return useQuery({
    queryKey: ["admin", "orders", "counts"],
    queryFn: () =>
      // `bulk` = number of bulk orders (all statuses).
      get<Record<AdminOrderStatus | "All", number> & { bulk?: number }>("/admin/orders/counts"),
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
  courier?: string;
  agent?: string;
  note?: string;
  /** Expected delivery date, YYYY-MM-DD. */
  eta?: string;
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
      // A paid online order is refunded in full via Razorpay; `refund` is null otherwise.
      post<{ order: AdminOrderDetail; refund: { id: string; amount: number; status: string } | null }>(
        `/admin/orders/${id}/cancel`,
        input,
      ),
    onSuccess: (data) => {
      qc.setQueryData(["admin", "orders", id], data.order);
      qc.invalidateQueries({ queryKey: ["admin", "orders"] });
    },
  });
}

/** Send a cancelled order's refund again after Razorpay rejected it. */
export function useRetryOrderRefund(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => post<AdminOrderDetail>(`/admin/orders/${id}/retry-refund`),
    onSuccess: (data) => {
      qc.setQueryData(["admin", "orders", id], data);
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
  await postDownload("/admin/orders/export", toApiOrderFilters(filters), filename);
}
export type { ApiEnvelope };

// ---------------------------------------------------------------------------
// Invoice
// ---------------------------------------------------------------------------

/** Error bodies come back as Blobs when responseType is blob; read the message. */
async function blobErrorMessage(err: unknown, fallback: string): Promise<string> {
  const data = (err as { response?: { data?: unknown } })?.response?.data;
  if (data instanceof Blob) {
    try {
      const parsed = JSON.parse(await data.text());
      return parsed?.error?.message ?? fallback;
    } catch {
      return fallback;
    }
  }
  return (err as Error)?.message || fallback;
}

async function fetchInvoice(id: string, path: string): Promise<Blob> {
  try {
    const resp = await api().get(`/admin/orders/${encodeURIComponent(id)}${path}`, {
      responseType: "blob",
      timeout: 60_000,
    });
    return resp.data as Blob;
  } catch (err) {
    throw new Error(await blobErrorMessage(err, "Could not load the invoice"));
  }
}

/** Download the tax invoice PDF. */
export async function downloadOrderInvoice(id: string, invoiceNumber?: string | null) {
  const blob = await fetchInvoice(id, "/invoice");
  const url = URL.createObjectURL(new Blob([blob], { type: "application/pdf" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${(invoiceNumber ?? `invoice-${id}`).replace(/\//g, "-")}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/**
 * Open the HTML invoice in a new tab (print / save as PDF from there).
 * The tab is opened synchronously so popup blockers treat it as user-initiated.
 */
export async function previewOrderInvoice(id: string) {
  const tab = window.open("", "_blank");
  try {
    const blob = await fetchInvoice(id, "/invoice/preview");
    const url = URL.createObjectURL(new Blob([blob], { type: "text/html" }));
    if (tab) tab.location.href = url;
    else window.location.href = url;
  } catch (err) {
    tab?.close();
    throw err;
  }
}

export interface EmailInvoiceInput {
  /** Omit to send to the customer's account email. */
  to?: string;
  message?: string;
}

export function useEmailOrderInvoice(id: string) {
  return useMutation({
    mutationFn: (input: EmailInvoiceInput) =>
      post<{ sent: boolean; to: string; invoiceNumber: string }>(
        `/admin/orders/${encodeURIComponent(id)}/invoice/email`,
        input,
      ),
  });
}

export type ShipmentAction = "create" | "pickup" | "label";

/** Book / schedule pickup / fetch the label on Shiprocket for one order. */
export function useOrderShipmentAction(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (action: ShipmentAction) =>
      post<{ order: AdminOrderDetail; labelUrl: string | null }>(
        `/admin/orders/${encodeURIComponent(id)}/shipment`,
        { action },
        { timeout: 60_000 },
      ),
    onSuccess: (res) => {
      qc.setQueryData(["admin", "orders", id], res.order);
      qc.invalidateQueries({ queryKey: ["admin", "orders"] });
    },
  });
}
