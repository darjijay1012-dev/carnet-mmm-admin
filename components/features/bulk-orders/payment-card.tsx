"use client";

import { useEffect, useState } from "react";
import { IndianRupee, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

import {
  BULK_PAYMENT_METHODS,
  BulkPaymentInput,
  BulkPaymentMethod,
  BulkPaymentStatus,
  BulkRequestAdmin,
  useRecordBulkPayment,
} from "@/lib/api/bulk-orders";

import { PaymentChip, cardCls, cardTitleCls, inputCls, inr2, labelCls, primaryBtn, textareaCls } from "./bulk-ui";

const STATUSES: { v: BulkPaymentStatus; l: string }[] = [
  { v: "unpaid", l: "Unpaid" },
  { v: "partial", l: "Partial" },
  { v: "paid", l: "Paid" },
];

interface Draft {
  status: BulkPaymentStatus;
  amountPaid: string;
  method: BulkPaymentMethod | "";
  reference: string;
  paidAt: string;
  note: string;
}

function fromReq(req: BulkRequestAdmin): Draft {
  const p = req.payment;
  return {
    status: p?.status ?? "unpaid",
    amountPaid: p?.amountPaid ? String(p.amountPaid) : "",
    method: p?.method ?? "",
    reference: p?.reference ?? "",
    paidAt: p?.paidAt ? p.paidAt.slice(0, 10) : "",
    note: p?.note ?? "",
  };
}

const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/**
 * Payment is recorded by hand: the customer pays outside the app (UPI, bank
 * transfer, cash, cheque) and the admin notes it here.
 */
export function BulkPaymentCard({ req, canWrite }: { req: BulkRequestAdmin; canWrite: boolean }) {
  const record = useRecordBulkPayment(req.id);
  const [d, setD] = useState<Draft>(() => fromReq(req));
  const saved = JSON.stringify(fromReq(req));
  useEffect(() => setD(JSON.parse(saved) as Draft), [saved]);

  const due = req.invoice?.total ?? req.quote?.total ?? null;
  const amount = d.amountPaid.trim() === "" ? null : Number(d.amountPaid);
  const amountErr =
    d.status === "unpaid"
      ? null
      : amount == null
        ? d.status === "partial"
          ? "Enter the amount received"
          : null
        : !Number.isFinite(amount) || amount <= 0
          ? "Enter an amount above 0"
          : d.status === "partial" && due != null && amount >= due
            ? `Partial should be below the total (${inr2(due)}); choose Paid instead`
            : d.status === "paid" && due != null && amount < due - 0.005
              ? `Paid means the full ${inr2(due)}; choose Partially paid for a smaller amount`
              : null;
  const dirty = JSON.stringify(d) !== saved;
  const disabled = !canWrite;

  const setStatus = (status: BulkPaymentStatus) =>
    setD((prev) => ({
      ...prev,
      status,
      // Paid = paid in full, so it always takes the total; a smaller amount is "Partially paid".
      amountPaid: status === "paid" && due != null ? String(due) : prev.amountPaid,
      paidAt: status !== "unpaid" && !prev.paidAt ? todayIso() : prev.paidAt,
    }));

  const save = async () => {
    if (amountErr) return;
    const body: BulkPaymentInput = { status: d.status };
    if (d.status !== "unpaid") {
      if (amount != null) body.amountPaid = Math.round(amount * 100) / 100;
      if (d.method) body.method = d.method;
      if (d.reference.trim()) body.reference = d.reference.trim();
      if (d.paidAt) body.paidAt = d.paidAt;
    }
    if (d.note.trim()) body.note = d.note.trim();
    try {
      await record.mutateAsync(body);
      toast.success("Payment saved");
    } catch (err) {
      toast.error((err as Error).message || "Could not save the payment");
    }
  };

  const balance = due != null && amount != null && Number.isFinite(amount) ? Math.max(0, due - amount) : null;

  return (
    <div className={cardCls}>
      <div className="flex items-center justify-between mb-1">
        <h3 className={cardTitleCls}>
          <IndianRupee className="w-4 h-4 text-text-secondary" /> Payment
        </h3>
        <PaymentChip status={req.payment?.status} />
      </div>
      <p className="text-[11px] text-text-tertiary mb-3">Recorded by hand. Customers don&apos;t pay for bulk orders in the app.</p>

      <div className="space-y-3">
        <div className="flex items-center bg-surface-variant rounded-input p-0.5 h-9" role="group" aria-label="Payment status">
          {STATUSES.map((s) => {
            const active = d.status === s.v;
            return (
              <button
                key={s.v}
                type="button"
                disabled={disabled}
                aria-pressed={active}
                onClick={() => setStatus(s.v)}
                className={`flex-1 h-8 rounded-input text-xs font-medium transition-colors ${
                  active ? "bg-surface text-text-primary shadow-card" : "text-text-secondary hover:text-text-primary"
                }`}
              >
                {s.l}
              </button>
            );
          })}
        </div>

        {d.status !== "unpaid" && (
          <>
            <div>
              <label className={labelCls} htmlFor="pay-amount">Amount received (₹)</label>
              <input
                id="pay-amount"
                value={d.amountPaid}
                disabled={disabled}
                inputMode="decimal"
                onChange={(e) => setD({ ...d, amountPaid: e.target.value.replace(/[^0-9.]/g, "") })}
                placeholder={due != null ? String(due) : "0"}
                className={`${inputCls} ${amountErr ? "border-error" : ""}`}
              />
              {amountErr ? (
                <p className="text-error text-[11px] mt-1">{amountErr}</p>
              ) : (
                due != null && (
                  <p className="text-text-tertiary text-[11px] mt-1">
                    Total {inr2(due)}
                    {balance != null && balance > 0 ? ` · balance ${inr2(balance)}` : ""}
                  </p>
                )
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={labelCls} htmlFor="pay-method">Method</label>
                <select
                  id="pay-method"
                  value={d.method}
                  disabled={disabled}
                  onChange={(e) => setD({ ...d, method: e.target.value as BulkPaymentMethod | "" })}
                  className={inputCls}
                >
                  <option value="">Select…</option>
                  {BULK_PAYMENT_METHODS.map((m) => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls} htmlFor="pay-date">Paid on</label>
                <input
                  id="pay-date"
                  type="date"
                  value={d.paidAt}
                  max={todayIso()}
                  disabled={disabled}
                  onChange={(e) => setD({ ...d, paidAt: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>
            <div>
              <label className={labelCls} htmlFor="pay-ref">Reference</label>
              <input
                id="pay-ref"
                value={d.reference}
                disabled={disabled}
                maxLength={120}
                onChange={(e) => setD({ ...d, reference: e.target.value })}
                placeholder="UTR / UPI ref / cheque no."
                className={inputCls}
              />
            </div>
          </>
        )}

        <div>
          <label className={labelCls} htmlFor="pay-note">Note</label>
          <textarea
            id="pay-note"
            rows={2}
            value={d.note}
            disabled={disabled}
            maxLength={1000}
            onChange={(e) => setD({ ...d, note: e.target.value })}
            placeholder="e.g. 50% advance received, rest on delivery"
            className={textareaCls}
          />
        </div>

        {canWrite && (
          <button onClick={save} disabled={!dirty || !!amountErr || record.isPending} className={`${primaryBtn} w-full`}>
            {record.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
            {record.isPending ? "Saving…" : "Save payment"}
          </button>
        )}
      </div>
    </div>
  );
}
