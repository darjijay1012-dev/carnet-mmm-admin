import { Coupon } from "@/lib/types/coupon";

export const mockCoupons: Coupon[] = [
  { id: "CPN001", code: "BACK2SCHOOL", discountType: "percentage", discountValue: 30, minOrderValue: 500, maxDiscount: 200, usageLimit: 100, usageCount: 47, expiry: "2026-05-31", active: true, scope: "categories", categories: ["School Stationery"] },
  { id: "CPN002", code: "WELCOME10", discountType: "percentage", discountValue: 10, minOrderValue: 200, maxDiscount: 100, usageLimit: 500, usageCount: 213, expiry: "2026-12-31", active: true, scope: "all" },
  { id: "CPN003", code: "GODHRA50", discountType: "flat", discountValue: 50, minOrderValue: 400, usageLimit: 50, usageCount: 18, expiry: "2026-06-15", active: true, scope: "all" },
  { id: "CPN004", code: "BULK20", discountType: "percentage", discountValue: 20, minOrderValue: 1000, maxDiscount: 500, usageLimit: 200, usageCount: 89, expiry: "2026-07-31", active: true, scope: "all" },
  { id: "CPN005", code: "FIRSTORDER", discountType: "flat", discountValue: 75, minOrderValue: 300, usageLimit: 1000, usageCount: 342, expiry: "2026-12-31", active: true, scope: "all" },
  { id: "CPN006", code: "SCHOOL15", discountType: "percentage", discountValue: 15, minOrderValue: 250, maxDiscount: 150, usageLimit: 300, usageCount: 127, expiry: "2026-06-30", active: true, scope: "categories", categories: ["School Stationery", "Art & Craft"] },
  { id: "CPN007", code: "ARTCRAFT25", discountType: "percentage", discountValue: 25, minOrderValue: 350, maxDiscount: 200, usageLimit: 100, usageCount: 100, expiry: "2026-05-15", active: false, scope: "categories", categories: ["Art & Craft"] },
  { id: "CPN008", code: "PAPERFLAT", discountType: "flat", discountValue: 100, minOrderValue: 800, usageLimit: 75, usageCount: 34, expiry: "2026-08-31", active: true, scope: "categories", categories: ["Paper Products"] },
];
