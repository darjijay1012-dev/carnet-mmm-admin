"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ChevronLeft, Package, Phone, Mail, MapPin, Truck, CreditCard,
  FileText, CheckCircle2, Circle, Clock, Loader2, RotateCcw,
} from "lucide-react";
import { useCan } from "@/lib/hooks/use-can";
import toast from "react-hot-toast";

import { StatusChip } from "@/components/shared/status-chip";
import { EmptyState } from "@/components/shared/empty-state";
import { NextStepButton } from "@/components/features/orders/next-step-button";
import { OrderStatusModal } from "@/components/features/orders/order-status-modal";
import { InvoiceCard } from "@/components/features/orders/invoice-card";
import { ShipmentCard } from "@/components/features/orders/shipment-card";
import { RefundsCard } from "@/components/features/orders/refunds-card";
import { BulkBadge, BulkOrderCard } from "@/components/features/orders/bulk-order-card";
import {
  AdminOrderStatus,
  useAdminOrderDetail,
  useUpdateOrderInternalNote,
} from "@/lib/api/orders";
import { formatINR } from "@/lib/utils/currency";
import { formatDate, formatWhen } from "@/lib/utils/date";
import { nextOrderStep, orderStatusLabel, statusWords } from "@/lib/utils/order-status";

const STATUS_STEPS: AdminOrderStatus[] = [
  "Placed",
  "Confirmed",
  "Packed",
  "Dispatched",
  "Out for Delivery",
  "Delivered",
];

function getStepIndex(status: AdminOrderStatus): number {
  if (status === "Cancelled") return -1;
  if (status === "Return Requested") return 5;
  return STATUS_STEPS.indexOf(status);
}

export default function OrderDetailPage() {
  const params = useParams();
  const orderId = params.id as string;
  const [statusModalOpen, setStatusModalOpen] = useState(false);

  const { data: order, isLoading, isError, error } = useAdminOrderDetail(orderId);
  const updateNote = useUpdateOrderInternalNote(orderId);
  const { can } = useCan();
  const canWrite = can("orders:write");
  const [noteDraft, setNoteDraft] = useState("");

  useEffect(() => {
    if (order?.internalNote != null) setNoteDraft(order.internalNote);
  }, [order?.internalNote]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-64">
        <Loader2 className="w-6 h-6 text-text-tertiary animate-spin" />
        <p className="text-text-tertiary text-sm mt-3">Loading order…</p>
      </div>
    );
  }

  if (isError || !order) {
    return (
      <EmptyState
        title="Order not found"
        description={isError ? (error as Error).message : orderId}
        action={
          <Link href="/orders" className="text-accent text-sm font-medium hover:underline">
            ← Back to orders
          </Link>
        }
      />
    );
  }

  const currentStepIndex = getStepIndex(order.status);
  const orderAmount = (amount: number) => formatINR(amount, order.orderType === "bulk" ? 2 : 0);
  const ret = order.returnRequest;
  const openReturnId = ret && !["rejected", "refunded"].includes(ret.status) ? ret.id : null;
  const step = openReturnId ? null : nextOrderStep(order);

  const handleSaveNote = async () => {
    try {
      await updateNote.mutateAsync(noteDraft);
      toast.success("Note saved");
    } catch (err) {
      toast.error((err as Error).message || "Couldn't save the note");
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-3 flex-wrap mb-4">
        <div className="flex items-center gap-3">
          <Link
            href="/orders"
            aria-label="Back to orders"
            className="w-11 h-11 flex items-center justify-center text-text-secondary hover:text-text-primary transition-colors rounded-lg border border-divider bg-surface"
          >
            <ChevronLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-x-3 gap-y-1 flex-wrap">
              <h1 className="text-text-primary font-semibold text-xl">{order.id}</h1>
              <StatusChip status={orderStatusLabel(order)} size="md" />
              {order.orderType === "bulk" && <BulkBadge size="md" />}
              {order.isTest && (
                <span
                  title="Test Mode order: never shipped, not counted in revenue"
                  className="text-xs font-bold px-2 py-0.5 rounded-pill bg-warning text-white"
                >
                  TEST{order.testGateway ? " · no real money" : " · LIVE money"}
                </span>
              )}
            </div>
            <p className="text-text-secondary text-sm mt-0.5">{formatWhen(order.date)}</p>
          </div>
        </div>
        {canWrite && (
          <button
            onClick={() => setStatusModalOpen(true)}
            className="border border-divider bg-surface text-text-primary font-medium text-sm rounded-button h-11 px-4 hover:bg-surface-variant transition-colors"
          >
            Change status or cancel
          </button>
        )}
      </div>

      {step && canWrite && (
        <div className="bg-accent-light rounded-card p-4 lg:p-5 mb-4 flex items-center justify-between gap-4 flex-wrap">
          <div className="min-w-0">
            <p className="text-accent-dark text-sm font-semibold">Do this next</p>
            <p className="text-text-primary text-base mt-0.5">{step.hint}</p>
          </div>
          <NextStepButton order={order} big />
        </div>
      )}

      {order.status !== "Cancelled" && (
        <div className="bg-surface rounded-card shadow-card px-2 py-5 lg:p-5 mb-4">
          <div className="flex items-start justify-between relative">
            <div className="absolute top-4 left-4 right-4 h-0.5 bg-divider z-0" />
            {STATUS_STEPS.map((step, idx) => {
              const done = idx < currentStepIndex;
              const active = idx === currentStepIndex;
              return (
                <div key={step} className="flex flex-col items-center gap-2 z-10 flex-1">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-colors ${
                      done
                        ? "bg-success border-success"
                        : active
                        ? "bg-accent border-accent"
                        : "bg-surface border-divider"
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="w-4 h-4 text-white" />
                    ) : active ? (
                      <Clock className="w-3.5 h-3.5 text-text-primary" />
                    ) : (
                      <Circle className="w-3.5 h-3.5 text-text-tertiary" />
                    )}
                  </div>
                  <span
                    className={`text-xs font-medium text-center leading-tight max-w-[72px] ${
                      done ? "text-success" : active ? "text-accent" : "text-text-tertiary"
                    }`}
                  >
                    {statusWords(step)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4 min-w-0">
          <div className="bg-surface rounded-card shadow-card p-5">
            <h3 className="text-text-primary font-semibold text-base mb-4 flex items-center gap-2">
              <Package className="w-4 h-4 text-text-secondary" />
              What they ordered
            </h3>
            <table className="w-full max-sm:[&_:is(td,th)]:px-1.5">
              <thead>
                <tr className="bg-surface-variant">
                  <th className="text-left text-text-secondary font-medium text-xs uppercase tracking-wider px-3 h-9">Product</th>
                  <th className="text-center text-text-secondary font-medium text-xs uppercase tracking-wider px-3 h-9">Qty</th>
                  <th className="text-right text-text-secondary font-medium text-xs uppercase tracking-wider px-3 h-9 hidden sm:table-cell">Price</th>
                  <th className="text-right text-text-secondary font-medium text-xs uppercase tracking-wider px-3 h-9">Total</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item, idx) => (
                  <tr key={`${item.productId}-${idx}`} className="border-b border-divider h-[52px]">
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-3">
                        {item.imageUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={item.imageUrl} alt="" className="w-12 h-12 rounded-lg object-cover bg-surface-variant flex-shrink-0" />
                        )}
                        <div className="min-w-0">
                          <p className="text-text-primary text-[15px] font-medium">{item.name}</p>
                          {item.variant && <p className="text-text-primary text-sm">{item.variant}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-3 text-center text-text-primary text-base font-semibold">{item.qty}</td>
                    <td className="px-3 text-right text-text-secondary text-sm hidden sm:table-cell">{orderAmount(item.unitPrice)}</td>
                    <td className="px-3 text-right text-text-primary font-semibold text-sm">{orderAmount(item.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="mt-4 space-y-2 pt-3 border-t border-divider">
              <div className="flex justify-between text-sm">
                <span className="text-text-secondary">Items</span>
                <span className="text-text-primary">
                  {orderAmount(order.items.reduce((s, i) => s + i.total, 0))}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-text-secondary">Delivery</span>
                <span className="text-text-primary">
                  {(order.deliveryCharge ?? 0) === 0 ? "FREE" : orderAmount(order.deliveryCharge ?? 0)}
                </span>
              </div>
              {(order.discount ?? 0) > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-text-secondary">{order.orderType === "bulk" ? "Bulk discount" : "Discount"}</span>
                  <span className="text-success">−{orderAmount(order.discount ?? 0)}</span>
                </div>
              )}
              <div className="flex justify-between font-semibold text-base pt-2 border-t border-divider">
                <span className="text-text-primary">Total</span>
                <span className="text-text-primary">{orderAmount(order.total)}</span>
              </div>
            </div>
          </div>

          <div className="bg-surface rounded-card shadow-card p-5">
            <h3 className="text-text-primary font-semibold text-base mb-4">What happened so far</h3>
            {order.timeline.length === 0 ? (
              <p className="text-text-tertiary text-sm">Nothing yet.</p>
            ) : (
              <div className="space-y-4">
                {order.timeline.map((event, idx) => (
                  <div key={idx} className="flex items-start gap-3">
                    <div className="flex flex-col items-center">
                      <div className={`w-2.5 h-2.5 rounded-full mt-1 flex-shrink-0 ${idx === 0 ? "bg-accent" : "bg-divider"}`} />
                      {idx < order.timeline.length - 1 && (
                        <div className="w-0.5 h-8 bg-divider mt-1" />
                      )}
                    </div>
                    <div className="flex-1 pb-1">
                      <p className="text-text-primary text-sm font-medium">{statusWords(event.action)}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-text-tertiary text-xs">
                          {event.timestamp ? formatWhen(event.timestamp) : "Not yet"}
                        </span>
                        {event.by && event.by !== "System" && (
                          <>
                            <span className="text-text-tertiary text-xs">·</span>
                            <span className="text-text-tertiary text-xs">{event.by}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-surface rounded-card shadow-card p-5">
            <h3 className="text-text-primary font-semibold text-base mb-3 flex items-center gap-2">
              <Phone className="w-4 h-4 text-text-secondary" />
              Customer
            </h3>
            <p className="text-text-primary font-semibold text-sm">{order.customer}</p>
            <div className="mt-2 space-y-1.5">
              <div className="flex items-center gap-2 text-text-secondary text-sm">
                <Phone className="w-3.5 h-3.5 text-text-tertiary flex-shrink-0" />
                {order.customerPhone ? (
                  <a href={`tel:${order.customerPhone}`} className="h-11 inline-flex items-center text-primary text-base font-medium hover:underline">
                    {order.customerPhone}
                  </a>
                ) : (
                  "No phone number"
                )}
              </div>
              {order.customerEmail && (
                <div className="flex items-center gap-2 text-text-secondary text-sm">
                  <Mail className="w-3.5 h-3.5 text-text-tertiary flex-shrink-0" />
                  {order.customerEmail}
                </div>
              )}
            </div>
          </div>

          <BulkOrderCard order={order} />

          <div className="bg-surface rounded-card shadow-card p-5">
            <h3 className="text-text-primary font-semibold text-base mb-3 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-text-secondary" />
              Deliver to
            </h3>
            <p className="text-text-primary text-sm leading-relaxed">{order.address}</p>
            {order.zone && order.zone !== "—" && <p className="text-text-secondary text-xs mt-2">Area: {order.zone}</p>}
          </div>

          {ret && (
            <div className="bg-surface rounded-card shadow-card p-5">
              <h3 className="text-text-primary font-semibold text-base mb-3 flex items-center gap-2">
                <RotateCcw className="w-4 h-4 text-text-secondary" />
                Return
              </h3>
              <div className="space-y-2">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-text-secondary">Status</span>
                  <StatusChip status={ret.statusLabel === "Return Declined" ? "Rejected" : ret.statusLabel} />
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-text-secondary">Reason</span>
                  <span className="text-text-primary text-right">{ret.reason}</span>
                </div>
                {ret.pickup ? (
                  <div className="flex justify-between text-sm">
                    <span className="text-text-secondary">Return tracking number</span>
                    <span className="text-text-primary font-mono text-xs text-right">
                      {ret.pickup.awb}
                      {ret.pickup.courierLabel ? ` · ${ret.pickup.courierLabel}` : ""}
                    </span>
                  </div>
                ) : (
                  openReturnId && <p className="text-text-tertiary text-xs">Pickup is not booked yet.</p>
                )}
                <Link
                  href={`/returns?open=${ret.id}`}
                  className="block text-center border border-primary text-primary font-medium text-sm rounded-button h-9 leading-9 hover:bg-primary-surface transition-colors"
                >
                  Open the return
                </Link>
              </div>
            </div>
          )}

          {order.awb && (
            <div className="bg-surface rounded-card shadow-card p-5">
              <h3 className="text-text-primary font-semibold text-base mb-3 flex items-center gap-2">
                <Truck className="w-4 h-4 text-text-secondary" />
                {ret ? "First delivery" : "Parcel"}
              </h3>
              {openReturnId && (
                <p className="text-text-tertiary text-xs mb-2">
                  The customer does not see this while the return is open.
                </p>
              )}
              <div className="space-y-2">
                {order.courierLabel && (
                  <div className="flex justify-between text-sm">
                    <span className="text-text-secondary">Courier</span>
                    <span className="text-text-primary">{order.courierLabel}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm">
                  <span className="text-text-secondary">Tracking number</span>
                  <span className="text-text-primary font-mono text-xs">{order.awb}</span>
                </div>
                {order.trackingUrl && (
                  <div className="flex justify-between text-sm">
                    <span className="text-text-secondary">Where is it?</span>
                    <a
                      href={order.trackingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline text-xs"
                    >
                      Open tracking page
                    </a>
                  </div>
                )}
                {order.agent && (
                  <div className="flex justify-between text-sm">
                    <span className="text-text-secondary">Delivery person</span>
                    <span className="text-text-primary">{order.agent}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="bg-surface rounded-card shadow-card p-5">
            <h3 className="text-text-primary font-semibold text-base mb-3 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-text-secondary" />
              Payment
            </h3>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-text-secondary">Paid by</span>
                <span className="text-text-primary font-medium">{order.paymentMethod === "COD" ? "Cash on delivery" : order.paymentMethod}</span>
              </div>
              {order.razorpayId && (
                <div className="flex justify-between text-sm">
                  <span className="text-text-secondary">Payment number</span>
                  <span className="text-text-tertiary font-mono text-xs">{order.razorpayId}</span>
                </div>
              )}
              {order.date && (
                <div className="flex justify-between text-sm">
                  <span className="text-text-secondary">Ordered</span>
                  <span className="text-text-primary">{formatDate(order.date)}</span>
                </div>
              )}
            </div>
          </div>

          {/* Refund and shipment actions need orders:write; read-only roles see them disabled. */}
          <fieldset disabled={!canWrite} className="min-w-0 border-0 p-0 m-0 space-y-4">
            <RefundsCard order={order} orderKey={orderId} />

            <ShipmentCard order={order} orderKey={orderId} />
          </fieldset>

          <InvoiceCard order={order} />

          <div className="bg-surface rounded-card shadow-card p-5">
            <h3 className="text-text-primary font-semibold text-base mb-3 flex items-center gap-2">
              <FileText className="w-4 h-4 text-text-secondary" />
              Private note
            </h3>
            <textarea
              rows={3}
              value={noteDraft}
              readOnly={!canWrite}
              maxLength={2000}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="Only you and your staff can see it"
              className="bg-surface-variant border border-divider rounded-input px-3 py-2 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-primary w-full font-normal resize-none"
            />
            {canWrite && (
              <button
                onClick={handleSaveNote}
                disabled={updateNote.isPending || noteDraft === (order.internalNote ?? "")}
                className="mt-2 border border-primary text-primary font-medium text-sm rounded-button h-11 px-4 hover:bg-primary-surface transition-colors w-full disabled:opacity-50"
              >
                {updateNote.isPending ? "Saving…" : "Save note"}
              </button>
            )}
          </div>
        </div>
      </div>

      <OrderStatusModal
        open={statusModalOpen}
        onClose={() => setStatusModalOpen(false)}
        currentStatus={order.status}
        orderId={order.id}
        openReturnId={openReturnId}
        currentEta={order.expectedDeliveryAt}
        currentAwb={order.awb}
      />
    </div>
  );
}
