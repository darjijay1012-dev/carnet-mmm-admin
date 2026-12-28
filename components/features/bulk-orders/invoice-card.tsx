"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Eye,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Receipt,
  RefreshCw,
  Send,
  Smartphone,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";

import { ModalWrapper } from "@/components/shared/modal-wrapper";
import {
  BulkRequestAdmin,
  BulkSendResult,
  downloadBulkInvoice,
  previewBulkInvoice,
  useGenerateBulkInvoice,
  useSendBulkInvoice,
} from "@/lib/api/bulk-orders";

import { EditBillingModal } from "./detail-cards";
import { accentBtn, cardCls, cardTitleCls, formatDateTime, ghostBtn, inr2, outlineBtn, primaryBtn } from "./bulk-ui";

const QUOTE_EVENT = /quote/i;
const SEND_EVENT = /sen[dt]/i;

/** The quote was saved after the current invoice was issued, or the totals differ. */
export function invoiceIsStale(req: BulkRequestAdmin): boolean {
  if (!req.invoice || !req.quote) return false;
  if (Math.abs((req.invoice.total ?? 0) - (req.quote.total ?? 0)) > 0.005) return true;
  const issued = new Date(req.invoice.issuedAt).getTime();
  return (req.events ?? []).some((e) => QUOTE_EVENT.test(e.code) && new Date(e.at).getTime() > issued + 1000);
}

const sentViaText = (v: string[] | string | null | undefined) => (Array.isArray(v) ? v.join(", ") : v ?? "");

export function BulkInvoiceCard({
  req,
  canWrite,
  quoteDirty,
}: {
  req: BulkRequestAdmin;
  canWrite: boolean;
  /** The quote editor has unsaved edits. */
  quoteDirty: boolean;
}) {
  const generate = useGenerateBulkInvoice(req.id);
  const [previewing, setPreviewing] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [sendOpen, setSendOpen] = useState(false);
  const [lastSend, setLastSend] = useState<BulkSendResult | null>(null);
  const [billingOpen, setBillingOpen] = useState(false);
  // GST needs the place of supply: Gujarat → CGST+SGST, elsewhere → IGST.
  const billingState = (req.billing?.address?.state ?? "").trim();

  const inv = req.invoice;
  const stale = invoiceIsStale(req);
  const cancelled = req.status === "cancelled";
  const hasLines = (req.quote?.lines?.length ?? 0) > 0;
  const sendHistory = [...(req.events ?? [])]
    .filter((e) => SEND_EVENT.test(e.code))
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

  const onGenerate = async () => {
    try {
      const res = await generate.mutateAsync();
      toast.success(
        inv ? `Invoice ${res.invoice?.number ?? ""} regenerated (rev ${res.invoice?.revision ?? "?"})` : `Invoice ${res.invoice?.number ?? ""} generated`,
      );
      for (const w of res.warnings ?? []) {
        if (w === "SELLER_GSTIN_MISSING") {
          toast.error(
            "The store's GSTIN isn't set, so the invoice shows no seller GSTIN. Add it under Settings → Tax, then regenerate.",
            { duration: 8000 },
          );
        } else if (w === "INVOICE_STORAGE_UNAVAILABLE") {
          toast("The PDF couldn't be stored; it will be rebuilt each time it is downloaded.", { duration: 6000 });
        }
      }
    } catch (err) {
      toast.error((err as Error).message || "Could not generate the invoice");
    }
  };

  const onPreview = async () => {
    setPreviewing(true);
    try {
      await previewBulkInvoice(req.id);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setPreviewing(false);
    }
  };

  const onDownload = async () => {
    setDownloading(true);
    try {
      await downloadBulkInvoice(req.id, inv?.number);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setDownloading(false);
    }
  };

  const generateBlockedReason = cancelled
    ? "This request is cancelled."
    : !req.quote || !hasLines
      ? "Save a quote with at least one priced line first."
      : quoteDirty
        ? "Save the quote first: the invoice is built from the saved quote."
        : !billingState
          ? "Add the billing address (state) first."
          : null;

  return (
    <div className={cardCls}>
      <h3 className={`${cardTitleCls} mb-1`}>
        <Receipt className="w-4 h-4 text-text-secondary" /> GST invoice
      </h3>

      {!inv ? (
        <>
          <p className="text-text-secondary text-sm mt-2">No invoice yet. It is generated from the saved quote and numbered once.</p>
          {!billingState && !cancelled && (
            <div className="mt-3 rounded-lg border border-warning/40 bg-warning-surface px-3 py-2.5 text-[12.5px] text-text-primary">
              <p className="flex items-start gap-1.5 font-medium">
                <AlertTriangle className="w-4 h-4 text-warning flex-shrink-0 mt-0.5" />
                Billing state is needed for the GST invoice
              </p>
              <p className="text-text-secondary mt-1">
                The state decides CGST + SGST (Gujarat) or IGST (other states) and is printed as the Place of Supply.
              </p>
              {canWrite && (
                <button onClick={() => setBillingOpen(true)} className={`${outlineBtn} mt-2`}>
                  <MapPin className="w-4 h-4" /> Add billing address
                </button>
              )}
            </div>
          )}
          {billingOpen && <EditBillingModal req={req} onClose={() => setBillingOpen(false)} />}
          {canWrite && (
            <>
              <button onClick={onGenerate} disabled={!!generateBlockedReason || generate.isPending} className={`${accentBtn} w-full mt-3`}>
                {generate.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Receipt className="w-4 h-4" />}
                {generate.isPending ? "Generating…" : "Generate invoice"}
              </button>
              {generateBlockedReason && <p className="text-[11px] text-text-tertiary mt-1.5">{generateBlockedReason}</p>}
            </>
          )}
        </>
      ) : (
        <>
          <div className="mt-2 space-y-1.5 text-sm">
            <div className="flex justify-between gap-3">
              <span className="text-text-secondary">Number</span>
              <span className="font-mono text-xs text-text-primary">{inv.number}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-text-secondary">Revision</span>
              <span className="text-text-primary">{inv.revision}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-text-secondary">Issued</span>
              <span className="text-text-primary">{formatDateTime(inv.issuedAt)}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-text-secondary">Invoice total</span>
              <span className="text-text-primary font-semibold">{inr2(inv.total)}</span>
            </div>
          </div>

          {(stale || quoteDirty) && (
            <div className="flex gap-2 bg-warning-surface text-accent-dark rounded-input px-3 py-2 text-xs mt-3">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <p>
                {quoteDirty
                  ? "The quote has unsaved changes. Save it, then regenerate the invoice."
                  : "The quote changed after this invoice was issued. Regenerate before sending."}
              </p>
            </div>
          )}

          <div className="flex gap-2 mt-3">
            <button onClick={onPreview} disabled={previewing} className={`${outlineBtn} flex-1`}>
              {previewing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Eye className="w-4 h-4" />} Preview
            </button>
            <button onClick={onDownload} disabled={downloading} className={`${outlineBtn} flex-1`}>
              {downloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />} PDF
            </button>
          </div>

          {canWrite && (
            <>
              <button
                onClick={onGenerate}
                disabled={!!generateBlockedReason || generate.isPending}
                className={`${stale ? accentBtn : ghostBtn} w-full mt-2 h-9`}
              >
                {generate.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                {generate.isPending ? "Regenerating…" : "Regenerate invoice"}
              </button>
              <button
                onClick={() => setSendOpen(true)}
                disabled={cancelled || stale || quoteDirty}
                title={stale || quoteDirty ? "Regenerate the invoice first" : undefined}
                className={`${primaryBtn} w-full mt-2`}
              >
                <Send className="w-4 h-4" /> Send to customer
              </button>
            </>
          )}

          {lastSend && <SendResult result={lastSend} />}

          <div className="mt-4 pt-3 border-t border-divider">
            <p className="text-xs font-medium text-text-secondary mb-1.5">Sent history</p>
            {sendHistory.length === 0 && !inv.sentAt ? (
              <p className="text-xs text-text-tertiary">Not sent yet.</p>
            ) : sendHistory.length === 0 ? (
              <p className="text-xs text-text-secondary">
                Last sent {formatDateTime(inv.sentAt)}
                {sentViaText(inv.sentVia) ? ` via ${sentViaText(inv.sentVia)}` : ""}
              </p>
            ) : (
              <ul className="space-y-1.5">
                {sendHistory.map((e, i) => (
                  <li key={`${e.at}-${i}`} className="text-xs">
                    <span className="text-text-primary">{e.label}</span>
                    {e.note && <span className="text-text-secondary"> · {e.note}</span>}
                    <span className="block text-text-tertiary text-[11px]">{formatDateTime(e.at)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}

      {sendOpen && (
        <SendModal
          req={req}
          onClose={() => setSendOpen(false)}
          onSent={(r) => {
            setLastSend(r);
            setSendOpen(false);
          }}
        />
      )}
    </div>
  );
}

function SendResult({ result }: { result: BulkSendResult }) {
  return (
    <div className="mt-3 bg-surface-variant/60 rounded-input p-3 space-y-1.5 text-xs">
      <p className="font-medium text-text-primary">Sent {formatDateTime(result.sentAt)}</p>
      <ResultLine ok={result.email?.sent} label={result.email?.sent ? `Email sent to ${result.email.to ?? "customer"}` : "Email not sent"} />
      <ResultLine ok={result.push?.sent} label={result.push?.sent ? "App notification sent" : "App notification not sent"} />
      {result.whatsappUrl ? (
        <a
          href={result.whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 w-full inline-flex items-center justify-center gap-1.5 text-white font-semibold text-sm rounded-button h-10 px-4 transition-opacity hover:opacity-90"
          style={{ backgroundColor: "#25D366" }}
        >
          <MessageCircle className="w-4 h-4" /> Send on WhatsApp
        </a>
      ) : (
        <p className="text-text-tertiary">No phone number on this request, so WhatsApp isn&apos;t available.</p>
      )}
    </div>
  );
}

function ResultLine({ ok, label }: { ok?: boolean; label: string }) {
  return (
    <p className={`flex items-center gap-1.5 ${ok ? "text-success" : "text-text-tertiary"}`}>
      {ok ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />} {label}
    </p>
  );
}

function SendModal({
  req,
  onClose,
  onSent,
}: {
  req: BulkRequestAdmin;
  onClose: () => void;
  onSent: (r: BulkSendResult) => void;
}) {
  const send = useSendBulkInvoice(req.id);
  const email = req.billing?.email ?? req.email ?? null;
  const phone = req.billing?.phone ?? req.phone ?? null;
  const canPush = !!req.userId;
  const [viaEmail, setViaEmail] = useState(!!email);
  const [viaPush, setViaPush] = useState(canPush);
  const nothingAvailable = !email && !canPush;

  const submit = async () => {
    try {
      const res = await send.mutateAsync({ email: viaEmail && !!email, push: viaPush && canPush });
      const parts = [res.email?.sent ? "email" : null, res.push?.sent ? "app notification" : null].filter(Boolean);
      if (parts.length) toast.success(`Invoice sent by ${parts.join(" and ")}`);
      else toast("Nothing was delivered. Use WhatsApp or check the details.", { icon: "⚠️" });
      onSent(res);
    } catch (err) {
      toast.error((err as Error).message || "Could not send the invoice");
    }
  };

  const check = (checked: boolean, onChange: (v: boolean) => void, disabled: boolean, icon: React.ReactNode, title: string, detail: React.ReactNode) => (
    <label
      className={`flex items-start gap-3 border rounded-input px-3 py-3 ${
        disabled ? "border-divider bg-surface-variant/50 cursor-not-allowed" : checked ? "border-primary bg-primary-surface/50 cursor-pointer" : "border-divider cursor-pointer"
      }`}
    >
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="mt-1 accent-[#1C2951]" />
      <div className="min-w-0">
        <p className={`text-sm font-medium flex items-center gap-1.5 ${disabled ? "text-text-tertiary" : "text-text-primary"}`}>
          {icon} {title}
        </p>
        <p className="text-xs text-text-secondary mt-0.5 break-words">{detail}</p>
      </div>
    </label>
  );

  return (
    <ModalWrapper
      open
      onClose={onClose}
      title={`Send invoice ${req.invoice?.number ?? ""}`}
      width="max-w-md"
      footer={
        <>
          <button onClick={onClose} className={ghostBtn}>Cancel</button>
          <button onClick={submit} disabled={send.isPending || (!nothingAvailable && !viaEmail && !viaPush)} className={primaryBtn}>
            {send.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            {send.isPending ? "Sending…" : nothingAvailable ? "Get WhatsApp link" : "Send"}
          </button>
        </>
      }
    >
      <div className="space-y-3">
        <p className="text-sm text-text-secondary">
          Sends to <strong className="text-text-primary">{req.billing?.businessName || req.businessName || "this customer"}</strong>{" "}only.
          It can&apos;t be sent anywhere else; to change the destination, edit Customer &amp; billing first.
        </p>
        {check(
          viaEmail,
          setViaEmail,
          !email,
          <Mail className="w-4 h-4" />,
          "Email (PDF attached)",
          email ? <>To <span className="font-medium text-text-primary">{email}</span></> : "No email on this request",
        )}
        {check(
          viaPush,
          setViaPush,
          !canPush,
          <Smartphone className="w-4 h-4" />,
          "App notification",
          canPush
            ? <>To the customer&apos;s app account{req.customer?.email ? <> (<span className="font-medium text-text-primary">{req.customer.email}</span>)</> : null}</>
            : "This request isn't linked to an app account",
        )}
        <div className="flex items-start gap-3 rounded-input px-3 py-3 bg-surface-variant/50">
          <MessageCircle className="w-4 h-4 mt-0.5" style={{ color: "#25D366" }} />
          <p className="text-xs text-text-secondary">
            {phone ? (
              <>After sending you&apos;ll get a <strong>Send on WhatsApp</strong> button for <span className="font-medium text-text-primary">{phone}</span>.</>
            ) : (
              "No phone number, so WhatsApp won't be offered."
            )}
          </p>
        </div>
      </div>
    </ModalWrapper>
  );
}
