"use client";

import { RotateCcw } from "lucide-react";
import toast from "react-hot-toast";

import { ApiError } from "@/lib/api/client";
import { AdminOrderDetail, useRetryOrderRefund } from "@/lib/api/orders";
import { useCan } from "@/lib/hooks/use-can";
import { formatINR } from "@/lib/utils/currency";
import { formatDate } from "@/lib/utils/date";
import { REFUND_STATUS_STYLE, refundStatusLabel } from "@/lib/utils/refund-status";

/**
 * Every refund on the order — cancellation and returns — with its gateway
 * status. A cancellation refund Razorpay rejected can be sent again from here
 * (the "Refund failed" alert links to this page).
 */
export function RefundsCard({ order, orderKey }: { order: AdminOrderDetail; orderKey: string }) {
  const { can } = useCan();
  const retry = useRetryOrderRefund(orderKey);
  const refunds = order.refunds ?? [];
  if (!refunds.length && !order.canRetryRefund) return null;

  const onRetry = async () => {
    try {
      await retry.mutateAsync();
      toast.success("Refund sent again");
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Could not retry the refund");
    }
  };

  return (
    <div className="bg-surface rounded-card shadow-card p-5">
      <h3 className="text-text-primary font-semibold text-base mb-3 flex items-center gap-2">
        <RotateCcw className="w-4 h-4 text-text-secondary" />
        Refunds
      </h3>
      <div className="space-y-3">
        {refunds.map((r) => (
          <div key={r.id} className="text-sm">
            <div className="flex items-center justify-between">
              <span className="text-text-primary font-medium">{formatINR(r.amount)}</span>
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-pill ${REFUND_STATUS_STYLE[r.status] ?? ""}`}>
                {refundStatusLabel(r.status, r.method)}
              </span>
            </div>
            <p className="text-text-tertiary text-xs mt-0.5">
              {r.method === "manual" ? "Manual (UPI / bank)" : "Razorpay"} · {formatDate(r.createdAt)}
              {r.reason ? ` · ${r.reason}` : ""}
            </p>
            {r.providerRefundId && <p className="text-text-tertiary font-mono text-[11px]">{r.providerRefundId}</p>}
            {r.status === "processed" && r.bankReference && (
              <p className="text-text-secondary text-xs mt-0.5">
                Bank reference (RRN): <span className="font-mono">{r.bankReference}</span>
              </p>
            )}
            {r.status === "processed" && r.method !== "manual" && r.method !== "wallet" && (
              <p className="text-text-tertiary text-[11px] mt-0.5">
                Sent{r.processedAt ? ` ${formatDate(r.processedAt)}` : ""} · reaches the customer&apos;s bank in 5–7 working days
              </p>
            )}
            {r.status === "pending" && (
              <p className="text-text-tertiary text-[11px] mt-0.5">Razorpay is processing it. Status is re-checked automatically.</p>
            )}
            {r.failureReason && <p className="text-error text-xs mt-0.5">{r.failureReason}</p>}
          </div>
        ))}
      </div>
      {order.canRetryRefund && can("orders:write") && (
        <button
          onClick={onRetry}
          disabled={retry.isPending}
          className="mt-4 w-full h-10 rounded-button bg-accent hover:bg-accent-dark text-primary text-sm font-semibold disabled:opacity-50 transition-colors"
        >
          {retry.isPending ? "Sending…" : "Retry refund"}
        </button>
      )}
    </div>
  );
}
