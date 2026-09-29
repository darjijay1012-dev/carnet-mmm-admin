"use client";

import { useEffect, useState } from "react";
import { Download, Eye, Loader2, Mail, Receipt } from "lucide-react";
import toast from "react-hot-toast";

import {
  AdminOrderDetail,
  downloadOrderInvoice,
  previewOrderInvoice,
  useEmailOrderInvoice,
} from "@/lib/api/orders";

/**
 * Invoice actions for one order: download the PDF, open the printable HTML
 * version, or email it (HTML body + PDF attachment) to the customer or any
 * address the admin types.
 */
export function InvoiceCard({ order }: { order: AdminOrderDetail }) {
  // `internalId` is the stable key; the list id is the human order number.
  const key = order.internalId ?? order.id;
  const available = order.invoiceAvailable ?? order.status !== "Placed";
  const emailInvoice = useEmailOrderInvoice(key);

  const [to, setTo] = useState(order.customerEmail ?? "");
  const [message, setMessage] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [previewing, setPreviewing] = useState(false);

  useEffect(() => {
    setTo(order.customerEmail ?? "");
  }, [order.customerEmail]);

  if (order.status === "Cancelled") return null;

  const onDownload = async () => {
    setDownloading(true);
    try {
      await downloadOrderInvoice(key, order.invoiceNumber);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setDownloading(false);
    }
  };

  const onPreview = async () => {
    setPreviewing(true);
    try {
      await previewOrderInvoice(key);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setPreviewing(false);
    }
  };

  const onEmail = async () => {
    const recipient = to.trim();
    if (recipient && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
      toast.error("Enter a valid email address");
      return;
    }
    try {
      const res = await emailInvoice.mutateAsync({
        to: recipient || undefined,
        message: message.trim() || undefined,
      });
      toast.success(`Invoice ${res.invoiceNumber} sent to ${res.to}`);
      setMessage("");
    } catch (err) {
      toast.error((err as Error).message || "Failed to send invoice");
    }
  };

  const btn =
    "flex-1 inline-flex items-center justify-center gap-1.5 border border-primary text-primary font-medium text-sm rounded-button h-9 px-3 hover:bg-primary-surface transition-colors disabled:opacity-50";

  return (
    <div className="bg-surface rounded-card shadow-card p-5">
      <h3 className="text-text-primary font-semibold text-base mb-1 flex items-center gap-2">
        <Receipt className="w-4 h-4 text-text-secondary" />
        Invoice
      </h3>
      {order.invoiceNumber && (
        <p className="text-text-tertiary text-xs font-mono mb-3">{order.invoiceNumber}</p>
      )}

      {!available ? (
        <p className="text-text-secondary text-sm mt-2">
          {order.invoiceUnavailableReason === "PAYMENT_PENDING"
            ? order.paymentMethod === "COD"
              ? "The invoice is issued once the cash-on-delivery payment is collected. Reconcile the cash under COD to unlock it."
              : "The invoice is issued once the online payment is received. This order has not been paid yet."
            : "The invoice is issued once the order is confirmed. Update the status to Confirmed to generate it."}
        </p>
      ) : (
        <>
          <div className="flex gap-2 mt-2">
            <button onClick={onDownload} disabled={downloading} className={btn}>
              {downloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              PDF
            </button>
            <button onClick={onPreview} disabled={previewing} className={btn}>
              {previewing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Eye className="w-4 h-4" />}
              View / Print
            </button>
          </div>

          <div className="mt-4 space-y-2">
            <label className="text-text-secondary text-xs font-medium block">Email invoice to</label>
            <input
              type="email"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              placeholder="Customer's account email"
              className="bg-surface-variant border border-divider rounded-input px-3 h-9 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-primary w-full"
            />
            <textarea
              rows={2}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Optional message to include…"
              maxLength={1000}
              className="bg-surface-variant border border-divider rounded-input px-3 py-2 text-sm text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-primary w-full resize-none"
            />
            <button
              onClick={onEmail}
              disabled={emailInvoice.isPending}
              className="w-full inline-flex items-center justify-center gap-1.5 bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-9 px-4 transition-colors disabled:opacity-50"
            >
              {emailInvoice.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Mail className="w-4 h-4" />
              )}
              {emailInvoice.isPending ? "Sending…" : "Send Invoice"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
