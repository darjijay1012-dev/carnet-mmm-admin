"use client";

import { useState } from "react";
import toast from "react-hot-toast";

import { ModalWrapper } from "@/components/shared/modal-wrapper";
import { StatusChip } from "@/components/shared/status-chip";
import {
  ADMIN_ORDER_STATUSES,
  AdminOrderStatus,
  useUpdateOrderStatus,
} from "@/lib/api/orders";

/**
 * Must stay in sync with `COURIERS` in the backend's src/services/couriers.js —
 * the API rejects any key not in that registry. The customer-facing tracking
 * link is built from this value, so picking the wrong one sends them to a page
 * that has never heard of their AWB.
 */
const COURIER_OPTIONS = [
  { value: "shree_maruti", label: "Shree Maruti Courier" },
  { value: "shiprocket", label: "Shiprocket" },
  { value: "delhivery", label: "Delhivery" },
  { value: "bluedart", label: "Blue Dart" },
  { value: "dtdc", label: "DTDC" },
  { value: "india_post", label: "India Post" },
  { value: "other", label: "Other" },
] as const;

interface OrderStatusModalProps {
  open: boolean;
  onClose: () => void;
  currentStatus: AdminOrderStatus;
  orderId: string;
}

export function OrderStatusModal({ open, onClose, currentStatus, orderId }: OrderStatusModalProps) {
  const [newStatus, setNewStatus] = useState<AdminOrderStatus>(currentStatus);
  const [awb, setAwb] = useState("");
  const [courier, setCourier] = useState<string>("shree_maruti");
  const [agent, setAgent] = useState("");
  const [note, setNote] = useState("");
  const update = useUpdateOrderStatus(orderId);

  // AWB is only relevant when the order is being dispatched.
  const showAwb = newStatus === "Dispatched" || newStatus === "Out for Delivery";

  async function handleSubmit() {
    try {
      await update.mutateAsync({
        status: newStatus,
        awb: showAwb && awb.trim() ? awb.trim() : undefined,
        courier: showAwb && awb.trim() ? courier : undefined,
        agent: agent.trim() || undefined,
        note: note.trim() || undefined,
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
            disabled={update.isPending}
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

        <div>
          <label className="block text-text-secondary text-sm font-medium mb-2">
            New Status <span className="text-error">*</span>
          </label>
          <select
            value={newStatus}
            onChange={(e) => setNewStatus(e.target.value as AdminOrderStatus)}
            className="bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary focus:outline-none focus:border-primary w-full font-normal"
          >
            {ADMIN_ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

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
