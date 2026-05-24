"use client";

import { useState } from "react";
import { ModalWrapper } from "@/components/shared/modal-wrapper";

interface CouponModalProps {
  open: boolean;
  onClose: () => void;
}

export function CouponModal({ open, onClose }: CouponModalProps) {
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"percentage" | "flat">("percentage");
  const [discountValue, setDiscountValue] = useState("");
  const [minOrder, setMinOrder] = useState("");
  const [maxDiscount, setMaxDiscount] = useState("");
  const [usageLimit, setUsageLimit] = useState("");
  const [expiry, setExpiry] = useState("");
  const [scope, setScope] = useState<"all" | "categories" | "products">("all");
  const [active, setActive] = useState(true);

  const inputCls = "bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-primary w-full font-normal";

  function handleSave() {
    onClose();
  }

  return (
    <ModalWrapper
      open={open}
      onClose={onClose}
      title="Create Coupon"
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
            className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-11 px-5 transition-colors"
          >
            Create Coupon
          </button>
        </>
      }
    >
      <div className="space-y-4">
        {/* Code */}
        <div>
          <label className="block text-text-secondary text-sm font-medium mb-2">
            Coupon Code <span className="text-error">*</span>
          </label>
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="e.g. BACK2SCHOOL"
            className={inputCls}
          />
        </div>

        {/* Discount Type */}
        <div>
          <label className="block text-text-secondary text-sm font-medium mb-2">Discount Type</label>
          <div className="flex gap-2">
            {([["percentage", "Percentage (%)"], ["flat", "Flat Amount (₹)"]] as const).map(([val, label]) => (
              <button
                key={val}
                onClick={() => setDiscountType(val)}
                className={`flex-1 py-2.5 text-sm font-medium rounded-card border transition-colors ${
                  discountType === val
                    ? "bg-accent/10 border-accent text-accent"
                    : "border-divider text-text-secondary hover:border-primary/50"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Values */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-text-secondary text-sm font-medium mb-2">
              {discountType === "percentage" ? "Discount %" : "Discount ₹"} <span className="text-error">*</span>
            </label>
            <input type="number" value={discountValue} onChange={(e) => setDiscountValue(e.target.value)} placeholder="0" className={inputCls} />
          </div>
          <div>
            <label className="block text-text-secondary text-sm font-medium mb-2">Min Order Value ₹</label>
            <input type="number" value={minOrder} onChange={(e) => setMinOrder(e.target.value)} placeholder="0" className={inputCls} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {discountType === "percentage" && (
            <div>
              <label className="block text-text-secondary text-sm font-medium mb-2">Max Discount ₹</label>
              <input type="number" value={maxDiscount} onChange={(e) => setMaxDiscount(e.target.value)} placeholder="0" className={inputCls} />
            </div>
          )}
          <div>
            <label className="block text-text-secondary text-sm font-medium mb-2">Usage Limit</label>
            <input type="number" value={usageLimit} onChange={(e) => setUsageLimit(e.target.value)} placeholder="100" className={inputCls} />
          </div>
        </div>

        {/* Expiry */}
        <div>
          <label className="block text-text-secondary text-sm font-medium mb-2">Expiry Date</label>
          <input type="date" value={expiry} onChange={(e) => setExpiry(e.target.value)} className={inputCls} />
        </div>

        {/* Scope */}
        <div>
          <label className="block text-text-secondary text-sm font-medium mb-2">Applies To</label>
          <select
            value={scope}
            onChange={(e) => setScope(e.target.value as typeof scope)}
            className="bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary focus:outline-none focus:border-primary w-full font-normal"
          >
            <option value="all">All Products</option>
            <option value="categories">Specific Categories</option>
            <option value="products">Specific Products</option>
          </select>
        </div>

        {/* Active */}
        <div className="flex items-center justify-between pt-2 border-t border-divider">
          <p className="text-text-primary text-sm font-medium">Active immediately</p>
          <div
            onClick={() => setActive(!active)}
            className={`relative w-10 h-5 rounded-full transition-colors cursor-pointer ${active ? "bg-accent" : "bg-surface-variant border border-divider"}`}
          >
            <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${active ? "translate-x-5" : "translate-x-0.5"}`} />
          </div>
        </div>
      </div>
    </ModalWrapper>
  );
}
