"use client";

import { useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

import { OrderStatusModal } from "@/components/features/orders/order-status-modal";
import { AdminOrderListRow, useUpdateOrderStatus } from "@/lib/api/orders";
import { useCan } from "@/lib/hooks/use-can";
import { cn } from "@/lib/utils/cn";
import { nextOrderStep, statusWords } from "@/lib/utils/order-status";

/**
 * The one button an order needs now: Confirm order → Mark as packed → Mark as
 * sent → Mark as delivered. The last two ask first; nothing when it is done.
 */
export function NextStepButton({ order, big }: { order: AdminOrderListRow; big?: boolean }) {
  const update = useUpdateOrderStatus(order.id);
  const [asking, setAsking] = useState(false);
  const { can } = useCan();
  const step = nextOrderStep(order);
  if (!step) return null;

  const press = async () => {
    if (step.asks) return setAsking(true);
    try {
      await update.mutateAsync({ status: step.to });
      toast.success(`${order.id}: ${statusWords(step.to)}`);
    } catch (err) {
      toast.error((err as Error).message || "Couldn't save. Try again.");
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={press}
        disabled={update.isPending}
        className={cn(
          "inline-flex items-center justify-center gap-2 rounded-button bg-accent hover:bg-accent-dark text-text-primary font-semibold transition-colors disabled:opacity-60 whitespace-nowrap",
          big ? "h-12 px-6 text-base" : "h-11 px-4 text-sm",
        )}
      >
        {update.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
        {step.button}
        {big && !update.isPending && <ArrowRight className="w-4 h-4" />}
      </button>
      {asking && (
        <OrderStatusModal
          open
          onClose={() => setAsking(false)}
          currentStatus={order.status}
          orderId={order.id}
          currentEta={order.expectedDeliveryAt}
          currentAwb={order.awb}
          step={step.to}
          cashDue={order.paymentMethod === "COD" && order.paymentStatus !== "paid" ? order.total : 0}
          cashOrderId={can("cod:write") ? order.internalId : undefined}
        />
      )}
    </>
  );
}
