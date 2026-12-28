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

/**
 * How it is shown at the top of the home page. `picture`: artwork, as a card
 * under the search box. `header`: the whole top in one colour, with a heading,
 * a button and a cut-out picture. The first live banner decides which.
 */
export type BannerLayout = "picture" | "header";

/** The colours of a header, and how its picture stands in it. */
export interface HeaderLook {
  background: string;
  shape: string;
  /** null = no star. */
  star: string | null;
  /** null = dark or white by itself. */
  button: string | null;
  picture: "cutout" | "photo";
}

export interface AdminBanner {
  id: string;
  title: string;
  subtitle?: string | null;
  tag?: string | null;
  imageUrl: string | null;
  ctaText?: string | null;
  ctaUrl?: string | null;
  placement: BannerPlacement;
  theme?: string | null;
  /** Not sent by a backend from before headers existed. */
  layout?: BannerLayout;
  look?: HeaderLook | null;
  /** At the top of the app's home page at this moment. */
  showing?: boolean;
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
  layout?: BannerLayout;
  look?: HeaderLook | null;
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

/**
 * Puts one at the top of the home page now: a certain banner, or whichever of
 * a layout there is (`banner` is null when there is none yet). `switchedOff`
 * names the ones that stood in its way.
 */
export function useShowBanner() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (which: { id: string } | { layout: BannerLayout }) =>
      post<{ banner: AdminBanner | null; switchedOff: string[] }>("/admin/banners/use", which),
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
