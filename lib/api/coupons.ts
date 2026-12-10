import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { del, get, patch, post } from "./client";

export type CouponType = "percentage" | "flat" | "freeship";
export type CouponStatus = "active" | "inactive" | "expired" | "scheduled";

export interface AdminCoupon {
  id: string;
  code: string;
  title: string;
  description?: string;
  type: CouponType;
  value: number;
  minOrderValue?: number | null;
  maxDiscount?: number | null;
  usageLimit?: number | null;
  perUserLimit?: number | null;
  usedCount: number;
  startsAt?: string | null;
  expiresAt?: string | null;
  active: boolean;
  status: CouponStatus;
  /** When the nightly cleanup deletes this coupon; set only once it has expired. */
  purgesAt?: string | null;
  applicableCategories?: string[];
  applicableProducts?: string[];
}

export interface CouponDraft {
  code: string;
  title: string;
  description?: string;
  type: CouponType;
  value: number;
  minOrderValue?: number;
  maxDiscount?: number | null;
  usageLimit?: number | null;
  perUserLimit?: number;
  startsAt?: string;
  expiresAt?: string;
  active?: boolean;
  applicableCategories?: string[];
  applicableProducts?: string[];
}

export function useAdminCoupons() {
  return useQuery({
    queryKey: ["admin", "coupons"],
    // The page filters by status client-side, so fetch the backend's maximum
    // page (100) rather than the default 20, which silently hid older coupons.
    queryFn: () => get<AdminCoupon[]>("/admin/coupons", { params: { limit: 100 } }),
  });
}

export function useCreateCoupon() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (draft: CouponDraft) => post<AdminCoupon>("/admin/coupons", draft),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "coupons"] }),
  });
}

export function useUpdateCoupon(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patchBody: Partial<CouponDraft>) =>
      patch<AdminCoupon>(`/admin/coupons/${id}`, patchBody),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "coupons"] }),
  });
}

export function useDeleteCoupon() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => del<{ deleted: boolean }>(`/admin/coupons/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "coupons"] }),
  });
}

/** Toggle uses PATCH per backend reality (guide said PUT — wrong). */
export function useToggleCoupon() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: string; active: boolean }) =>
      patch<AdminCoupon>(`/admin/coupons/${input.id}/toggle`, {
        active: input.active,
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "coupons"] }),
  });
}
