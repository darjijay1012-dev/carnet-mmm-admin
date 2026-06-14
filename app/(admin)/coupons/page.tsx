"use client";

import { useState } from "react";
import { Plus, Edit, Trash2, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

import { CouponModal } from "@/components/features/coupons/coupon-modal";
import { ConfirmDeleteModal } from "@/components/shared/confirm-delete-modal";
import { StatusChip } from "@/components/shared/status-chip";
import { EmptyState } from "@/components/shared/empty-state";
import {
  AdminCoupon,
  CouponStatus,
  useAdminCoupons,
  useDeleteCoupon,
  useToggleCoupon,
} from "@/lib/api/coupons";
import { formatDate } from "@/lib/utils/date";
import { formatINR } from "@/lib/utils/currency";

const COUPON_COLORS = [
  "#E8A020", "#1C2951", "#2D4070", "#C47E10",
  "#2D9B4E", "#F59E0B", "#E8650A", "#7B2FBE",
];

function statusChip(s: CouponStatus) {
  return s === "active"
    ? "Active"
    : s === "inactive"
    ? "Paused"
    : s === "expired"
    ? "Cancelled"
    : "Pending";
}

function CouponCard({
  coupon,
  color,
  onEdit,
  onDelete,
}: {
  coupon: AdminCoupon;
  color: string;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const toggle = useToggleCoupon();
  const onToggle = async () => {
    try {
      await toggle.mutateAsync({ id: coupon.id, active: !coupon.active });
      toast.success(`${coupon.code} ${!coupon.active ? "activated" : "paused"}`);
    } catch (err) {
      toast.error((err as Error).message || "Failed to toggle");
    }
  };

  const usagePct = coupon.usageLimit
    ? Math.round((coupon.usedCount / coupon.usageLimit) * 100)
    : null;

  return (
    <div
      className="bg-surface rounded-card shadow-card overflow-hidden border border-divider"
      style={{ opacity: coupon.status === "expired" || !coupon.active ? 0.78 : 1 }}
    >
      <div
        className="p-4 text-white relative"
        style={{ background: `linear-gradient(135deg, ${color}, ${color}dd)` }}
      >
        <div className="flex items-center justify-between mb-2">
          <span className="px-2 py-1 bg-white/20 rounded-pill text-[10px] font-medium tracking-wider">
            {coupon.type.toUpperCase()}
          </span>
          <button
            onClick={onToggle}
            disabled={toggle.isPending}
            role="switch"
            aria-checked={coupon.active}
            className={`relative inline-flex items-center w-9 h-5 p-0.5 rounded-pill transition-colors flex-shrink-0 ${
              coupon.active ? "bg-white/40" : "bg-white/10"
            } ${toggle.isPending ? "opacity-50" : ""}`}
          >
            <span
              className={`h-4 w-4 bg-white rounded-full shadow transition-transform ${
                coupon.active ? "translate-x-4" : "translate-x-0"
              }`}
            />
          </button>
        </div>
        <p className="text-2xl font-bold tracking-wide">{coupon.code}</p>
        <p className="text-xs text-white/80 mt-1 line-clamp-1">{coupon.title}</p>
      </div>
      <div className="p-4 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="text-text-tertiary">Discount</span>
          <span className="text-text-primary font-semibold">
            {coupon.type === "percentage"
              ? `${coupon.value}%`
              : coupon.type === "flat"
              ? formatINR(coupon.value)
              : "Free Ship"}
          </span>
        </div>
        {coupon.minOrderValue != null && (
          <div className="flex items-center justify-between text-xs">
            <span className="text-text-tertiary">Min order</span>
            <span className="text-text-secondary">{formatINR(coupon.minOrderValue)}</span>
          </div>
        )}
        {usagePct != null && (
          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-text-tertiary">Usage</span>
              <span className="text-text-secondary">
                {coupon.usedCount}/{coupon.usageLimit}
              </span>
            </div>
            <div className="h-1.5 bg-surface-variant rounded-pill overflow-hidden">
              <div
                className="h-full rounded-pill"
                style={{ width: `${Math.min(usagePct, 100)}%`, background: color }}
              />
            </div>
          </div>
        )}
        {coupon.expiresAt && (
          <p className="text-[11px] text-text-tertiary">
            Expires {formatDate(coupon.expiresAt)}
          </p>
        )}
        <div className="flex items-center justify-between pt-2 border-t border-divider">
          <StatusChip status={statusChip(coupon.status)} />
          <div className="flex gap-1">
            <button
              onClick={onEdit}
              className="p-1.5 text-text-tertiary hover:text-primary"
            >
              <Edit className="w-4 h-4" />
            </button>
            <button
              onClick={onDelete}
              className="p-1.5 text-text-tertiary hover:text-error"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CouponsPage() {
  const coupons = useAdminCoupons();
  const remove = useDeleteCoupon();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminCoupon | null>(null);
  const [toDelete, setToDelete] = useState<AdminCoupon | null>(null);
  const [filter, setFilter] = useState<"all" | CouponStatus>("all");

  const list = coupons.data ?? [];
  const filtered = filter === "all" ? list : list.filter((c) => c.status === filter);

  const handleDelete = async () => {
    if (!toDelete) return;
    try {
      await remove.mutateAsync(toDelete.id);
      toast.success(`Deleted ${toDelete.code}`);
      setToDelete(null);
    } catch (err) {
      toast.error((err as Error).message || "Delete failed");
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4 -mt-2">
        <div className="flex gap-1.5">
          {([
            { v: "all", l: "All" },
            { v: "active", l: "Active" },
            { v: "inactive", l: "Paused" },
            { v: "expired", l: "Expired" },
            { v: "scheduled", l: "Scheduled" },
          ] as { v: "all" | CouponStatus; l: string }[]).map((t) => {
            const active = filter === t.v;
            return (
              <button
                key={t.v}
                onClick={() => setFilter(t.v)}
                className={`px-3 py-1.5 rounded-pill text-xs font-medium transition-colors ${
                  active ? "bg-primary text-white" : "bg-surface text-text-primary border border-divider"
                }`}
              >
                {t.l}
              </button>
            );
          })}
        </div>
        <button
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
          className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-10 px-4 transition-colors flex items-center gap-2"
        >
          <Plus className="w-3.5 h-3.5" />
          Create Coupon
        </button>
      </div>

      {coupons.isLoading ? (
        <div className="py-16 text-center text-text-tertiary text-sm flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading coupons…
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-surface rounded-card shadow-card p-12">
          <EmptyState
            title="No coupons yet"
            description="Create your first discount code to surface in the customer app."
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((c, i) => (
            <CouponCard
              key={c.id}
              coupon={c}
              color={COUPON_COLORS[i % COUPON_COLORS.length]}
              onEdit={() => {
                setEditing(c);
                setModalOpen(true);
              }}
              onDelete={() => setToDelete(c)}
            />
          ))}
        </div>
      )}

      <CouponModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editing={editing}
      />
      <ConfirmDeleteModal
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={handleDelete}
        itemName={toDelete?.code ?? ""}
        itemType="coupon"
      />
    </div>
  );
}
