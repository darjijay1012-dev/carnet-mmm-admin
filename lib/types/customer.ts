export type CustomerStatus = "Active" | "Blocked";

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  totalOrders: number;
  totalSpent: number;
  joinDate: string;
  lastOrderDate: string;
  status: CustomerStatus;
  avatarInitials: string;
}
