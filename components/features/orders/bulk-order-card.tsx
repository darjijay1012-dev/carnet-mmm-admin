"use client";

import { Boxes, Copy } from "lucide-react";
import toast from "react-hot-toast";

import { AdminOrderDetail } from "@/lib/api/orders";
import { formatINR } from "@/lib/utils/currency";

/** Navy pill shown next to the order number on bulk orders (alongside TEST when both apply). */
export function BulkBadge({ size = "sm" }: { size?: "sm" | "md" }) {
  return (
    <span
      title="Bulk order with online checkout"
      className={
        size === "md"
          ? "text-[11px] font-bold px-2 py-0.5 rounded-pill bg-primary text-white"
          : "ml-1.5 align-middle text-[10px] font-bold px-1.5 py-0.5 rounded-pill bg-primary text-white"
      }
    >
      BULK
    </span>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-3 text-sm">
      <span className="text-text-secondary">{label}</span>
      <span className="text-text-primary text-right">{children}</span>
    </div>
  );
}

/** Bulk pricing snapshot of an order. Renders nothing for regular orders. */
export function BulkOrderCard({ order }: { order: AdminOrderDetail }) {
  const b = order.bulk;
  if (order.orderType !== "bulk" || !b) return null;

  const copyGstin = async () => {
    if (!b.gstin) return;
    try {
      await navigator.clipboard.writeText(b.gstin);
      toast.success("GSTIN copied");
    } catch {
      toast.error("Couldn't copy the GSTIN");
    }
  };

  return (
    <div className="bg-surface rounded-card shadow-card p-5">
      <h3 className="text-text-primary font-semibold text-base mb-3 flex items-center gap-2">
        <Boxes className="w-4 h-4 text-text-secondary" />
        Bulk order
      </h3>
      <div className="space-y-2">
        <Row label="Quantity × unit price">
          <span className="font-medium">{b.qty.toLocaleString("en-IN")}</span>
          {" × "}
          {b.unitPriceBefore !== b.unitPriceAfter && (
            <span className="text-text-tertiary line-through mr-1">{formatINR(b.unitPriceBefore, 2)}</span>
          )}
          <span className="font-medium">{formatINR(b.unitPriceAfter, 2)}</span>
        </Row>
        <Row label="Tier">
          {b.tierMinQty == null ? "Standard unit price" : (
            <>{b.tierMinQty.toLocaleString("en-IN")}+ units · <span className="text-success font-medium">{b.discountPct}% off</span></>
          )}
        </Row>
        {b.chargeableWeightKg != null && <Row label="Chargeable weight">{b.chargeableWeightKg} kg</Row>}
        {b.businessName && <Row label="Business">{b.businessName}</Row>}
        {b.gstin && (
          <div className="flex justify-between items-center gap-3 text-sm">
            <span className="text-text-secondary">GSTIN</span>
            <span className="inline-flex items-center gap-1.5">
              <span className="text-text-primary font-mono text-xs">{b.gstin}</span>
              <button
                type="button"
                onClick={copyGstin}
                title="Copy GSTIN"
                aria-label="Copy GSTIN"
                className="text-text-tertiary hover:text-primary transition-colors p-0.5"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
            </span>
          </div>
        )}
        <p className="text-text-tertiary text-xs pt-2 border-t border-divider">
          Online payment only.
        </p>
      </div>
    </div>
  );
}
