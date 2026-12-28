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
import { Switch } from "@/components/shared/switch";

interface CouponModalProps {
  open: boolean;
  onClose: () => void;
  editing?: AdminCoupon | null;
}

/** Today as YYYY-MM-DD in the browser's time zone (what a date input holds). */
function todayLocal(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** An ISO timestamp as the local YYYY-MM-DD a date input shows. */
function toLocalDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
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
      setExpiry(editing?.expiresAt ? toLocalDate(editing.expiresAt) : "");
      setActive(editing?.active ?? true);
    }
  }, [open, editing]);

  const inputCls =
    "bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-primary w-full font-normal";

  /** Problems with the form, in display order; empty when it can be saved. */
  function problems(): string[] {
    const out: string[] = [];
    const codeTrim = code.trim();
    if (codeTrim.length < 2) out.push("Coupon code must be at least 2 characters");
    if (!/^[A-Z0-9_-]*$/.test(codeTrim.toUpperCase())) out.push("Coupon code can only use letters, numbers, - and _");
    if (!title.trim()) out.push("Display title is required");
    const v = Number(value);
    if (type !== "freeship") {
      if (value.trim() === "" || !Number.isFinite(v) || v <= 0) out.push("Enter a discount value greater than 0");
      else if (type === "percentage" && v > 100) out.push("A percentage discount can't be more than 100%");
    }
    if (minOrder.trim() !== "" && (!Number.isFinite(Number(minOrder)) || Number(minOrder) < 0)) {
      out.push("Minimum order must be 0 or more");
    }
    if (maxDiscount.trim() !== "" && (!Number.isFinite(Number(maxDiscount)) || Number(maxDiscount) <= 0)) {
      out.push("Max discount must be greater than 0 (or leave it empty)");
    }
    if (usageLimit.trim() !== "" && (!Number.isInteger(Number(usageLimit)) || Number(usageLimit) <= 0)) {
      out.push("Usage limit must be a whole number (or leave it empty for unlimited)");
    }
    if (!expiry) out.push("Pick an expiry date");
    else if (!editing && expiry < todayLocal()) out.push("Expiry date can't be in the past");
    return out;
  }

  async function handleSave() {
    const found = problems();
    if (found.length) {
      toast.error(found[0]);
      return;
    }
    const blankToNull = (v: string) => (v.trim() === "" ? null : Number(v));
    const draft: CouponDraft = {
      code: code.trim().toUpperCase(),
      title: title.trim(),
      type,
      value: type === "freeship" ? Number(value) || 0 : Number(value),
      // Blank = no minimum / no cap / unlimited. Sent explicitly so clearing a
      // field on edit actually clears it (an omitted key keeps the old value).
      minOrderValue: minOrder.trim() === "" ? 0 : Number(minOrder),
      maxDiscount: type === "percentage" ? blankToNull(maxDiscount) : null,
      usageLimit: blankToNull(usageLimit),
      // End of the chosen day in the admin's time zone — "expires 31 Dec"
      // used to mean 05:30 IST on 31 Dec (midnight UTC).
      expiresAt: new Date(`${expiry}T23:59:59.999`).toISOString(),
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
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-text-secondary text-sm font-medium mb-2">
              Coupon Code <span className="text-error">*</span>
            </label>
            <input
              type="text"
              value={code}
              maxLength={40}
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/\s+/g, ""))}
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
          <label className="block text-text-secondary text-sm font-medium mb-2">What does it give?</label>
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
                type="button"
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-text-secondary text-sm font-medium mb-2">
              {type === "percentage" ? "Discount %" : type === "flat" ? "Discount ₹" : "Value (optional)"}{" "}
              {type !== "freeship" && <span className="text-error">*</span>}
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
            <label className="block text-text-secondary text-sm font-medium mb-2">Only on orders from (₹)</label>
            <input
              type="number"
              value={minOrder}
              onChange={(e) => setMinOrder(e.target.value)}
              placeholder="0"
              className={inputCls}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {type === "percentage" && (
            <div>
              <label className="block text-text-secondary text-sm font-medium mb-2">Not more than (₹)</label>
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
            <label className="block text-text-secondary text-sm font-medium mb-2">How many times can it be used?</label>
            <input
              type="number"
              value={usageLimit}
              onChange={(e) => setUsageLimit(e.target.value)}
              placeholder="As often as they like"
              className={inputCls}
            />
          </div>
        </div>

        <div>
          <label className="block text-text-secondary text-sm font-medium mb-2">
            Expiry Date <span className="text-error">*</span>
          </label>
          <input
            type="date"
            min={editing ? undefined : todayLocal()}
            value={expiry}
            onChange={(e) => setExpiry(e.target.value)}
            className={inputCls}
          />
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-divider">
          <p className="text-text-primary text-sm font-medium">Turn it on now</p>
          <Switch checked={active} onChange={setActive} label="Turn it on now" />
        </div>
      </div>
    </ModalWrapper>
  );
}
