"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  ExternalLink,
  Loader2,
  PackageCheck,
  RefreshCw,
  Truck,
  Wallet,
} from "lucide-react";
import { useCan } from "@/lib/hooks/use-can";
import toast from "react-hot-toast";

import { ModalWrapper } from "@/components/shared/modal-wrapper";
import { StatusChip } from "@/components/shared/status-chip";
import {
  AdminReturnRow,
  useAdminReturn,
  useApproveReturn,
  useCheckRefundStatus,
  useMarkReturnPicked,
  useMarkReturnReceived,
  useRefundReturn,
  useRejectReturn,
  useRestockReturn,
  useReturnPickup,
} from "@/lib/api/returns";
import { COURIER_OPTIONS } from "@/lib/couriers";
import { formatDate } from "@/lib/utils/date";
import { formatINR } from "@/lib/utils/currency";
import { refundStatusLabel } from "@/lib/utils/refund-status";

const inputCls =
  "bg-surface-variant border border-divider rounded-input h-10 px-3 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-primary w-full";
const btnPrimary =
  "bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-10 px-4 transition-colors disabled:opacity-50 inline-flex items-center gap-2";
const btnSecondary =
  "border border-divider text-text-primary font-medium text-sm rounded-button h-10 px-4 hover:bg-surface-variant transition-colors disabled:opacity-50 inline-flex items-center gap-2";

const when = (d?: string | null) =>
  d
    ? `${formatDate(d)} · ${new Date(d).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}`
    : null;

const hasEvent = (r: AdminReturnRow, ...codes: string[]) => r.events.some((e) => codes.includes(e.code));

/**
 * The customer-visible path, in order. Each step is ticked only when it
 * actually happened: a return refunded without a pickup (or a test order,
 * which never gets a courier) must not show "Pickup Scheduled".
 */
const STEPS: { key: string; label: string; done: (r: AdminReturnRow) => boolean }[] = [
  { key: "requested", label: "Requested", done: () => true },
  { key: "approved", label: "Approved", done: (r) => r.status !== "requested" },
  { key: "pickup", label: "Pickup Scheduled", done: (r) => Boolean(r.pickup?.scheduledAt || r.pickup?.awb) },
  {
    key: "picked",
    label: "Picked Up",
    done: (r) =>
      ["picked", "item_received"].includes(r.status) || Boolean(r.pickup?.pickedAt) || hasEvent(r, "picked", "item_received"),
  },
  {
    key: "item_received",
    label: "Item Received",
    done: (r) => r.status === "item_received" || Boolean(r.pickup?.deliveredAt) || hasEvent(r, "item_received"),
  },
  { key: "received", label: "Refund Initiated", done: (r) => ["received", "refunded"].includes(r.status) },
  { key: "refunded", label: "Refund Processed", done: (r) => r.status === "refunded" },
];

function Section({ icon: Icon, title, children }: { icon: typeof Truck; title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-card border border-divider p-4">
      <h4 className="text-text-primary font-semibold text-sm mb-3 flex items-center gap-2">
        <Icon className="w-4 h-4 text-text-secondary" />
        {title}
      </h4>
      {children}
    </div>
  );
}

function Row({ k, v, mono }: { k: string; v: React.ReactNode; mono?: boolean }) {
  return (
    <div className="flex justify-between gap-3 text-sm py-0.5">
      <span className="text-text-secondary">{k}</span>
      <span className={`text-text-primary text-right ${mono ? "font-mono text-xs" : ""}`}>{v}</span>
    </div>
  );
}

function Note({ tone = "warning", children }: { tone?: "warning" | "error" | "info"; children: React.ReactNode }) {
  const cls =
    tone === "error"
      ? "border-error/40 bg-error-surface"
      : tone === "info"
        ? "border-divider bg-surface-variant"
        : "border-warning/40 bg-warning-surface";
  return (
    <div className={`flex gap-2 rounded-card border px-3 py-2 text-[12.5px] text-text-primary ${cls}`}>
      <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-warning" />
      <div>{children}</div>
    </div>
  );
}

export function ReturnDetailModal({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { data: r, isLoading, isError, error } = useAdminReturn(id);
  const perms = useCan();
  const rid = id ?? "";
  const approve = useApproveReturn(rid);
  const reject = useRejectReturn(rid);
  const pickup = useReturnPickup(rid);
  const picked = useMarkReturnPicked(rid);
  const received = useMarkReturnReceived(rid);
  const restock = useRestockReturn(rid);
  const refund = useRefundReturn(rid);
  const checkRefund = useCheckRefundStatus(rid);
  const busy = [approve, reject, pickup, picked, received, restock, refund, checkRefund].some((m) => m.isPending);

  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [manualOpen, setManualOpen] = useState(false);
  const [courier, setCourier] = useState<string>("shree_maruti");
  const [awb, setAwb] = useState("");
  const [restockOnReceive, setRestockOnReceive] = useState(true);
  const [amount, setAmount] = useState("");
  const [reference, setReference] = useState("");

  // Reset the forms whenever a different return is opened.
  useEffect(() => {
    setRejectOpen(false);
    setRejectReason("");
    setManualOpen(false);
    setAwb("");
    setReference("");
    setAmount("");
  }, [id]);
  useEffect(() => {
    if (r && amount === "") setAmount(String(Math.min(r.expectedRefund ?? 0, r.maxRefundable)));
    if (r?.pickup?.courier && r.pickup.method === "manual") setCourier(r.pickup.courier);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [r?.id]);

  const run = async (ok: string, fn: () => Promise<unknown>) => {
    try {
      const res = (await fn()) as { pickupError?: string | null } | undefined;
      if (res?.pickupError) toast.error(`Approved, but the pickup wasn't booked: ${res.pickupError}`);
      else toast.success(ok);
      return true;
    } catch (err) {
      toast.error((err as Error).message || "Failed");
      return false;
    }
  };

  const isTest = Boolean(r?.isTest);
  // Every action below needs returns:write; a read-only role just sees the details.
  const canWrite = perms.can("returns:write");
  const can = (a: AdminReturnRow["actions"][number]) => canWrite && Boolean(r?.actions.includes(a));

  const onRefund = async () => {
    if (!r) return;
    const n = Number(amount);
    if (!Number.isFinite(n) || n <= 0) return toast.error("Enter a refund amount greater than 0");
    if (n > r.maxRefundable) return toast.error(`At most ${formatINR(r.maxRefundable)} can be refunded`);
    if (r.refundMethod === "manual" && !reference.trim()) {
      return toast.error("Enter the UPI / bank transfer reference for this refund");
    }
    const beforeReceipt = !["item_received"].includes(r.status);
    const msg =
      r.refundMethod === "razorpay"
        ? `Refund ${formatINR(n)} to the customer's original payment method via Razorpay?${beforeReceipt ? "\n\nThe items haven't been received back yet." : ""}`
        : `Record a manual refund of ${formatINR(n)} (ref ${reference.trim()})? Send the money first.${beforeReceipt ? "\n\nThe items haven't been received back yet." : ""}`;
    if (!window.confirm(msg)) return;
    await run(r.refundMethod === "razorpay" ? "Refund sent to Razorpay" : "Manual refund recorded", () =>
      refund.mutateAsync({
        amount: n,
        method: r.refundMethod,
        reference: reference.trim() || undefined,
        idempotencyKey: `ret-${r.id}-${Math.round(n * 100)}-${r.refunds.length}`,
      }),
    );
  };

  return (
    <ModalWrapper open={Boolean(id)} onClose={onClose} title={r ? `Return · #${r.orderNumber}` : "Return"} width="max-w-3xl">
      {isLoading || !r ? (
        <div className="py-12 text-center text-text-tertiary text-sm flex items-center justify-center gap-2">
          {isError ? (error as Error).message : (<><Loader2 className="w-4 h-4 animate-spin" /> Loading return…</>)}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Summary */}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <StatusChip status={r.statusLabel} size="md" />
                <span className="text-text-tertiary text-xs font-mono">{r.id}</span>
              </div>
              <p className="text-text-primary text-sm font-semibold mt-2">{r.customer}</p>
              <p className="text-text-secondary text-xs">
                {[r.customerPhone, r.customerEmail].filter(Boolean).join(" · ")}
              </p>
            </div>
            <div className="text-right text-xs text-text-secondary">
              <p>Requested {when(r.requestedAt)}</p>
              <Link href={`/orders/${r.orderNumber}`} className="text-primary hover:underline">
                Open order #{r.orderNumber} →
              </Link>
            </div>
          </div>

          {/* Progress */}
          {r.status !== "rejected" && (
            <div className="flex items-start justify-between gap-1 rounded-card bg-surface-variant px-3 py-3">
              {STEPS.map((s) => {
                const done = s.done(r);
                return (
                  <div key={s.key} className="flex flex-col items-center gap-1 flex-1 text-center">
                    {done ? (
                      <CheckCircle2 className="w-4 h-4 text-success" />
                    ) : (
                      <Circle className="w-4 h-4 text-text-tertiary" />
                    )}
                    <span className={`text-[10.5px] leading-tight ${done ? "text-success font-medium" : "text-text-tertiary"}`}>
                      {s.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Items */}
            <Section icon={PackageCheck} title="Items being returned">
              {r.items.map((it) => (
                <Row
                  key={it.orderItemId}
                  k={`${it.name}${it.variant ? ` (${it.variant})` : ""} × ${it.qty}`}
                  v={formatINR(it.unitPrice * it.qty)}
                />
              ))}
              <div className="border-t border-divider mt-2 pt-2 space-y-0.5">
                <Row k="Reason" v={r.reason} />
                {r.description && r.status !== "rejected" && <Row k="Customer note" v={r.description} />}
                {r.status === "rejected" && r.description && <Row k="Rejected because" v={r.description} />}
              </div>
              {(r.imagesUrls?.length ?? 0) > 0 && (
                <div className="flex gap-2 mt-3 flex-wrap">
                  {r.imagesUrls!.map((u) => (
                    <a key={u} href={u} target="_blank" rel="noopener noreferrer">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={u} alt="Return photo" className="w-14 h-14 rounded object-cover border border-divider" />
                    </a>
                  ))}
                </div>
              )}
            </Section>

            {/* Pickup */}
            <Section icon={Truck} title="Return pickup">
              <p className="text-text-tertiary text-xs mb-2">From: {r.pickupAddress || "—"}</p>
              {r.pickup?.awb ? (
                <div className="space-y-0.5">
                  <Row k="Courier" v={r.pickup.courierLabel ?? "—"} />
                  <Row k="Return AWB" v={r.pickup.awb} mono />
                  {r.pickup.courierStatus && <Row k="Courier status" v={r.pickup.courierStatus} />}
                  {r.pickup.scheduledAt && <Row k="Scheduled" v={when(r.pickup.scheduledAt)} />}
                  {r.pickup.pickedAt && <Row k="Picked up" v={when(r.pickup.pickedAt)} />}
                  {r.pickup.deliveredAt && <Row k="Received at store" v={when(r.pickup.deliveredAt)} />}
                  {r.pickup.trackingUrl && (
                    <a
                      href={r.pickup.trackingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary text-xs inline-flex items-center gap-1 hover:underline mt-1"
                    >
                      Open tracking page <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  <p className="text-text-tertiary text-[11px] mt-1">
                    The customer sees this AWB in the app instead of the original delivery AWB.
                  </p>
                </div>
              ) : (
                <p className="text-text-secondary text-sm">
                  {r.status === "requested" ? "Approve the return to arrange a pickup." : r.status === "rejected" ? "—" : "No pickup booked yet."}
                </p>
              )}
              {isTest && (
                <p className="text-warning text-xs font-medium mt-1">Test order — no courier. Mark the steps by hand.</p>
              )}
              {r.pickup?.error && !r.pickup.awb && (
                <div className="mt-2">
                  <Note tone="error">Shiprocket: {r.pickup.error}</Note>
                </div>
              )}

              <div className="flex flex-wrap gap-2 mt-3">
                {can("book_pickup") && !isTest && (
                  <button
                    className={btnPrimary}
                    disabled={busy}
                    onClick={() => run("Pickup booked on Shiprocket", () => pickup.mutateAsync({ method: "shiprocket" }))}
                  >
                    <Truck className="w-4 h-4" /> Book pickup (Shiprocket)
                  </button>
                )}
                {can("manual_pickup") && !manualOpen && (
                  <button className={btnSecondary} disabled={busy} onClick={() => setManualOpen(true)}>
                    {r.pickup?.awb ? "Change tracking" : "Enter tracking manually"}
                  </button>
                )}
              </div>
              {manualOpen && (
                <div className="mt-3 space-y-2 rounded-card bg-surface-variant p-3">
                  <select value={courier} onChange={(e) => setCourier(e.target.value)} className={inputCls}>
                    {COURIER_OPTIONS.map((c) => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                  <input
                    value={awb}
                    onChange={(e) => setAwb(e.target.value)}
                    placeholder="Return AWB / tracking number"
                    className={inputCls}
                  />
                  <div className="flex gap-2">
                    <button
                      className={btnPrimary}
                      disabled={busy || awb.trim().length < 3}
                      onClick={async () => {
                        const done = await run("Return tracking saved. The customer can track it now", () =>
                          pickup.mutateAsync({ method: "manual", courier, awb: awb.trim() }),
                        );
                        if (done) setManualOpen(false);
                      }}
                    >
                      Save tracking
                    </button>
                    <button className={btnSecondary} onClick={() => setManualOpen(false)}>Cancel</button>
                  </div>
                </div>
              )}

              {(can("mark_picked") || can("mark_received")) && (
                <div className="border-t border-divider mt-3 pt-3 space-y-2">
                  <p className="text-text-tertiary text-[11px]">
                    {r.pickup?.method === "shiprocket"
                      ? "Updates automatically from Shiprocket scans. Use these if a scan is missing."
                      : "Update these as the parcel moves; the customer is notified at each step."}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    {can("mark_picked") && (
                      <button className={btnSecondary} disabled={busy} onClick={() => run("Marked picked up", () => picked.mutateAsync())}>
                        Mark picked up
                      </button>
                    )}
                    {can("mark_received") && (
                      <>
                        <button
                          className={btnSecondary}
                          disabled={busy}
                          onClick={() => run("Marked received", () => received.mutateAsync({ restock: restockOnReceive }))}
                        >
                          Mark item received
                        </button>
                        <label className="flex items-center gap-1.5 text-xs text-text-secondary">
                          <input
                            type="checkbox"
                            checked={restockOnReceive}
                            onChange={(e) => setRestockOnReceive(e.target.checked)}
                          />
                          Add back to stock
                        </label>
                      </>
                    )}
                  </div>
                </div>
              )}
              {can("restock") && (
                <div className="border-t border-divider mt-3 pt-3 flex items-center justify-between gap-2">
                  <span className="text-xs text-text-secondary">Items checked and resellable?</span>
                  <button className={btnSecondary} disabled={busy} onClick={() => run("Stock updated", () => restock.mutateAsync())}>
                    Add back to stock
                  </button>
                </div>
              )}
              {r.restocked && <p className="text-success text-xs mt-2">Items added back to stock.</p>}
            </Section>
          </div>

          {/* Refund */}
          <Section icon={Wallet} title="Refund">
            <div className="space-y-0.5 mb-2">
              <Row k="Payment" v={`${r.paymentMethod === "cod" ? "Cash on Delivery" : "Online (Razorpay)"} · ${r.paymentStatus ?? "—"}`} />
              <Row k="Items value (after discount)" v={formatINR(r.expectedRefund ?? 0)} />
              <Row k="Still refundable on order" v={formatINR(r.maxRefundable)} />
            </div>

            {r.refunds.map((x) => (
              <div key={x.id} className="rounded-card bg-surface-variant px-3 py-2 mb-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{formatINR(x.amount)}</span>
                  <StatusChip status={refundStatusLabel(x.status, x.method)} />
                </div>
                <p className="text-text-secondary text-xs mt-0.5">
                  {x.method === "razorpay" ? "Razorpay → customer's original payment" : "Manual (UPI / bank)"}
                  {x.reference ? ` · ref ${x.reference}` : ""}
                  {x.createdAt ? ` · ${when(x.createdAt)}` : ""}
                </p>
                {x.status === "processed" && x.bankReference && (
                  <p className="text-text-secondary text-xs mt-0.5">
                    Bank reference (RRN): <span className="font-mono">{x.bankReference}</span>
                  </p>
                )}
                {x.status === "processed" && x.method === "razorpay" && (
                  <p className="text-text-tertiary text-xs mt-0.5">Reaches the customer&apos;s bank in 5–7 working days.</p>
                )}
                {x.failureReason && <p className="text-error text-xs mt-0.5">Failed: {x.failureReason}</p>}
                {x.status === "pending" && (
                  <p className="text-text-tertiary text-xs mt-0.5">
                    Razorpay is processing it (usually minutes; reaches the customer in 5–7 working days). The status
                    is re-checked automatically and turns Processed by Razorpay.
                  </p>
                )}
              </div>
            ))}

            {can("check_refund") && (
              <button className={btnSecondary} disabled={busy} onClick={() => run("Refund status updated", () => checkRefund.mutateAsync())}>
                <RefreshCw className="w-4 h-4" /> Check status with Razorpay
              </button>
            )}

            {can("refund") && (
              <div className="space-y-2 mt-2">
                {r.status !== "item_received" && (
                  <Note>The items haven&apos;t been received back yet. Usually you refund after checking them.</Note>
                )}
                <p className="text-xs text-text-secondary">
                  {r.refundMethod === "razorpay"
                    ? "The money goes back automatically to the card / UPI / wallet the customer paid with."
                    : "Cash on Delivery order: send the money by UPI or bank transfer first, then record it here with the reference."}
                </p>
                <div className="flex flex-wrap gap-2 items-end">
                  <div className="w-36">
                    <label className="block text-xs text-text-secondary mb-1">Amount (₹)</label>
                    <input
                      type="number"
                      min={1}
                      step="0.01"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                  {r.refundMethod === "manual" && (
                    <div className="flex-1 min-w-[180px]">
                      <label className="block text-xs text-text-secondary mb-1">UPI / bank reference</label>
                      <input
                        value={reference}
                        onChange={(e) => setReference(e.target.value)}
                        placeholder="e.g. UTR 4321…"
                        className={inputCls}
                      />
                    </div>
                  )}
                  <button className={btnPrimary} disabled={busy} onClick={onRefund}>
                    <Wallet className="w-4 h-4" />
                    {r.refundMethod === "razorpay" ? "Refund via Razorpay" : "Record manual refund"}
                  </button>
                </div>
              </div>
            )}
            {!r.actions.includes("refund") && r.refunds.length === 0 && (
              <p className="text-text-tertiary text-sm">
                {r.status === "rejected" ? "No refund: the return was rejected." : "Available once the return is approved."}
              </p>
            )}
          </Section>

          {/* Decision */}
          {(can("approve") || can("reject")) && (
            <div className="rounded-card border border-divider p-4 space-y-3">
              <div className="flex flex-wrap gap-2">
                {can("approve") && isTest && (
                  <>
                    <button
                      className={btnPrimary}
                      disabled={busy}
                      onClick={() => run("Return approved", () => approve.mutateAsync({ schedulePickup: false }))}
                    >
                      Approve
                    </button>
                    <span className="self-center text-xs text-warning font-medium">Test order — no courier</span>
                  </>
                )}
                {can("approve") && !isTest && (
                  <>
                    <button
                      className={btnPrimary}
                      disabled={busy}
                      onClick={() => run("Approved and pickup booked", () => approve.mutateAsync({ schedulePickup: true }))}
                    >
                      Approve & book Shiprocket pickup
                    </button>
                    <button
                      className={btnSecondary}
                      disabled={busy}
                      onClick={() => run("Return approved", () => approve.mutateAsync({ schedulePickup: false }))}
                    >
                      Approve only
                    </button>
                  </>
                )}
                {can("reject") && !rejectOpen && (
                  <button className={`${btnSecondary} text-error`} disabled={busy} onClick={() => setRejectOpen(true)}>
                    Reject
                  </button>
                )}
              </div>
              {rejectOpen && (
                <div className="space-y-2">
                  <textarea
                    rows={2}
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Reason shown to the customer"
                    className="bg-surface-variant border border-divider rounded-input px-3 py-2 text-sm w-full resize-none focus:outline-none focus:border-primary"
                  />
                  <div className="flex gap-2">
                    <button
                      className={`${btnPrimary} bg-error hover:bg-error text-white`}
                      disabled={busy || !rejectReason.trim()}
                      onClick={async () => {
                        if (await run("Return rejected", () => reject.mutateAsync({ reason: rejectReason.trim() }))) setRejectOpen(false);
                      }}
                    >
                      Reject return
                    </button>
                    <button className={btnSecondary} onClick={() => setRejectOpen(false)}>Cancel</button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Activity */}
          {r.events.length > 0 && (
            <div>
              <p className="text-text-tertiary text-[11px] uppercase tracking-wide font-medium mb-2">Activity</p>
              <div className="space-y-1.5">
                {[...r.events].reverse().map((e, i) => (
                  <div key={`${e.code}-${i}`} className="flex justify-between gap-3 text-xs">
                    <span className="text-text-primary">
                      {e.label}
                      {e.note ? <span className="text-text-tertiary"> · {e.note}</span> : null}
                    </span>
                    <span className="text-text-tertiary whitespace-nowrap">{when(e.at)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </ModalWrapper>
  );
}
