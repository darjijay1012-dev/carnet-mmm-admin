import type { AdminOrderListRow, AdminOrderStatus } from "@/lib/api/orders";

interface OrderLike {
  status: AdminOrderListRow["status"] | string;
  paymentMethod?: AdminOrderListRow["paymentMethod"] | string | null;
  paymentStatus?: AdminOrderListRow["paymentStatus"] | string | null;
}

/**
 * The status label shown for an order (display only — filters and the status
 * modal keep using `status`).
 *
 * The backend maps `pending_payment` to "Placed", so an online order the
 * customer hasn't paid for yet would look like a real new order. Show
 * "Awaiting payment" for it instead.
 */
export function orderStatusLabel(o: OrderLike): string {
  if (o.status === "Placed" && o.paymentMethod !== "COD" && o.paymentStatus === "pending") {
    return "Awaiting payment";
  }
  return o.status;
}

/** What the API calls a status, and what a shop owner calls it. */
const WORDS: Record<string, string> = {
  Placed: "New",
  "Awaiting payment": "Not paid yet",
  Dispatched: "Sent",
  "Out for Delivery": "Out for delivery",
  "Return Requested": "Return",
  // Payments
  Captured: "Paid",
  Refunded: "Paid back",
  Rejected: "Said no",
  "Processed by Razorpay": "Sent to the bank",
  // Returns
  "Pickup Scheduled": "Pickup booked",
  "Picked Up": "Picked up",
  "Item Received": "Item is back",
  "Refund Initiated": "Refund on the way",
  // Reviews
  Flagged: "Look at later",
};

export const statusWords = (status: string): string => WORDS[status] ?? status;

export interface NextStep {
  to: AdminOrderStatus;
  /** On the button: what pressing it does. */
  button: string;
  /** What to do before pressing it. */
  hint: string;
  /** Needs an answer first (courier, "are you sure?"), so it opens a small form. */
  asks: boolean;
}

/** The one thing to do next with an order; null when there is nothing. */
export function nextOrderStep(o: OrderLike): NextStep | null {
  switch (orderStatusLabel(o)) {
    case "Placed":
      return { to: "Confirmed", button: "Confirm order", hint: "Check that you have these items, then confirm.", asks: false };
    case "Confirmed":
      return { to: "Packed", button: "Mark as packed", hint: "Pack these items, then press the button.", asks: false };
    case "Packed":
      return { to: "Dispatched", button: "Mark as sent", hint: "Give the parcel to the courier or your delivery person.", asks: true };
    case "Dispatched":
    case "Out for Delivery":
      return { to: "Delivered", button: "Mark as delivered", hint: "When the customer has the parcel, press the button.", asks: true };
    default:
      return null;
  }
}
