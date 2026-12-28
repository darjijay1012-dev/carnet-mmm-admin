"use client";

import { useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";

import { ModalWrapper } from "@/components/shared/modal-wrapper";
import { StatusChip } from "@/components/shared/status-chip";
import { useMarkCodCollected } from "@/lib/api/cod";
import {
  ADMIN_ORDER_STATUSES,
  AdminOrderStatus,
  useUpdateOrderStatus,
} from "@/lib/api/orders";
import { COURIER_OPTIONS } from "@/lib/couriers";
import { formatINR } from "@/lib/utils/currency";
import { statusWords } from "@/lib/utils/order-status";

interface OrderStatusModalProps {
  open: boolean;
  onClose: () => void;
  currentStatus: AdminOrderStatus;
  orderId: string;
  /** Set while the customer has an open return: the status then belongs to the return flow. */
  openReturnId?: string | null;
  /** Expected delivery date already on the order (ISO), to prefill the picker. */
  currentEta?: string | null;
  /**
   * Opened from the "next step" button: only asks what that step needs. Render
   * it freshly each time, since it starts from this status.
   */
  step?: AdminOrderStatus;
  /** Tracking number already on the order (booked through Shiprocket). */
  currentAwb?: string | null;
  /** Cash still to be taken from the customer on delivery. */
  cashDue?: number;
  /** The order's own id, to record that cash; without it the owner does it under Money. */
  cashOrderId?: string;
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
  step,
  currentAwb,
  cashDue,
  cashOrderId,
}: OrderStatusModalProps) {
  const [newStatus, setNewStatus] = useState<AdminOrderStatus>(step ?? currentStatus);
  const [awb, setAwb] = useState("");
  const [courier, setCourier] = useState<string>("shree_maruti");
  const [agent, setAgent] = useState("");
  const [note, setNote] = useState("");
  const initialEta = toDateInput(currentEta);
  const [eta, setEta] = useState(initialEta);
  const [cashTaken, setCashTaken] = useState(false);
  const update = useUpdateOrderStatus(orderId);
  const collect = useMarkCodCollected();
  const saving = update.isPending || collect.isPending;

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
      if (cashTaken && cashOrderId && cashDue) {
        try {
          await collect.mutateAsync({ orderId: cashOrderId, amount: cashDue });
        } catch (err) {
          // The delivery is saved; only the cash is not.
          toast.error(`Delivered, but the cash wasn't saved: ${(err as Error).message}. Add it under Money → Cash on delivery.`, {
            duration: 8000,
          });
          onClose();
          return;
        }
      }
      toast.success(`${orderId}: ${statusWords(newStatus)}`);
      onClose();
      setAwb("");
      setAgent("");
      setNote("");
    } catch (err) {
      toast.error((err as Error).message || "Couldn't change the status");
    }
  }

  return (
    <ModalWrapper
      open={open}
      onClose={onClose}
      title={step === "Dispatched" ? "Send this parcel" : step === "Delivered" ? "Is it delivered?" : "Change the status"}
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
            disabled={saving || Boolean(openReturnId)}
            className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-11 px-5 transition-colors disabled:opacity-60"
          >
 {saving ? "Saving…" : step === "Dispatched" ? "Mark as sent" : step === "Delivered" ? "Yes, delivered" : "Save"}
          </button>
        </>
      }
    >
      <div className="space-y-5">
        {step === "Delivered" ? (
          <div className="text-text-primary text-[15px] leading-relaxed space-y-2">
            <p>
              Order <strong>{orderId}</strong>
              {" will be marked as delivered. After this it can't be cancelled."}
            </p>
            {!!cashDue &&
              (cashOrderId ? (
                <label className="flex items-center gap-3 rounded-card bg-warning-surface px-4 min-h-14 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cashTaken}
                    onChange={(e) => setCashTaken(e.target.checked)}
                    className="w-5 h-5 accent-accent flex-shrink-0"
                  />
                  <span>
                    I have the <strong>{formatINR(cashDue)}</strong> cash
                  </span>
                </label>
              ) : (
                <p className="rounded-card bg-warning-surface px-4 py-3">
                  Take <strong>{formatINR(cashDue)}</strong> cash from the customer.
                </p>
              ))}
          </div>
        ) : step ? (
          <p className="text-text-primary text-[15px]">
            Order <strong>{orderId}</strong>. The customer gets a message that it is on the way.
          </p>
        ) : (
          <div className="flex items-center justify-between gap-3">
            <p className="text-text-primary font-semibold">{orderId}</p>
            <StatusChip status={currentStatus} size="md" />
          </div>
        )}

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

        <div className={openReturnId || step ? "hidden" : undefined}>
          <label className="block text-text-secondary text-sm font-medium mb-2">Change it to</label>
          <select
            value={newStatus}
            onChange={(e) => setNewStatus(e.target.value as AdminOrderStatus)}
            className="bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary focus:outline-none focus:border-primary w-full font-normal"
          >
            {ADMIN_ORDER_STATUSES.filter((s) => s !== "Return Requested" || s === currentStatus).map((s) => (
              <option key={s} value={s}>{statusWords(s)}</option>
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
            </div>
            <div>
              <label className="block text-text-secondary text-sm font-medium mb-2">
                Tracking number {currentAwb ? "" : "(on the courier's receipt)"}
              </label>
              <input
                type="text"
                value={awb}
                onChange={(e) => setAwb(e.target.value)}
                placeholder={currentAwb ? `Already saved: ${currentAwb}` : "e.g. SM99887766"}
                className="bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-primary w-full font-normal"
              />
              <p className="text-text-secondary text-xs mt-1.5">
                The customer can follow the parcel with it. Leave it empty if your own person delivers.
              </p>
            </div>
            <div>
              <label className="block text-text-secondary text-sm font-medium mb-2">
                Delivery person (optional)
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
              When will it arrive? (optional)
            </label>
            <input
              type="date"
              value={eta}
              min={toDateInput(new Date().toISOString())}
              onChange={(e) => setEta(e.target.value)}
              className="bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary focus:outline-none focus:border-primary w-full font-normal"
            />
            <p className="text-text-tertiary text-xs mt-1.5">
              The customer sees this date in the app.
            </p>
          </div>
        )}

        <div className={step ? "hidden" : undefined}>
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
