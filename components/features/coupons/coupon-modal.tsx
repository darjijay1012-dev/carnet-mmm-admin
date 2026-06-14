"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";

import { ModalWrapper } from "@/components/shared/modal-wrapper";
import {
  AdminCoupon,
  CouponDraft,
  CouponType,
  useCreateCoupon,
  useUpdateCoupon,
} from "@/lib/api/coupons";

interface CouponModalProps {
  open: boolean;
  onClose: () => void;
  editing?: AdminCoupon | null;
}

export function CouponModal({ open, onClose, editing }: CouponModalProps) {
  const [code, setCode] = useState("");
  const [title, setTitle] = useState("");
  const [type, setType] = useState<CouponType>("percentage");
  const [value, setValue] = useState("");
  const [minOrder, setMinOrder] = useState("");
  const [maxDiscount, setMaxDiscount] = useState("");
  const [usageLimit, setUsageLimit] = useState("");
  const [expiry, setExpiry] = useState("");
  const [active, setActive] = useState(true);

  const create = useCreateCoupon();
  const update = useUpdateCoupon(editing?.id ?? "");

  useEffect(() => {
    if (open) {
      setCode(editing?.code ?? "");
      setTitle(editing?.title ?? "");
      setType(editing?.type ?? "percentage");
      setValue(editing?.value != null ? String(editing.value) : "");
      setMinOrder(editing?.minOrderValue != null ? String(editing.minOrderValue) : "");
      setMaxDiscount(editing?.maxDiscount != null ? String(editing.maxDiscount) : "");
      setUsageLimit(editing?.usageLimit != null ? String(editing.usageLimit) : "");
      setExpiry(editing?.expiresAt ? editing.expiresAt.slice(0, 10) : "");
      setActive(editing?.active ?? true);
    }
  }, [open, editing]);

  const inputCls =
    "bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-primary w-full font-normal";

  async function handleSave() {
    if (!code.trim() || !title.trim() || !value) {
      toast.error("Code, title and discount value are required");
      return;
    }
    const draft: CouponDraft = {
      code: code.trim().toUpperCase(),
      title: title.trim(),
      type,
      value: Number(value),
      minOrderValue: minOrder ? Number(minOrder) : undefined,
      maxDiscount: maxDiscount ? Number(maxDiscount) : undefined,
      usageLimit: usageLimit ? Number(usageLimit) : undefined,
      expiresAt: expiry ? new Date(expiry).toISOString() : undefined,
      active,
    };
    try {
      if (editing) {
        await update.mutateAsync(draft);
        toast.success("Coupon updated");
      } else {
        await create.mutateAsync(draft);
        toast.success("Coupon created");
      }
      onClose();
    } catch (err) {
      toast.error((err as Error).message || "Save failed");
    }
  }

  const submitting = create.isPending || update.isPending;

  return (
    <ModalWrapper
      open={open}
      onClose={onClose}
      title={editing ? "Edit Coupon" : "Create Coupon"}
      width="max-w-lg"
      footer={
        <>
          <button
            onClick={onClose}
            className="border border-divider text-text-secondary font-medium text-sm rounded-button h-11 px-4 hover:bg-surface-variant transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={submitting}
            className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-11 px-5 transition-colors disabled:opacity-60"
          >
            {submitting ? "Saving…" : editing ? "Save Coupon" : "Create Coupon"}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-text-secondary text-sm font-medium mb-2">
              Coupon Code <span className="text-error">*</span>
            </label>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="e.g. BACK2SCHOOL"
              disabled={!!editing}
              className={inputCls + (editing ? " opacity-60 cursor-not-allowed" : "")}
            />
          </div>
          <div>
            <label className="block text-text-secondary text-sm font-medium mb-2">
              Display Title <span className="text-error">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. 20% off school stationery"
              className={inputCls}
            />
          </div>
        </div>

        <div>
          <label className="block text-text-secondary text-sm font-medium mb-2">Discount Type</label>
          <div className="flex gap-2">
            {(
              [
                ["percentage", "Percentage (%)"],
                ["flat", "Flat Amount (₹)"],
                ["freeship", "Free Shipping"],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                onClick={() => setType(val)}
                className={`flex-1 py-2.5 text-sm font-medium rounded-card border transition-colors ${
                  type === val
                    ? "bg-accent/10 border-accent text-accent"
                    : "border-divider text-text-secondary hover:border-primary/50"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-text-secondary text-sm font-medium mb-2">
              {type === "percentage" ? "Discount %" : type === "flat" ? "Discount ₹" : "Value"}{" "}
              <span className="text-error">*</span>
            </label>
            <input
              type="number"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="0"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-text-secondary text-sm font-medium mb-2">Min Order ₹</label>
            <input
              type="number"
              value={minOrder}
              onChange={(e) => setMinOrder(e.target.value)}
              placeholder="0"
              className={inputCls}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {type === "percentage" && (
            <div>
              <label className="block text-text-secondary text-sm font-medium mb-2">Max Discount ₹</label>
              <input
                type="number"
                value={maxDiscount}
                onChange={(e) => setMaxDiscount(e.target.value)}
                placeholder="0"
                className={inputCls}
              />
            </div>
          )}
          <div>
            <label className="block text-text-secondary text-sm font-medium mb-2">Usage Limit</label>
            <input
              type="number"
              value={usageLimit}
              onChange={(e) => setUsageLimit(e.target.value)}
              placeholder="Unlimited"
              className={inputCls}
            />
          </div>
        </div>

        <div>
          <label className="block text-text-secondary text-sm font-medium mb-2">Expiry Date</label>
          <input
            type="date"
            value={expiry}
            onChange={(e) => setExpiry(e.target.value)}
            className={inputCls}
          />
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-divider">
          <p className="text-text-primary text-sm font-medium">Active immediately</p>
          <div
            onClick={() => setActive(!active)}
            role="switch"
            aria-checked={active}
            className={`relative inline-flex items-center w-9 h-5 p-0.5 rounded-full transition-colors cursor-pointer flex-shrink-0 ${
              active ? "bg-accent" : "bg-surface-variant border border-divider"
            }`}
          >
            <div
              className={`h-4 w-4 bg-white rounded-full shadow transition-transform ${
                active ? "translate-x-4" : "translate-x-0"
              }`}
            />
          </div>
        </div>
      </div>
    </ModalWrapper>
  );
}
