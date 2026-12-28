import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { getPaged, postDownload } from "./client";
import { toApiStatusOrDrop } from "./status-param";
import { localDayBound } from "@/lib/utils/date";

export type PaymentStatus = "captured" | "authorized" | "failed" | "refunded" | "pending";

export type PaymentMethod =
  | "UPI"
  | "Card"
  | "Netbanking"
  | "Wallet"
  | "EMI"
  | "Pay Later"
  | "Online"
  | "COD";

export interface AdminPaymentRow {
  id: string;
  /** Order _id, when the API provides it. */
  orderId: string;
  orderNumber: string;
  customer: string;
  method: PaymentMethod | string;
  amount: number;
  status: PaymentStatus;
  razorpayPaymentId?: string | null;
  razorpayOrderId?: string | null;
  capturedAt?: string | null;
  refundedAmount?: number;
}

/** Shape payments.service.js `toPayment` returns. */
interface RawPayment {
  id: string;
  orderId?: string;
  orderNumber?: string;
  orderRef?: string;
  customer?: string;
  amount?: number;
  method?: string;
  gatewayId?: string | null;
  gatewayOrderId?: string | null;
  razorpayPaymentId?: string | null;
  razorpayOrderId?: string | null;
  status?: string;
  date?: string | null;
  capturedAt?: string | null;
  refundedAmount?: number;
}

const STATUSES: PaymentStatus[] = ["captured", "authorized", "failed", "refunded", "pending"];

function toPaymentRow(r: RawPayment): AdminPaymentRow {
  const status = String(r.status ?? "").toLowerCase() as PaymentStatus;
  return {
    id: r.id,
    orderId: r.orderRef ?? r.orderId ?? "",
    // The API calls the order number `orderId`; newer builds also send `orderNumber`.
    orderNumber: r.orderNumber ?? r.orderId ?? "",
    customer: r.customer && r.customer !== "—" ? r.customer : "—",
    method: r.method ?? "Online",
    amount: Number(r.amount ?? 0),
    status: STATUSES.includes(status) ? status : "pending",
    razorpayPaymentId: r.razorpayPaymentId ?? r.gatewayId ?? null,
    razorpayOrderId: r.razorpayOrderId ?? r.gatewayOrderId ?? null,
    capturedAt: r.capturedAt ?? r.date ?? null,
    refundedAmount: r.refundedAmount,
  };
}

export interface PaymentsListArgs {
  status?: PaymentStatus | "all";
  method?: PaymentMethod | "all";
  /** yyyy-mm-dd, in the admin's local time zone. */
  dateFrom?: string;
  /** yyyy-mm-dd, inclusive. */
  dateTo?: string;
  search?: string;
  page?: number;
  limit?: number;
}

/** The query the API validates (payments.validation.js `listSchema`). */
function toApiFilters(args: PaymentsListArgs) {
  return {
    // Title Case: All | Captured | Pending | Failed | Refunded
    status: toApiStatusOrDrop(args.status, ["authorized"]),
    // Sent exactly as labelled ("UPI", "COD"); "all" means no filter.
    method: args.method && args.method !== "all" ? args.method : undefined,
    search: args.search?.trim() || undefined,
    dateFrom: localDayBound(args.dateFrom, false),
    dateTo: localDayBound(args.dateTo, true),
  };
}

export function useAdminPayments(args: PaymentsListArgs) {
  return useQuery({
    queryKey: ["admin", "payments", args],
    queryFn: async () => {
      const res = await getPaged<RawPayment[]>("/admin/payments", {
        params: { ...toApiFilters(args), page: args.page, limit: args.limit },
      });
      return { ...res, data: (res.data ?? []).map(toPaymentRow) };
    },
    placeholderData: keepPreviousData,
  });
}

export async function exportPayments(filters: Omit<PaymentsListArgs, "page" | "limit">) {
  const body = Object.fromEntries(
    Object.entries(toApiFilters(filters)).filter(([, v]) => v !== undefined),
  );
  await postDownload("/admin/payments/export", body, `payments-${Date.now()}.csv`);
}
