import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { del, get, patch, post } from "./client";

/**
 * Where the storefront shows the banner. These are the placements the app and
 * site actually read — the backend stores this value verbatim, so the strings
 * must match `BANNER_PLACEMENTS` in the backend's offer.model.js.
 */
export type BannerPlacement =
  | "home_hero"
  | "home_promo"
  | "offers"
  | "category_feature";

export interface AdminBanner {
  id: string;
  title: string;
  subtitle?: string | null;
  tag?: string | null;
  imageUrl: string;
  ctaText?: string | null;
  ctaUrl?: string | null;
  placement: BannerPlacement;
  theme?: string | null;
  active: boolean;
  /** Shown only while no campaign banner is live in the same placement. */
  isDefault?: boolean;
  sortOrder: number;
  startsAt?: string | null;
  expiresAt?: string | null;
}

export interface BannerDraft {
  title: string;
  subtitle?: string | null;
  /** Optional — without one the app draws a text hero over its own artwork. */
  imageUrl?: string | null;
  ctaText?: string | null;
  ctaUrl?: string | null;
  placement: BannerPlacement;
  active?: boolean;
  isDefault?: boolean;
  startsAt?: string | null;
  expiresAt?: string | null;
}

export function useAdminBanners() {
  return useQuery({
    queryKey: ["admin", "banners"],
    queryFn: () => get<AdminBanner[]>("/admin/banners"),
  });
}

export function useCreateBanner() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (draft: BannerDraft) =>
      post<AdminBanner>("/admin/banners", draft),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "banners"] }),
  });
}

/** Banner update uses PATCH per backend reality (guide said PUT — wrong). */
export function useUpdateBanner(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patchBody: Partial<BannerDraft>) =>
      patch<AdminBanner>(`/admin/banners/${id}`, patchBody),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "banners"] }),
  });
}

export function useDeleteBanner() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      del<{ deleted: boolean }>(`/admin/banners/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "banners"] }),
  });
}

/**
 * Reorder: PATCH with `{ order }` (banners.validation.js → reorderSchema). It
 * used to send `{ ids }`, which failed with "Required", so the order never saved.
 */
export function useReorderBanners() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (orderedIds: string[]) =>
      patch<unknown>("/admin/banners/reorder", { order: orderedIds }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "banners"] }),
  });
}
