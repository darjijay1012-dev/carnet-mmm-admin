import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { getPaged, postDownload } from "./client";
import { toApiStatusOrDrop, toApiStatus } from "./status-param";

export type PaymentStatus = "captured" | "authorized" | "failed" | "refunded" | "pending";

export interface AdminPaymentRow {
  id: string;
  orderId: string;
  orderNumber: string;
  customer: string;
  method: "UPI" | "Card" | "COD" | "Wallet" | "Netbanking";
  amount: number;
  status: PaymentStatus;
  razorpayPaymentId?: string | null;
  razorpayOrderId?: string | null;
  capturedAt?: string | null;
  refundedAmount?: number;
}

export interface PaymentsListArgs {
  status?: PaymentStatus | "all";
  method?: AdminPaymentRow["method"] | "all";
  dateFrom?: string;
  dateTo?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export function useAdminPayments(args: PaymentsListArgs) {
  return useQuery({
    queryKey: ["admin", "payments", args],
    queryFn: () =>
      getPaged<AdminPaymentRow[]>("/admin/payments", {
        // payments.validation.js enum: All | Captured | Pending | Failed |
        // Refunded. The UI also offers "authorized", which has no member.
        params: {
          ...args,
          status: toApiStatusOrDrop(args.status, ["authorized"]),
          method: toApiStatus(args.method),
        },
      }),
    placeholderData: keepPreviousData,
  });
}

export async function exportPayments(
  filters: Omit<PaymentsListArgs, "page" | "limit">,
) {
  const filename = `payments-${Date.now()}.csv`;
  await postDownload("/admin/payments/export", filters, filename);
}
