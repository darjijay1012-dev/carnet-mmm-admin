"use client";

import { useState } from "react";
import { ModalWrapper } from "@/components/shared/modal-wrapper";
import { StatusChip } from "@/components/shared/status-chip";
import { OrderStatus } from "@/lib/types/common";

const ALL_STATUSES: OrderStatus[] = [
  "Placed",
  "Confirmed",
  "Packed",
  "Dispatched",
  "Out for Delivery",
  "Delivered",
  "Cancelled",
  "Return Requested",
];

interface OrderStatusModalProps {
  open: boolean;
  onClose: () => void;
  currentStatus: OrderStatus;
  orderId: string;
}

export function OrderStatusModal({ open, onClose, currentStatus, orderId }: OrderStatusModalProps) {
  const [newStatus, setNewStatus] = useState<OrderStatus>(currentStatus);
  const [awb, setAwb] = useState("");
  const [note, setNote] = useState("");
  const [notifyCustomer, setNotifyCustomer] = useState(true);
  const [notifyTeam, setNotifyTeam] = useState(false);

  const showAwb = newStatus === "Dispatched" || newStatus === "Out for Delivery";

  function handleSubmit() {
    onClose();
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
            className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-11 px-5 transition-colors"
          >
            Update Status
          </button>
        </>
      }
    >
      <div className="space-y-5">
        {/* Order ID */}
        <div>
          <p className="text-text-tertiary text-xs font-medium uppercase tracking-wide mb-1">Order</p>
          <p className="text-text-primary font-semibold">{orderId}</p>
        </div>

        {/* Current Status */}
        <div>
          <p className="text-text-tertiary text-xs font-medium uppercase tracking-wide mb-2">Current Status</p>
          <StatusChip status={currentStatus} size="md" />
        </div>

        {/* New Status Select */}
        <div>
          <label className="block text-text-secondary text-sm font-medium mb-2">
            New Status <span className="text-error">*</span>
          </label>
          <select
            value={newStatus}
            onChange={(e) => setNewStatus(e.target.value as OrderStatus)}
            className="bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary focus:outline-none focus:border-primary w-full font-normal"
          >
            {ALL_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        {/* AWB Input (shown when Dispatched or Out for Delivery) */}
        {showAwb && (
          <div>
            <label className="block text-text-secondary text-sm font-medium mb-2">
              AWB / Tracking Number
            </label>
            <input
              type="text"
              value={awb}
              onChange={(e) => setAwb(e.target.value)}
              placeholder="e.g. SR8290183928"
              className="bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-primary w-full font-normal"
            />
          </div>
        )}

        {/* Note */}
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

        {/* Notification Toggles */}
        <div className="space-y-3 pt-2 border-t border-divider">
          <p className="text-text-secondary text-sm font-medium">Notifications</p>
          <label className="flex items-center gap-3 cursor-pointer">
            <div
              onClick={() => setNotifyCustomer(!notifyCustomer)}
              className={`relative w-9 h-5 rounded-full transition-colors cursor-pointer flex-shrink-0 ${notifyCustomer ? "bg-accent" : "bg-surface-variant border border-divider"}`}
            >
              <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${notifyCustomer ? "translate-x-4" : "translate-x-0.5"}`} />
            </div>
            <span className="text-text-primary text-sm">Notify customer via push notification</span>
          </label>
          <label className="flex items-center gap-3 cursor-pointer">
            <div
              onClick={() => setNotifyTeam(!notifyTeam)}
              className={`relative w-9 h-5 rounded-full transition-colors cursor-pointer flex-shrink-0 ${notifyTeam ? "bg-accent" : "bg-surface-variant border border-divider"}`}
            >
              <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${notifyTeam ? "translate-x-4" : "translate-x-0.5"}`} />
            </div>
            <span className="text-text-primary text-sm">Notify delivery team</span>
          </label>
        </div>
      </div>
    </ModalWrapper>
  );
}
