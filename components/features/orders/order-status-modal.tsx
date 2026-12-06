"use client";

import { useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";

import { ModalWrapper } from "@/components/shared/modal-wrapper";
import { StatusChip } from "@/components/shared/status-chip";
import {
  ADMIN_ORDER_STATUSES,
  AdminOrderStatus,
  useUpdateOrderStatus,
} from "@/lib/api/orders";
import { COURIER_OPTIONS } from "@/lib/couriers";

interface OrderStatusModalProps {
  open: boolean;
  onClose: () => void;
  currentStatus: AdminOrderStatus;
  orderId: string;
  /** Set while the customer has an open return: the status then belongs to the return flow. */
  openReturnId?: string | null;
  /** Expected delivery date already on the order (ISO), to prefill the picker. */
  currentEta?: string | null;
}

/** ISO timestamp → YYYY-MM-DD in the admin's local time zone, for <input type="date">. */
function toDateInput(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function OrderStatusModal({
  open,
  onClose,
  currentStatus,
  orderId,
  openReturnId,
  currentEta,
}: OrderStatusModalProps) {
  const [newStatus, setNewStatus] = useState<AdminOrderStatus>(currentStatus);
  const [awb, setAwb] = useState("");
  const [courier, setCourier] = useState<string>("shree_maruti");
  const [agent, setAgent] = useState("");
  const [note, setNote] = useState("");
  const initialEta = toDateInput(currentEta);
  const [eta, setEta] = useState(initialEta);
  const update = useUpdateOrderStatus(orderId);

  // AWB is only relevant when the order is being dispatched.
  const showAwb = newStatus === "Dispatched" || newStatus === "Out for Delivery";
  // The delivery date is set by the store (the app shows none until it is),
  // and only makes sense while a delivery is still ahead.
  const showEta = !["Delivered", "Cancelled", "Return Requested"].includes(newStatus);

  async function handleSubmit() {
    try {
      await update.mutateAsync({
        status: newStatus,
        awb: showAwb && awb.trim() ? awb.trim() : undefined,
        courier: showAwb && awb.trim() ? courier : undefined,
        agent: agent.trim() || undefined,
        note: note.trim() || undefined,
        eta: showEta && eta && eta !== initialEta ? eta : undefined,
      });
      toast.success(`Order ${orderId} updated to ${newStatus}`);
      onClose();
      setAwb("");
      setAgent("");
      setNote("");
    } catch (err) {
      toast.error((err as Error).message || "Failed to update status");
    }
  }

  return (
    <ModalWrapper
      open={open}
      onClose={onClose}
      title="Update Order Status"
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
            onClick={handleSubmit}
            disabled={update.isPending || Boolean(openReturnId)}
            className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-11 px-5 transition-colors disabled:opacity-60"
          >
            {update.isPending ? "Updating…" : "Update Status"}
          </button>
        </>
      }
    >
      <div className="space-y-5">
        <div>
          <p className="text-text-tertiary text-xs font-medium uppercase tracking-wide mb-1">Order</p>
          <p className="text-text-primary font-semibold">{orderId}</p>
        </div>

        <div>
          <p className="text-text-tertiary text-xs font-medium uppercase tracking-wide mb-2">Current Status</p>
          <StatusChip status={currentStatus} size="md" />
        </div>

        {openReturnId && (
          <div className="rounded-card border border-warning/40 bg-warning-surface px-3.5 py-3 text-sm text-text-primary">
            This order has an open return. The pickup tracking number and the refund are handled on the return,
            so the customer sees the return parcel instead of the old delivery.
            <div className="mt-2">
              <Link href={`/returns?open=${openReturnId}`} className="text-primary font-medium hover:underline">
                Manage the return →
              </Link>
            </div>
          </div>
        )}

        <div className={openReturnId ? "hidden" : undefined}>
          <label className="block text-text-secondary text-sm font-medium mb-2">
            New Status <span className="text-error">*</span>
          </label>
          <select
            value={newStatus}
            onChange={(e) => setNewStatus(e.target.value as AdminOrderStatus)}
            className="bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary focus:outline-none focus:border-primary w-full font-normal"
          >
            {ADMIN_ORDER_STATUSES.filter((s) => s !== "Return Requested" || s === currentStatus).map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        {newStatus === "Cancelled" && currentStatus !== "Cancelled" && (
          <p className="text-text-secondary text-xs -mt-2">
            Cancelling puts the items back in stock and, for an order paid online, refunds the full amount to the
            customer&apos;s original payment method through Razorpay.
          </p>
        )}

        {showAwb && (
          <>
            <div>
              <label className="block text-text-secondary text-sm font-medium mb-2">
                Courier
              </label>
              <select
                value={courier}
                onChange={(e) => setCourier(e.target.value)}
                className="bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary focus:outline-none focus:border-primary w-full font-normal"
              >
                {COURIER_OPTIONS.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
              <p className="text-text-tertiary text-xs mt-1.5">
                Determines the tracking link the customer sees in the app.
              </p>
            </div>
            <div>
              <label className="block text-text-secondary text-sm font-medium mb-2">
                AWB / Tracking Number
              </label>
              <input
                type="text"
                value={awb}
                onChange={(e) => setAwb(e.target.value)}
                placeholder="e.g. SM99887766"
                className="bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-primary w-full font-normal"
              />
            </div>
            <div>
              <label className="block text-text-secondary text-sm font-medium mb-2">
                Delivery Agent (optional)
              </label>
              <input
                type="text"
                value={agent}
                onChange={(e) => setAgent(e.target.value)}
                placeholder="e.g. Riyaz Khan"
                className="bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-primary w-full font-normal"
              />
            </div>
          </>
        )}

        {showEta && !openReturnId && (
          <div>
            <label className="block text-text-secondary text-sm font-medium mb-2">
              Expected delivery date
            </label>
            <input
              type="date"
              value={eta}
              min={toDateInput(new Date().toISOString())}
              onChange={(e) => setEta(e.target.value)}
              className="bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary focus:outline-none focus:border-primary w-full font-normal"
            />
            <p className="text-text-tertiary text-xs mt-1.5">
              Shown to the customer in the app. Leave empty and the app shows no delivery date.
            </p>
          </div>
        )}

        <div>
          <label className="block text-text-secondary text-sm font-medium mb-2">
            Note (optional)
          </label>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            placeholder="Add a note about this status update…"
            className="bg-surface-variant border border-divider rounded-input px-3 py-2 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-primary w-full font-normal resize-none"
          />
        </div>
      </div>
    </ModalWrapper>
  );
}
