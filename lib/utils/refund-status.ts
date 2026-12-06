/**
 * Admin wording for a refund's gateway status.
 *
 * "processed" means Razorpay has sent the money back; the customer's bank can
 * take 5–7 working days to credit it, so it is labelled "Processed by
 * Razorpay" rather than "Refunded". The bank reference (RRN / ARN) is what the
 * customer can quote to their bank.
 */
export type RefundStatus = "pending" | "processed" | "failed";
export type RefundMethod = "razorpay" | "manual" | "wallet" | null | undefined;

export function refundStatusLabel(status: RefundStatus | string, method?: RefundMethod): string {
  if (status === "processed") {
    if (method === "manual") return "Processed (manual)";
    if (method === "wallet") return "Processed to wallet";
    return "Processed by Razorpay";
  }
  if (status === "pending") return "Processing";
  if (status === "failed") return "Failed";
  return status;
}

/** Tailwind classes for a small refund status pill. */
export const REFUND_STATUS_STYLE: Record<string, string> = {
  processed: "bg-success-surface text-success",
  pending: "bg-warning-surface text-warning",
  failed: "bg-error-surface text-error",
};
