import { PaymentMethod, PaymentStatus } from "@/lib/types/common";

export interface Payment {
  id: string;
  orderId: string;
  customer: string;
  amount: number;
  method: PaymentMethod;
  gatewayId?: string;
  status: PaymentStatus;
  date: string;
}

export const mockPayments: Payment[] = [
  { id: "TXN001", orderId: "HH-028491", customer: "Salim Husain", amount: 330, method: "UPI", gatewayId: "pay_OiD3bG2kNP", status: "Captured", date: "2026-05-17T10:31:00" },
  { id: "TXN002", orderId: "HH-028490", customer: "Priya Shah", amount: 125, method: "COD", status: "Pending", date: "2026-05-18T09:15:00" },
  { id: "TXN003", orderId: "HH-028489", customer: "Rajan Patel", amount: 1433, method: "Card", gatewayId: "pay_Pj8RkT4mNW", status: "Captured", date: "2026-05-19T14:01:00" },
  { id: "TXN004", orderId: "HH-028488", customer: "Zainab Merchant", amount: 328.2, method: "UPI", gatewayId: "pay_Qk9SlU5nOX", status: "Captured", date: "2026-05-19T11:31:00" },
  { id: "TXN005", orderId: "HH-028487", customer: "Amit Solanki", amount: 396, method: "COD", status: "Pending", date: "2026-05-20T08:45:00" },
  { id: "TXN006", orderId: "HH-028486", customer: "Fatema Khatri", amount: 509, method: "UPI", gatewayId: "pay_Rl0TmV6oQY", status: "Captured", date: "2026-05-21T07:21:00" },
  { id: "TXN007", orderId: "HH-028485", customer: "Nirav Desai", amount: 1405.5, method: "Card", gatewayId: "pay_Sm1UnW7pRZ", status: "Captured", date: "2026-05-16T13:01:00" },
  { id: "TXN008", orderId: "HH-028484", customer: "Muskan Joshi", amount: 215, method: "COD", status: "Refunded", date: "2026-05-15T16:30:00" },
  { id: "TXN009", orderId: "HH-028483", customer: "Salim Husain", amount: 450, method: "UPI", gatewayId: "pay_Tn2VoX8qSA", status: "Captured", date: "2026-05-14T10:01:00" },
  { id: "TXN010", orderId: "HH-028482", customer: "Rajan Patel", amount: 581.1, method: "Card", gatewayId: "pay_Uo3WpY9rTB", status: "Captured", date: "2026-05-20T15:01:00" },
  { id: "TXN011", orderId: "HH-028481", customer: "Zainab Merchant", amount: 864, method: "Wallet", gatewayId: "pay_Vp4XqZ0sTc", status: "Captured", date: "2026-05-21T06:11:00" },
  { id: "TXN012", orderId: "HH-028480", customer: "Amit Solanki", amount: 1345.5, method: "UPI", gatewayId: "pay_Wq5YrA1uUd", status: "Captured", date: "2026-05-13T09:01:00" },
  { id: "TXN013", orderId: "HH-028479", customer: "Nirav Desai", amount: 379, method: "COD", status: "Refunded", date: "2026-05-12T11:00:00" },
  { id: "TXN014", orderId: "HH-028478", customer: "Muskan Joshi", amount: 235, method: "UPI", gatewayId: "pay_Xr6ZsB2vVe", status: "Captured", date: "2026-05-21T05:31:00" },
  { id: "TXN015", orderId: "HH-028477", customer: "Priya Shah", amount: 1155.3, method: "Card", gatewayId: "pay_Ys7AtC3wWf", status: "Captured", date: "2026-05-20T12:01:00" },
  { id: "TXN016", orderId: "HH-028476", customer: "Karim Shaikh", amount: 540, method: "UPI", gatewayId: "pay_Zt8BuD4xXg", status: "Failed", date: "2026-05-19T18:00:00" },
  { id: "TXN017", orderId: "HH-028475", customer: "Hina Pathan", amount: 299, method: "COD", status: "Captured", date: "2026-05-18T14:00:00" },
  { id: "TXN018", orderId: "HH-028474", customer: "Bhavesh Trivedi", amount: 2499, method: "Card", gatewayId: "pay_Au9CvE5yYh", status: "Captured", date: "2026-05-17T16:30:00" },
  { id: "TXN019", orderId: "HH-028473", customer: "Deepa Verma", amount: 149, method: "Wallet", gatewayId: "pay_Bv0DwF6zZi", status: "Captured", date: "2026-05-16T11:00:00" },
  { id: "TXN020", orderId: "HH-028472", customer: "Sameer Ansari", amount: 895, method: "UPI", gatewayId: "pay_Cw1ExG7aAj", status: "Captured", date: "2026-05-15T09:45:00" },
];

export const paymentMethodBreakdown = [
  { name: "UPI", value: 48, amount: 59904, color: "#E8A020" },
  { name: "COD", value: 31, amount: 38688, color: "#1C2951" },
  { name: "Card", value: 14, amount: 17472, color: "#C47E10" },
  { name: "Wallet", value: 7, amount: 8736, color: "#2D4070" },
];
