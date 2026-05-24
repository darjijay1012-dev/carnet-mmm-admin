"use client";

import { useState, useMemo } from "react";
import { Star, ThumbsUp, ThumbsDown, Flag, AlertCircle } from "lucide-react";
import { StatusChip } from "@/components/shared/status-chip";
import { formatDate } from "@/lib/utils/date";
import { mockReviews } from "@/lib/mock/reviews";

type StatusFilter = "All" | "Pending" | "Approved" | "Rejected" | "Flagged";
type RatingFilter = "All" | "5" | "4" | "3" | "2" | "1";

function StarRating({ rating, size = 14 }: { rating: number; size?: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 2 }}>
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

export default function ReviewsPage() {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");
  const [ratingFilter, setRatingFilter] = useState<RatingFilter>("All");

  const avgRating = (mockReviews.reduce((s, r) => s + r.rating, 0) / mockReviews.length).toFixed(1);
  const pendingCount = mockReviews.filter((r) => r.status === "Pending").length;
  const lowRatingCount = mockReviews.filter((r) => r.rating <= 2).length;

  const filtered = useMemo(() => {
    let list = mockReviews;
    if (statusFilter !== "All") list = list.filter((r) => r.status === statusFilter);
    if (ratingFilter !== "All") list = list.filter((r) => r.rating === Number(ratingFilter));
    return list;
  }, [statusFilter, ratingFilter]);

  const kpiCards = [
    { label: "Total Reviews", value: "847", trend: "+34 this week", tcolor: "#2D9B4E", icon: Star },
    { label: "Pending Approval", value: String(pendingCount), trend: "Review now", tcolor: "#F59E0B", icon: AlertCircle },
    { label: "1-2 ★ (Attention)", value: String(lowRatingCount), trend: "Needs response", tcolor: "#E63946", icon: AlertCircle },
  ];

  return (
    <div>
      {/* KPI Cards */}
      <div className="grid grid-cols-4 gap-4 mb-5">
        {/* Card 1: Special Average Rating */}
        <div className="bg-surface rounded-card shadow-card p-5 flex items-center gap-4">
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <p style={{ fontSize: 12, color: "#4F5369" }}>Average Rating</p>
            <div style={{ display: "flex", alignItems: "baseline", gap: 4 }}>
              <span style={{ fontSize: 32, fontWeight: 600, lineHeight: 1, color: "#1A1A2E" }}>{avgRating}</span>
              <span style={{ fontSize: 13, color: "#9298A8" }}>/ 5</span>
            </div>
            <StarRating rating={Math.round(Number(avgRating))} size={14} />
          </div>
        </div>

        {/* Cards 2-4: Horizontal with icon */}
        {kpiCards.map(({ label, value, trend, tcolor, icon: Icon }) => (
          <div key={label} className="bg-surface rounded-card shadow-card p-5">
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  background: `${tcolor}18`,
                  color: tcolor,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <Icon style={{ width: 22, height: 22, strokeWidth: 1.8 }} />
              </div>
              <div style={{ flex: 1 }}>
                <p style={{ fontSize: 12, color: "#4F5369" }}>{label}</p>
                <p style={{ fontSize: 26, fontWeight: 600, lineHeight: 1.1, marginTop: 2, color: "#1A1A2E" }}>{value}</p>
                <p style={{ fontSize: 11.5, color: tcolor, marginTop: 4 }}>{trend}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Filter bar in card */}
      <div className="bg-surface rounded-card shadow-card p-3 mb-4 flex items-center gap-3">
        {/* Status pill tabs */}
        <div className="flex gap-1.5 flex-1">
          {(["All", "Pending", "Approved", "Rejected", "Flagged"] as StatusFilter[]).map((s) => {
            const active = statusFilter === s;
            return (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                style={{
                  padding: "7px 14px",
                  borderRadius: 100,
                  background: active ? "#1C2951" : "#fff",
                  border: active ? "none" : "1px solid #E8E9ED",
                  color: active ? "#fff" : "#1A1A2E",
                  fontSize: 12,
                  fontWeight: 500,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                {s}
              </button>
            );
          })}
        </div>
        <select
          value={ratingFilter}
          onChange={(e) => setRatingFilter(e.target.value as RatingFilter)}
          className="bg-surface border border-divider rounded-input h-9 px-3 text-sm text-text-primary focus:outline-none focus:border-primary font-normal"
        >
          <option value="All">All Ratings</option>
          <option value="5">★★★★★ 5 stars</option>
          <option value="4">★★★★☆ 4 stars</option>
          <option value="3">★★★☆☆ 3 stars</option>
          <option value="2">★★☆☆☆ 2 stars</option>
          <option value="1">★☆☆☆☆ 1 star</option>
        </select>
      </div>

      {/* Review Cards */}
      <div className="grid grid-cols-1 gap-4">
        {filtered.map((review) => (
          <div key={review.id} className="bg-surface rounded-card shadow-card p-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center text-xs font-semibold flex-shrink-0">
                    {review.customerName.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-text-primary text-sm font-semibold">{review.customerName}</p>
                      {review.verifiedPurchase && (
                        <span className="bg-success-surface text-success text-[10px] font-medium px-2 py-0.5 rounded-pill">
                          Verified
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <StarRating rating={review.rating} />
                      <span className="text-text-tertiary text-xs">{formatDate(review.date)}</span>
                    </div>
                  </div>
                </div>

                <p className="text-primary text-xs font-medium mb-1">{review.productName}</p>
                <p className="text-text-primary text-sm leading-relaxed">{review.comment}</p>
                <p className="text-text-tertiary text-xs mt-2">Order: {review.orderId}</p>
              </div>

              <div className="flex flex-col items-end gap-3">
                <StatusChip status={review.status} />
                {review.status === "Pending" && (
                  <div className="flex items-center gap-2">
                    <button className="bg-success/10 text-success font-medium text-xs rounded-button h-8 px-3 hover:bg-success/20 transition-colors flex items-center gap-1">
                      <ThumbsUp className="w-3.5 h-3.5" />
                      Approve
                    </button>
                    <button className="bg-error/10 text-error font-medium text-xs rounded-button h-8 px-3 hover:bg-error/20 transition-colors flex items-center gap-1">
                      <ThumbsDown className="w-3.5 h-3.5" />
                      Reject
                    </button>
                    <button className="border border-divider text-text-secondary font-medium text-xs rounded-button h-8 px-3 hover:bg-surface-variant transition-colors flex items-center gap-1">
                      <Flag className="w-3.5 h-3.5" />
                      Flag
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="bg-surface rounded-card shadow-card p-12 flex flex-col items-center">
            <Star className="w-10 h-10 text-text-tertiary mb-3" />
            <p className="text-text-secondary text-base font-medium">No reviews found</p>
            <p className="text-text-tertiary text-sm mt-1">Try adjusting your filters</p>
          </div>
        )}
      </div>
    </div>
  );
}
