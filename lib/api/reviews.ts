import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { getPaged, patch } from "./client";
import { toApiStatus } from "./status-param";

export type ReviewStatus = "pending" | "approved" | "rejected" | "flagged";

export interface AdminReview {
  id: string;
  productId: string;
  productName: string;
  productImageUrl?: string | null;
  rating: number;
  title?: string | null;
  body?: string | null;
  authorName: string;
  authorPhone?: string | null;
  verifiedBuyer: boolean;
  status: ReviewStatus;
  createdAt: string;
}

/** What the backend sends (reviews.service.js → toAdminReview). */
interface RawReview {
  id: string;
  productId?: string;
  productName?: string;
  productImage?: string | null;
  productImageUrl?: string | null;
  rating?: number;
  title?: string | null;
  comment?: string | null;
  body?: string | null;
  customerName?: string | null;
  authorName?: string | null;
  verifiedPurchase?: boolean;
  verifiedBuyer?: boolean;
  status?: string;
  date?: string;
  createdAt?: string;
}

/**
 * The page was written against different field names than the backend sends
 * (`customerName`/`comment`/`date`, Title Case status), so it crashed on the
 * first review (`authorName.split`) and Approve/Reject/Flag never hid.
 * Normalise here so either shape renders.
 */
function toReview(r: RawReview): AdminReview {
  return {
    id: r.id,
    productId: r.productId ?? "",
    productName: r.productName ?? "",
    productImageUrl: r.productImageUrl ?? r.productImage ?? null,
    rating: Number(r.rating ?? 0),
    title: r.title ?? null,
    body: r.body ?? r.comment ?? null,
    authorName: r.authorName ?? r.customerName ?? "Customer",
    verifiedBuyer: Boolean(r.verifiedBuyer ?? r.verifiedPurchase),
    status: (String(r.status ?? "pending").toLowerCase() as ReviewStatus) || "pending",
    createdAt: r.createdAt ?? r.date ?? "",
  };
}

export interface ReviewsListArgs {
  status?: ReviewStatus | "all";
  rating?: number;
  search?: string;
  page?: number;
  limit?: number;
}

export function useAdminReviews(args: ReviewsListArgs) {
  return useQuery({
    queryKey: ["admin", "reviews", args],
    queryFn: async () => {
      const env = await getPaged<RawReview[]>("/admin/reviews", {
        // reviews.validation.js enum: All | Pending | Approved | Rejected | Flagged
        params: { ...args, status: toApiStatus(args.status) },
      });
      return { ...env, data: (env.data ?? []).map(toReview) };
    },
    placeholderData: keepPreviousData,
  });
}

export function useApproveReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      patch<RawReview>(`/admin/reviews/${id}/approve`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "reviews"] }),
  });
}

export function useRejectReview() {
  const qc = useQueryClient();
  return useMutation({
    // The backend requires a reason; the page has no field for one yet.
    mutationFn: (input: string | { id: string; reason?: string }) => {
      const { id, reason } = typeof input === "string" ? { id: input, reason: undefined } : input;
      return patch<RawReview>(`/admin/reviews/${id}/reject`, { reason: reason?.trim() || "Rejected by admin" });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "reviews"] }),
  });
}

/** Flag uses PATCH per backend reality (guide said PUT — wrong). */
export function useFlagReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: string; reason?: string }) =>
      patch<RawReview>(`/admin/reviews/${input.id}/flag`, {
        reason: input.reason?.trim() || "Flagged by admin for review",
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "reviews"] }),
  });
}
