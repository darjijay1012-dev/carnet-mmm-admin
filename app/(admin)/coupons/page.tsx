"use client";

import { useState } from "react";
import { Plus, Copy, BarChart2, Edit, Trash2 } from "lucide-react";
import { CouponModal } from "@/components/features/coupons/coupon-modal";
import { StatusChip } from "@/components/shared/status-chip";
import { formatDate } from "@/lib/utils/date";
import { mockCoupons } from "@/lib/mock/coupons";
import { Coupon } from "@/lib/types/coupon";

type TabFilter = "All" | "Active" | "Paused" | "Expired";

const COUPON_COLORS = [
  "#E8A020",
  "#1C2951",
  "#2D4070",
  "#E8A020",
  "#2D9B4E",
  "#F59E0B",
  "#E8650A",
  "#C47E10",
];

function CouponCard({ coupon, color }: { coupon: Coupon; color: string }) {
  const [active, setActive] = useState(coupon.active);
  const usagePct = Math.round((coupon.usageCount / coupon.usageLimit) * 100);
  const isExpired = new Date(coupon.expiry) < new Date();
  const isExhausted = coupon.usageCount >= coupon.usageLimit;
  const scopeLabel =
    coupon.scope === "all"
      ? "ALL PRODUCTS"
      : (coupon.categories?.join(" · ") ?? "SELECTED").toUpperCase();
  const chipStatus = isExpired ? "Cancelled" : active ? "Active" : "Paused";

  return (
    <div
      style={{
        background: "#fff",
        borderRadius: 16,
        overflow: "hidden",
        boxShadow: "0 1px 4px rgba(0,0,0,0.08)",
        border: "1px solid #E8E9ED",
        opacity: !active || isExpired ? 0.78 : 1,
      }}
    >
      {/* Colored gradient header */}
      <div
        style={{
          background: `linear-gradient(135deg, ${color}, ${color}dd)`,
          padding: "18px 18px 14px",
          color: "#fff",
          position: "relative",
        }}
      >
        {/* Left accent strip */}
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            bottom: 0,
            width: 4,
            background: color,
            opacity: 0.6,
          }}
        />

        {/* Scope badge + Toggle */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 8,
          }}
        >
          <span
            style={{
              padding: "4px 10px",
              background: "rgba(255,255,255,0.18)",
              backdropFilter: "blur(8px)",
              borderRadius: 100,
              fontSize: 10.5,
              fontWeight: 600,
              letterSpacing: 0.8,
            }}
          >
            {scopeLabel}
          </span>
          <button
            onClick={() => setActive(!active)}
            style={{
              width: 36,
              height: 20,
              borderRadius: 100,
              border: "none",
              cursor: "pointer",
              background: active
                ? "rgba(255,255,255,0.35)"
                : "rgba(0,0,0,0.25)",
              position: "relative",
              flexShrink: 0,
              transition: "background 0.15s",
            }}
          >
            <span
              style={{
                position: "absolute",
                top: 2,
                left: active ? 18 : 2,
                width: 16,
                height: 16,
                borderRadius: "50%",
                background: "#fff",
                transition: "left 0.15s",
                display: "block",
              }}
            />
          </button>
        </div>

        {/* Coupon code + Copy */}
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span
            style={{
              fontFamily: "ui-monospace, Menlo, monospace",
              fontSize: 20,
              fontWeight: 600,
              letterSpacing: 1,
            }}
          >
            {coupon.code}
          </span>
          <button
            style={{
              background: "rgba(255,255,255,0.18)",
              border: "none",
              borderRadius: 6,
              width: 24,
              height: 24,
              color: "#fff",
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Copy style={{ width: 12, height: 12 }} />
          </button>
        </div>

        {/* Large discount value */}
        <div
          style={{
            marginTop: 12,
            display: "flex",
            alignItems: "baseline",
            gap: 8,
          }}
        >
          <span
            style={{
              fontSize: 38,
              fontWeight: 700,
              lineHeight: 1,
              letterSpacing: -1,
            }}
          >
            {coupon.discountType === "percentage"
              ? `${coupon.discountValue}%`
              : `₹${coupon.discountValue}`}
          </span>
          <span style={{ fontSize: 13, fontWeight: 500, opacity: 0.85 }}>
            OFF
          </span>
        </div>
      </div>

      {/* Notched ticket divider */}
      <div
        style={{
          position: "relative",
          height: 18,
          background: "#fff",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 6,
            left: -8,
            width: 16,
            height: 16,
            borderRadius: "50%",
            background: "#F5F3EF",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: 6,
            right: -8,
            width: 16,
            height: 16,
            borderRadius: "50%",
            background: "#F5F3EF",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: 12,
            right: 12,
            borderTop: "1.5px dashed #E8E9ED",
          }}
        />
      </div>

      {/* Card body */}
      <div style={{ padding: "12px 18px 18px" }}>
        {/* Info grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 8,
            fontSize: 12,
          }}
        >
          <div>
            <div
              style={{
                fontSize: 10.5,
                color: "#9298A8",
                letterSpacing: 0.3,
              }}
            >
              MIN ORDER
            </div>
            <div style={{ color: "#1A1A2E", fontWeight: 500, marginTop: 2 }}>
              ₹{coupon.minOrderValue}
            </div>
          </div>
          <div>
            <div
              style={{
                fontSize: 10.5,
                color: "#9298A8",
                letterSpacing: 0.3,
              }}
            >
              MAX DISCOUNT
            </div>
            <div style={{ color: "#1A1A2E", fontWeight: 500, marginTop: 2 }}>
              {coupon.maxDiscount ? `₹${coupon.maxDiscount}` : "—"}
            </div>
          </div>
          <div>
            <div
              style={{
                fontSize: 10.5,
                color: "#9298A8",
                letterSpacing: 0.3,
              }}
            >
              EXPIRES
            </div>
            <div
              style={{
                color: isExpired ? "#E63946" : "#1A1A2E",
                fontWeight: 500,
                marginTop: 2,
              }}
            >
              {formatDate(coupon.expiry)}
            </div>
          </div>
          <div>
            <div
              style={{
                fontSize: 10.5,
                color: "#9298A8",
                letterSpacing: 0.3,
              }}
            >
              STATUS
            </div>
            <div style={{ marginTop: 2 }}>
              <StatusChip status={chipStatus} size="sm" />
            </div>
          </div>
        </div>

        {/* Usage bar */}
        <div style={{ marginTop: 12 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "baseline",
              marginBottom: 5,
            }}
          >
            <span style={{ fontSize: 11.5, color: "#4F5369", fontWeight: 500 }}>
              Usage
            </span>
            <span
              style={{
                fontSize: 11.5,
                color: "#1A1A2E",
                fontWeight: 600,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {coupon.usageCount}/{coupon.usageLimit}
            </span>
          </div>
          <div
            style={{
              height: 6,
              background: "#EEEDF0",
              borderRadius: 3,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${usagePct}%`,
                height: "100%",
                background: isExhausted ? "#E63946" : color,
                borderRadius: 3,
              }}
            />
          </div>
        </div>

        {/* Action buttons */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 4,
            marginTop: 14,
            paddingTop: 12,
            borderTop: "1px solid #E8E9ED",
          }}
        >
          <button
            style={{
              flex: 1,
              padding: "8px 12px",
              borderRadius: 8,
              background: "#EEEDF0",
              border: "none",
              color: "#1A1A2E",
              fontSize: 12,
              fontWeight: 500,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 5,
              fontFamily: "inherit",
            }}
          >
            <BarChart2 style={{ width: 12, height: 12 }} /> Analytics
          </button>
          <button
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              background: "#EEEDF0",
              border: "none",
              cursor: "pointer",
              color: "#4F5369",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Edit style={{ width: 13, height: 13 }} />
          </button>
          <button
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              background: "#FDECEE",
              border: "none",
              cursor: "pointer",
              color: "#E63946",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Trash2 style={{ width: 13, height: 13 }} />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function CouponsPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<TabFilter>("All");

  const now = new Date();

  const categorized: Record<TabFilter, Coupon[]> = {
    All: mockCoupons,
    Active: mockCoupons.filter((c) => c.active && new Date(c.expiry) >= now),
    Paused: mockCoupons.filter((c) => !c.active),
    Expired: mockCoupons.filter((c) => new Date(c.expiry) < now),
  };

  const filtered = categorized[activeTab];

  return (
    <div>
      {/* Filter tabs + Create button */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex gap-1.5">
          {(["All", "Active", "Paused", "Expired"] as TabFilter[]).map(
            (tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                style={{
                  padding: "7px 12px",
                  borderRadius: 100,
                  background: activeTab === tab ? "#1C2951" : "#fff",
                  border:
                    activeTab === tab ? "none" : "1px solid #E8E9ED",
                  color: activeTab === tab ? "#fff" : "#1A1A2E",
                  fontSize: 12,
                  fontWeight: 500,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                {tab}
                <span
                  style={{
                    color:
                      activeTab === tab
                        ? "rgba(255,255,255,0.6)"
                        : "#9298A8",
                    fontSize: 11,
                  }}
                >
                  {categorized[tab].length}
                </span>
              </button>
            )
          )}
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-11 px-4 transition-colors flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Create Coupon
        </button>
      </div>

      {/* Coupon cards grid */}
      <div className="grid grid-cols-3 gap-4">
        {filtered.map((coupon, i) => (
          <CouponCard
            key={coupon.id}
            coupon={coupon}
            color={COUPON_COLORS[i % COUPON_COLORS.length]}
          />
        ))}
      </div>

      <CouponModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
}
