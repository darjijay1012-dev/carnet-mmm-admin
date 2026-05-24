export type OrderStatus =
  | "Placed"
  | "Confirmed"
  | "Packed"
  | "Dispatched"
  | "Out for Delivery"
  | "Delivered"
  | "Cancelled"
  | "Return Requested";

export type PaymentMethod = "UPI" | "Card" | "COD" | "Wallet";

export type PaymentStatus = "Captured" | "Pending" | "Failed" | "Refunded";
