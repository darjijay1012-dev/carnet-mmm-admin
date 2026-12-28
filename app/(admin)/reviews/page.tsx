"use client";

import { useState } from "react";
import { Star, ThumbsUp, ThumbsDown, Flag, AlertCircle, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

import { StatusChip } from "@/components/shared/status-chip";
import { EmptyState } from "@/components/shared/empty-state";
import { QueryError } from "@/components/shared/query-error";
import {
  AdminReview,
  ReviewStatus,
  useAdminReviews,
  useApproveReview,
  useFlagReview,
  useRejectReview,
} from "@/lib/api/reviews";
import { formatDate } from "@/lib/utils/date";

type StatusFilter = "all" | ReviewStatus;
type RatingFilter = "all" | "5" | "4" | "3" | "2" | "1";

function StarRating({ rating, size = 14 }: { rating: number; size?: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          style={{
            width: size,
            height: size,
            fill: star <= rating ? "#E8A020" : "#EEEDF0",
            color: star <= rating ? "#E8A020" : "#EEEDF0",
          }}
        />
      ))}
    </div>
  );
}

function statusLabel(s: ReviewStatus) {
  return {
    pending: "Pending",
    approved: "Approved",
    rejected: "Rejected",
    flagged: "Flagged",
  }[s];
}

function ReviewActions({ review }: { review: AdminReview }) {
  const approve = useApproveReview();
  const reject = useRejectReview();
  const flag = useFlagReview();
  const busy = approve.isPending || reject.isPending || flag.isPending;

  const run = async (fn: () => Promise<unknown>, msg: string) => {
    try {
      await fn();
      toast.success(msg);
    } catch (err) {
      toast.error((err as Error).message || "Action failed");
    }
  };

  return (
    <div className="flex items-center gap-2">
      {review.status !== "approved" && (
        <button
          onClick={() => run(() => approve.mutateAsync(review.id), "Review approved")}
          disabled={busy}
          className="bg-success/10 text-success font-medium text-xs rounded-button h-8 px-3 hover:bg-success/20 flex items-center gap-1 disabled:opacity-50"
        >
          <ThumbsUp className="w-3.5 h-3.5" /> Approve
        </button>
      )}
      {review.status !== "rejected" && (
        <button
          onClick={() => run(() => reject.mutateAsync(review.id), "Review rejected")}
          disabled={busy}
          className="bg-error/10 text-error font-medium text-xs rounded-button h-8 px-3 hover:bg-error/20 flex items-center gap-1 disabled:opacity-50"
        >
          <ThumbsDown className="w-3.5 h-3.5" /> Reject
        </button>
      )}
      {review.status !== "flagged" && (
        <button
          onClick={() => run(() => flag.mutateAsync({ id: review.id }), "Review flagged")}
          disabled={busy}
          className="border border-divider text-text-secondary font-medium text-xs rounded-button h-8 px-3 hover:bg-surface-variant flex items-center gap-1 disabled:opacity-50"
        >
          <Flag className="w-3.5 h-3.5" /> Flag
        </button>
      )}
    </div>
  );
}

export default function ReviewsPage() {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [ratingFilter, setRatingFilter] = useState<RatingFilter>("all");
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, error, refetch, isFetching } = useAdminReviews({
    status: statusFilter,
    rating: ratingFilter === "all" ? undefined : Number(ratingFilter),
    page,
    limit: 25,
  });
  const rows = data?.data ?? [];

  return (
    <div>
      <div className="bg-surface rounded-card shadow-card p-3 mb-4 flex items-center gap-3">
        <div className="flex gap-1.5 flex-1 flex-wrap">
          {(
            [
              { v: "all", l: "All" },
              { v: "pending", l: "Pending" },
              { v: "approved", l: "Approved" },
              { v: "rejected", l: "Rejected" },
              { v: "flagged", l: "Flagged" },
            ] as { v: StatusFilter; l: string }[]
          ).map((s) => {
            const active = statusFilter === s.v;
            return (
              <button
                key={s.v}
                onClick={() => {
                  setStatusFilter(s.v);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-pill text-xs font-medium whitespace-nowrap transition-colors ${
                  active ? "bg-primary text-white" : "bg-surface text-text-primary border border-divider"
                }`}
              >
                {s.l}
              </button>
            );
          })}
        </div>
        <select
          value={ratingFilter}
          onChange={(e) => {
            setRatingFilter(e.target.value as RatingFilter);
            setPage(1);
          }}
          className="bg-surface border border-divider rounded-input h-9 px-3 text-sm text-text-primary focus:outline-none focus:border-primary"
        >
          <option value="all">All Ratings</option>
          <option value="5">★★★★★ 5 stars</option>
          <option value="4">★★★★☆ 4 stars</option>
          <option value="3">★★★☆☆ 3 stars</option>
          <option value="2">★★☆☆☆ 2 stars</option>
          <option value="1">★☆☆☆☆ 1 star</option>
        </select>
      </div>

      {isLoading && rows.length === 0 ? (
        <div className="py-16 text-center text-text-tertiary text-sm flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading reviews…
        </div>
      ) : isError && rows.length === 0 ? (
        <div className="bg-surface rounded-card shadow-card">
          <QueryError
            title="Couldn't load reviews"
            detail={(error as Error)?.message}
            onRetry={() => refetch()}
            retrying={isFetching}
          />
        </div>
      ) : rows.length === 0 ? (
        <div className="bg-surface rounded-card shadow-card p-12">
          <EmptyState
            icon={AlertCircle}
            title="No reviews found"
            description="Try adjusting your filters"
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {rows.map((review) => (
            <div key={review.id} className="bg-surface rounded-card shadow-card p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center text-xs font-semibold flex-shrink-0">
                      {review.authorName
                        .split(/\s+/)
                        .map((n) => n[0])
                        .join("")
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-text-primary text-sm font-semibold">{review.authorName}</p>
                        {review.verifiedBuyer && (
                          <span className="bg-success-surface text-success text-[10px] font-medium px-2 py-0.5 rounded-pill">
                            Verified Buyer
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <StarRating rating={review.rating} />
                        {review.createdAt && (
                          <span className="text-text-tertiary text-xs">
                            {formatDate(review.createdAt)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <p className="text-primary text-xs font-medium mb-1">{review.productName}</p>
                  {review.title && (
                    <p className="text-text-primary text-sm font-medium mb-0.5">{review.title}</p>
                  )}
                  {review.body && (
                    <p className="text-text-primary text-sm leading-relaxed">{review.body}</p>
                  )}
                </div>

                <div className="flex flex-col items-end gap-3">
                  <StatusChip status={statusLabel(review.status)} />
                  <ReviewActions review={review} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {data?.meta && (data.meta.totalPages ?? 1) > 1 && (
        <div className="flex items-center justify-between mt-4">
          <span className="text-xs text-text-tertiary">
            Page {data.meta.page ?? 1} of {data.meta.totalPages ?? 1}
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={(data.meta.page ?? 1) <= 1}
              className="px-3 py-1 text-xs rounded-input border border-divider disabled:opacity-40 hover:bg-surface-variant"
            >
              Prev
            </button>
            <button
              onClick={() => setPage((p) => p + 1)}
              disabled={(data.meta.page ?? 1) >= (data.meta.totalPages ?? 1)}
              className="px-3 py-1 text-xs rounded-input border border-divider disabled:opacity-40 hover:bg-surface-variant"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
