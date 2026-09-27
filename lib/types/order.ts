import { OrderStatus, PaymentMethod } from "./common";

export interface OrderItem {
  productId: string;
  name: string;
  variant?: string;
  qty: number;
  unitPrice: number;
  total: number;
  imageUrl: string;
}

export interface TimelineEvent {
  action: string;
  timestamp: string;
  by: string;
}

export interface Order {
  id: string;
  customer: string;
  customerPhone: string;
  customerEmail: string;
  city: string;
  address: string;
  items: OrderItem[];
  itemCount: number;
  total: number;
  deliveryCharge: number;
  discount: number;
  paymentMethod: PaymentMethod;
  razorpayId?: string;
  status: OrderStatus;
  date: string;
  awb?: string;
  courier?: string;
  courierLabel?: string;
  trackingUrl?: string;
  agent?: string;
  zone: string;
  timeline: TimelineEvent[];
  internalNote?: string;
}
