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
    queryFn: () =>
      getPaged<AdminReview[]>("/admin/reviews", {
        // reviews.validation.js enum: All | Pending | Approved | Rejected | Flagged
        params: { ...args, status: toApiStatus(args.status) },
      }),
    placeholderData: keepPreviousData,
  });
}

export function useApproveReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      patch<AdminReview>(`/admin/reviews/${id}/approve`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "reviews"] }),
  });
}

export function useRejectReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      patch<AdminReview>(`/admin/reviews/${id}/reject`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "reviews"] }),
  });
}

/** Flag uses PATCH per backend reality (guide said PUT — wrong). */
export function useFlagReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: string; reason?: string }) =>
      patch<AdminReview>(`/admin/reviews/${input.id}/flag`, {
        reason: input.reason,
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "reviews"] }),
  });
}
