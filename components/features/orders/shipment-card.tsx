"use client";

import { AlertTriangle, CalendarClock, ExternalLink, FileDown, Loader2, PackagePlus, Truck } from "lucide-react";
import toast from "react-hot-toast";

import { AdminOrderDetail, ShipmentAction, useOrderShipmentAction } from "@/lib/api/orders";
import { formatDate } from "@/lib/utils/date";

const NOT_SHIPPABLE = ["Cancelled", "Delivered", "Return Requested"];

/**
 * Shiprocket booking for one order. Everything here also happens
 * automatically per Settings → Shipping; these buttons are for orders the
 * automation skipped, failed on, or when the store books by hand.
 */
export function ShipmentCard({ order, orderKey }: { order: AdminOrderDetail; orderKey: string }) {
  const action = useOrderShipmentAction(orderKey);
  const s = order.shipment;
  const booked = Boolean(s?.shipmentId);
  const cancelled = Boolean(s?.cancelledAt);
  const shippable = !NOT_SHIPPABLE.includes(order.status);

  const run = async (a: ShipmentAction) => {
    try {
      const res = await action.mutateAsync(a);
      if (a === "label" && res.labelUrl) {
        window.open(res.labelUrl, "_blank", "noopener,noreferrer");
        return;
      }
      toast.success(
        a === "create"
          ? res.order.awb
            ? `Courier booked. Tracking number ${res.order.awb}`
            : "Added to Shiprocket"
          : "The courier will come to collect it",
      );
    } catch (err) {
      toast.error((err as Error).message || "Shiprocket did not accept it", { duration: 6000 });
    }
  };

  const busy = (a: ShipmentAction) => action.isPending && action.variables === a;
  const btn =
    "flex-1 inline-flex items-center justify-center gap-1.5 border border-primary text-primary font-medium text-sm rounded-button h-11 px-3 hover:bg-primary-surface transition-colors disabled:opacity-50";

  return (
    <div className="bg-surface rounded-card shadow-card p-5">
      <h3 className="text-text-primary font-semibold text-base mb-3 flex items-center gap-2">
        <Truck className="w-4 h-4 text-text-secondary" />
        Courier (Shiprocket)
      </h3>

      <div className="space-y-1.5 text-sm">
        <div className="flex justify-between">
          <span className="text-text-secondary">Status</span>
          <span className="text-text-primary font-medium">
            {cancelled ? "Cancelled on Shiprocket" : booked ? (order.awb ? "Courier booked" : "Waiting for a courier") : "Not booked"}
          </span>
        </div>
        {s?.shipmentId && (
          <div className="flex justify-between">
            <span className="text-text-secondary">Shiprocket number</span>
            <span className="text-text-tertiary font-mono text-xs">{s.shipmentId}</span>
          </div>
        )}
        {order.awb && (
          <div className="flex justify-between">
            <span className="text-text-secondary">Tracking number</span>
            <span className="text-text-primary font-mono text-xs">{order.awb}</span>
          </div>
        )}
        {s?.pickupScheduledAt && (
          <div className="flex justify-between">
            <span className="text-text-secondary">Pickup</span>
            <span className="text-text-primary">{formatDate(s.pickupScheduledAt)}</span>
          </div>
        )}
        {s?.lastSyncedAt && (
          <div className="flex justify-between">
            <span className="text-text-secondary">Last checked</span>
            <span className="text-text-tertiary text-xs">{formatDate(s.lastSyncedAt)}</span>
          </div>
        )}
      </div>

      {s?.error && !cancelled && (
        <div className="mt-3 flex gap-2 rounded-card border border-warning/40 bg-warning-surface px-3 py-2 text-[12px] text-text-primary">
          <AlertTriangle className="w-4 h-4 text-warning flex-shrink-0 mt-0.5" />
          <span>{s.error}</span>
        </div>
      )}

      {shippable && !cancelled && (
        <div className="flex flex-col gap-2 mt-4">
          {(!booked || !order.awb) && (
            <button onClick={() => run("create")} disabled={action.isPending} className={btn}>
              {busy("create") ? <Loader2 className="w-4 h-4 animate-spin" /> : <PackagePlus className="w-4 h-4" />}
              {booked ? "Choose a courier" : "Book a courier"}
            </button>
          )}
          {order.awb && (
            <div className="flex gap-2">
              <button onClick={() => run("label")} disabled={action.isPending} className={btn}>
                {busy("label") ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileDown className="w-4 h-4" />}
                Print label
              </button>
              {!s?.pickupScheduledAt && (
                <button onClick={() => run("pickup")} disabled={action.isPending} className={btn}>
                  {busy("pickup") ? <Loader2 className="w-4 h-4 animate-spin" /> : <CalendarClock className="w-4 h-4" />}
                  Ask to collect
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {s?.labelUrl && (
        <a
          href={s.labelUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex items-center gap-1 text-xs text-primary hover:underline"
        >
          Open the last label <ExternalLink className="w-3 h-3" />
        </a>
      )}
    </div>
  );
}
