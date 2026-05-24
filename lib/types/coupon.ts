export type DiscountType = "percentage" | "flat";
export type CouponScope = "all" | "categories" | "products";

export interface Coupon {
  id: string;
  code: string;
  discountType: DiscountType;
  discountValue: number;
  minOrderValue: number;
  maxDiscount?: number;
  usageLimit: number;
  usageCount: number;
  expiry: string;
  active: boolean;
  scope: CouponScope;
  categories?: string[];
}
