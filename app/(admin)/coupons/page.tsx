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
import { Switch } from "@/components/shared/switch";

const COUPON_COLORS = [
  "#E8A020", "#1C2951", "#2D4070", "#C47E10",
  "#2D9B4E", "#F59E0B", "#E8650A", "#7B2FBE",
];

function statusChip(s: CouponStatus) {
  return s === "active"
    ? "Can be used"
    : s === "inactive"
    ? "Off"
    : s === "expired"
    ? "Ended"
    : "Starts later";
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
      toast.success(`${coupon.code}: ${!coupon.active ? "on" : "off"}`);
    } catch (err) {
      toast.error((err as Error).message || "Couldn't save. Try again.");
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
            {coupon.type === "percentage" ? "% off" : coupon.type === "flat" ? "₹ off" : "Free delivery"}
          </span>
          <Switch checked={coupon.active} onChange={() => onToggle()} disabled={toggle.isPending} label="Coupon active" tone="onDark" />
        </div>
        <p className="text-2xl font-bold tracking-wide">{coupon.code}</p>
        <p className="text-xs text-white/80 mt-1 line-clamp-1">{coupon.title}</p>
      </div>
      <div className="p-4 space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="text-text-tertiary">Discount</span>
          <span className="text-text-primary font-semibold">
            {coupon.type === "percentage"
              ? `${coupon.value}%`
              : coupon.type === "flat"
              ? formatINR(coupon.value)
              : "Free delivery"}
          </span>
        </div>
        {coupon.minOrderValue != null && (
          <div className="flex items-center justify-between text-sm">
            <span className="text-text-tertiary">On orders from</span>
            <span className="text-text-secondary">{formatINR(coupon.minOrderValue)}</span>
          </div>
        )}
        {usagePct != null && (
          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-text-tertiary">Used</span>
              <span className="text-text-secondary">
                {coupon.usedCount} of {coupon.usageLimit}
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
          <p className="text-xs text-text-tertiary">
            {coupon.status === "expired" ? "Ended" : "Until"} {formatDate(coupon.expiresAt)}
          </p>
        )}
        {coupon.status === "expired" && coupon.purgesAt && (
          <p className="text-xs text-error">
            Customers can&apos;t use it. It is deleted on {formatDate(coupon.purgesAt)}. To use it again,
            give it a new end date and turn it on.
          </p>
        )}
        <div className="flex items-center justify-between pt-2 border-t border-divider">
          <StatusChip status={statusChip(coupon.status)} />
          <div className="flex gap-1">
            <button
              type="button"
              onClick={onEdit}
              className="h-11 px-3 inline-flex items-center gap-1.5 rounded-button text-sm font-medium text-text-primary hover:bg-surface-variant"
            >
              <Edit className="w-4 h-4" /> Change
            </button>
            <button
              type="button"
              onClick={onDelete}
              aria-label={`Delete ${coupon.code}`}
              title="Delete"
              className="w-11 h-11 inline-flex items-center justify-center rounded-button text-error hover:bg-error-surface"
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
      toast.error((err as Error).message || "Couldn't delete it");
    }
  };

  return (
    <div>
      <div className="flex flex-wrap-reverse items-center justify-between gap-3 mb-4">
        <div className="flex flex-wrap gap-1.5">
          {([
            { v: "all", l: "All" },
            { v: "active", l: "Can be used" },
            { v: "inactive", l: "Off" },
            { v: "expired", l: "Ended" },
            { v: "scheduled", l: "Starts later" },
          ] as { v: "all" | CouponStatus; l: string }[]).map((t) => {
            const active = filter === t.v;
            return (
              <button
                key={t.v}
                onClick={() => setFilter(t.v)}
                className={`h-11 px-4 rounded-pill text-sm font-medium transition-colors ${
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
          className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-11 px-4 transition-colors flex items-center gap-2"
        >
          <Plus className="w-3.5 h-3.5" />
          Make a coupon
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
            description="A code that gives customers a discount."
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
