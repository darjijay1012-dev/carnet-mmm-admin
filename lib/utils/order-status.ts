import type { AdminOrderListRow } from "@/lib/api/orders";

/**
 * The status label shown for an order (display only — filters and the status
 * modal keep using `status`).
 *
 * The backend maps `pending_payment` to "Placed", so an online order the
 * customer hasn't paid for yet would look like a real new order. Show
 * "Awaiting payment" for it instead.
 */
export function orderStatusLabel(o: {
  status: AdminOrderListRow["status"] | string;
  paymentMethod?: AdminOrderListRow["paymentMethod"] | string | null;
  paymentStatus?: AdminOrderListRow["paymentStatus"] | string | null;
}): string {
  if (o.status === "Placed" && o.paymentMethod !== "COD" && o.paymentStatus === "pending") {
    return "Awaiting payment";
  }
  return o.status;
}
