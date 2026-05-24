"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, Package, Phone, Mail, MapPin, Truck, CreditCard, FileText, CheckCircle2, Circle, Clock } from "lucide-react";
import { StatusChip } from "@/components/shared/status-chip";
import { OrderStatusModal } from "@/components/features/orders/order-status-modal";
import { formatINR } from "@/lib/utils/currency";
import { formatDate } from "@/lib/utils/date";
import { mockOrders } from "@/lib/mock/orders";
import { OrderStatus } from "@/lib/types/common";

const STATUS_STEPS: OrderStatus[] = ["Placed", "Confirmed", "Packed", "Dispatched", "Out for Delivery", "Delivered"];

function getStepIndex(status: OrderStatus): number {
  if (status === "Cancelled") return -1;
  if (status === "Return Requested") return 5;
  return STATUS_STEPS.indexOf(status);
}

export default function OrderDetailPage() {
  const params = useParams();
  const orderId = params.id as string;
  const [statusModalOpen, setStatusModalOpen] = useState(false);

  const order = mockOrders.find((o) => o.id === orderId);

  if (!order) {
    return (
      <div className="flex flex-col items-center justify-center h-64">
        <p className="text-text-secondary text-lg font-medium">Order not found</p>
        <p className="text-text-tertiary text-sm mt-1">{orderId}</p>
        <Link href="/orders" className="mt-4 text-accent text-sm font-medium hover:underline">
          ← Back to Orders
        </Link>
      </div>
    );
  }

  const currentStepIndex = getStepIndex(order.status);
  const subtotal = order.items.reduce((s, i) => s + i.total, 0);

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Link href="/orders">
            <button className="text-text-tertiary hover:text-text-primary transition-colors p-1 rounded-lg border border-divider">
              <ChevronLeft className="w-5 h-5" />
            </button>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-text-secondary text-sm">Orders</span>
              <span className="text-text-tertiary text-sm">›</span>
              <span className="text-text-primary text-sm font-medium">{order.id}</span>
            </div>
            <div className="flex items-center gap-3 mt-1">
              <h1 className="text-text-primary font-semibold text-xl">{order.id}</h1>
              <StatusChip status={order.status} size="md" />
            </div>
          </div>
        </div>
        <button
          onClick={() => setStatusModalOpen(true)}
          className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-11 px-5 transition-colors"
        >
          Update Status
        </button>
      </div>

      {/* Status Stepper */}
      {order.status !== "Cancelled" && (
        <div className="bg-surface rounded-card shadow-card p-5 mb-4">
          <div className="flex items-center justify-between relative">
            {/* connector line */}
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
                    {step}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Main content */}
      <div className="grid grid-cols-3 gap-4">
        {/* LEFT: Items + Summary + Timeline */}
        <div className="col-span-2 space-y-4">
          {/* Items */}
          <div className="bg-surface rounded-card shadow-card p-5">
            <h3 className="text-text-primary font-semibold text-base mb-4 flex items-center gap-2">
              <Package className="w-4 h-4 text-text-secondary" />
              Order Items
            </h3>
            <table className="w-full">
              <thead>
                <tr className="bg-surface-variant">
                  <th className="text-left text-text-secondary font-medium text-xs uppercase tracking-wider px-3 h-9">Product</th>
                  <th className="text-center text-text-secondary font-medium text-xs uppercase tracking-wider px-3 h-9">Qty</th>
                  <th className="text-right text-text-secondary font-medium text-xs uppercase tracking-wider px-3 h-9">Unit Price</th>
                  <th className="text-right text-text-secondary font-medium text-xs uppercase tracking-wider px-3 h-9">Total</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item, idx) => (
                  <tr key={idx} className="border-b border-divider h-[52px]">
                    <td className="px-3">
                      <p className="text-text-primary text-sm font-medium">{item.name}</p>
                      {item.variant && (
                        <p className="text-text-tertiary text-xs">{item.variant}</p>
                      )}
                    </td>
                    <td className="px-3 text-center text-text-secondary text-sm">{item.qty}</td>
                    <td className="px-3 text-right text-text-secondary text-sm">{formatINR(item.unitPrice)}</td>
                    <td className="px-3 text-right text-text-primary font-semibold text-sm">{formatINR(item.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Price Summary */}
            <div className="mt-4 space-y-2 pt-3 border-t border-divider">
              <div className="flex justify-between text-sm">
                <span className="text-text-secondary">Subtotal</span>
                <span className="text-text-primary">{formatINR(subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-text-secondary">Delivery Charge</span>
                <span className="text-text-primary">{order.deliveryCharge === 0 ? "FREE" : formatINR(order.deliveryCharge)}</span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-text-secondary">Discount</span>
                  <span className="text-success">−{formatINR(order.discount)}</span>
                </div>
              )}
              <div className="flex justify-between font-semibold text-base pt-2 border-t border-divider">
                <span className="text-text-primary">Total</span>
                <span className="text-text-primary">{formatINR(order.total)}</span>
              </div>
            </div>
          </div>

          {/* Activity Timeline */}
          <div className="bg-surface rounded-card shadow-card p-5">
            <h3 className="text-text-primary font-semibold text-base mb-4">Activity Timeline</h3>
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
                    <p className="text-text-primary text-sm font-medium">{event.action}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-text-tertiary text-xs">{event.timestamp}</span>
                      <span className="text-text-tertiary text-xs">·</span>
                      <span className="text-text-tertiary text-xs">{event.by}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Internal Note */}
          {order.internalNote && (
            <div className="bg-warning-surface rounded-card border border-warning/30 p-4">
              <p className="text-warning text-xs font-medium uppercase tracking-wide mb-1">Internal Note</p>
              <p className="text-text-primary text-sm">{order.internalNote}</p>
            </div>
          )}
        </div>

        {/* RIGHT: Cards */}
        <div className="space-y-4">
          {/* Customer Info */}
          <div className="bg-surface rounded-card shadow-card p-5">
            <h3 className="text-text-primary font-semibold text-base mb-3 flex items-center gap-2">
              <Phone className="w-4 h-4 text-text-secondary" />
              Customer
            </h3>
            <p className="text-text-primary font-semibold text-sm">{order.customer}</p>
            <div className="mt-2 space-y-1.5">
              <div className="flex items-center gap-2 text-text-secondary text-sm">
                <Phone className="w-3.5 h-3.5 text-text-tertiary flex-shrink-0" />
                {order.customerPhone}
              </div>
              <div className="flex items-center gap-2 text-text-secondary text-sm">
                <Mail className="w-3.5 h-3.5 text-text-tertiary flex-shrink-0" />
                {order.customerEmail}
              </div>
            </div>
          </div>

          {/* Delivery Address */}
          <div className="bg-surface rounded-card shadow-card p-5">
            <h3 className="text-text-primary font-semibold text-base mb-3 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-text-secondary" />
              Delivery Address
            </h3>
            <p className="text-text-secondary text-sm leading-relaxed">{order.address}</p>
            <p className="text-text-tertiary text-xs mt-2">Zone: {order.zone}</p>
          </div>

          {/* AWB / Tracking */}
          {order.awb && (
            <div className="bg-surface rounded-card shadow-card p-5">
              <h3 className="text-text-primary font-semibold text-base mb-3 flex items-center gap-2">
                <Truck className="w-4 h-4 text-text-secondary" />
                Shipment
              </h3>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-text-secondary">AWB</span>
                  <span className="text-text-primary font-mono text-xs">{order.awb}</span>
                </div>
                {order.agent && (
                  <div className="flex justify-between text-sm">
                    <span className="text-text-secondary">Agent</span>
                    <span className="text-text-primary">{order.agent}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Payment */}
          <div className="bg-surface rounded-card shadow-card p-5">
            <h3 className="text-text-primary font-semibold text-base mb-3 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-text-secondary" />
              Payment
            </h3>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-text-secondary">Method</span>
                <span className="text-text-primary font-medium">{order.paymentMethod}</span>
              </div>
              {order.razorpayId && (
                <div className="flex justify-between text-sm">
                  <span className="text-text-secondary">Gateway ID</span>
                  <span className="text-text-tertiary font-mono text-xs">{order.razorpayId}</span>
                </div>
              )}
              <div className="flex justify-between text-sm">
                <span className="text-text-secondary">Ordered</span>
                <span className="text-text-primary">{formatDate(order.date)}</span>
              </div>
            </div>
          </div>

          {/* Internal Note Input */}
          <div className="bg-surface rounded-card shadow-card p-5">
            <h3 className="text-text-primary font-semibold text-base mb-3 flex items-center gap-2">
              <FileText className="w-4 h-4 text-text-secondary" />
              Internal Note
            </h3>
            <textarea
              rows={3}
              placeholder="Add a private note about this order…"
              defaultValue={order.internalNote ?? ""}
              className="bg-surface-variant border border-divider rounded-input px-3 py-2 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-primary w-full font-normal resize-none"
            />
            <button className="mt-2 border border-primary text-primary font-medium text-sm rounded-button h-9 px-4 hover:bg-primary-surface transition-colors w-full">
              Save Note
            </button>
          </div>
        </div>
      </div>

      {/* Update Status Modal */}
      <OrderStatusModal
        open={statusModalOpen}
        onClose={() => setStatusModalOpen(false)}
        currentStatus={order.status}
        orderId={order.id}
      />
    </div>
  );
}
