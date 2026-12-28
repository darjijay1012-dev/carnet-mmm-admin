"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { AlertTriangle, Calculator, ChevronLeft, Loader2, RotateCcw, Save } from "lucide-react";
import toast from "react-hot-toast";

import { EmptyState } from "@/components/shared/empty-state";
import { ModalWrapper } from "@/components/shared/modal-wrapper";
import {
  BulkStatusChip,
  SourceBadge,
  cardCls,
  cardTitleCls,
  formatDateTime,
  ghostBtn,
  inr2,
  primaryBtn,
} from "@/components/features/bulk-orders/bulk-ui";
import {
  ActivityCard,
  AdminNoteCard,
  CustomerBillingCard,
  RequestedItemsCard,
} from "@/components/features/bulk-orders/detail-cards";
import { BulkInvoiceCard } from "@/components/features/bulk-orders/invoice-card";
import { BulkPaymentCard } from "@/components/features/bulk-orders/payment-card";
import {
  DraftQuote,
  QuoteEditor,
  ServerTotals,
  draftFromQuote,
  draftSignature,
  draftToInput,
  validateDraft,
} from "@/components/features/bulk-orders/quote-editor";
import {
  BULK_REQUEST_STATUSES,
  BulkRequestAdmin,
  BulkRequestStatus,
  useBulkRequest,
  useSaveBulkQuote,
  useUpdateBulkRequest,
} from "@/lib/api/bulk-orders";
import { useCan } from "@/lib/hooks/use-can";
import { formatDate } from "@/lib/utils/date";

const LEAVE_MSG = "You have unsaved quote changes. Leave this page and lose them?";

/** Warns before leaving (tab close, reload, in-app links) while `dirty`. */
function useUnsavedGuard(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    // Capture phase on document runs before React/Next <Link> handlers.
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return;
      if (!window.confirm(LEAVE_MSG)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty]);
}

function StatusControl({ req }: { req: BulkRequestAdmin }) {
  const update = useUpdateBulkRequest(req.id);
  const [next, setNext] = useState<BulkRequestStatus>(req.status);
  const [confirmCancel, setConfirmCancel] = useState(false);
  useEffect(() => setNext(req.status), [req.status]);

  const apply = async () => {
    try {
      await update.mutateAsync({ status: next });
      toast.success(`Status changed to ${BULK_REQUEST_STATUSES.find((s) => s.value === next)?.label ?? next}`);
      setConfirmCancel(false);
    } catch (err) {
      toast.error((err as Error).message || "Could not change the status");
    }
  };

  return (
    <div className="flex items-center gap-2">
      <select
        value={next}
        onChange={(e) => setNext(e.target.value as BulkRequestStatus)}
        aria-label="Change status"
        className="bg-surface border border-divider rounded-input h-11 px-3 text-sm text-text-primary focus:outline-none focus:border-primary"
      >
        {BULK_REQUEST_STATUSES.map((s) => (
          <option key={s.value} value={s.value}>{s.label}</option>
        ))}
      </select>
      <button
        onClick={() => (next === "cancelled" ? setConfirmCancel(true) : apply())}
        disabled={next === req.status || update.isPending}
        className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-11 px-5 transition-colors disabled:opacity-50 inline-flex items-center gap-2"
      >
        {update.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
        Update status
      </button>

      <ModalWrapper
        open={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        title="Cancel this bulk request?"
        width="max-w-sm"
        footer={
          <>
            <button onClick={() => setConfirmCancel(false)} className={ghostBtn}>Keep it</button>
            <button
              onClick={apply}
              disabled={update.isPending}
              className="bg-error hover:bg-red-700 text-white font-semibold text-sm rounded-button h-11 px-4 transition-colors disabled:opacity-50"
            >
              {update.isPending ? "Cancelling…" : "Cancel request"}
            </button>
          </>
        }
      >
        <div className="flex flex-col items-center text-center gap-3">
          <div className="w-12 h-12 bg-error-surface rounded-full flex items-center justify-center">
            <AlertTriangle className="w-6 h-6 text-error" />
          </div>
          <p className="text-text-secondary text-sm">
            <strong className="text-text-primary">{req.requestNumber}</strong> will be marked cancelled and the quote and invoice locked.
            {req.payment?.status && req.payment.status !== "unpaid" ? " A payment is recorded on it: settle that with the customer separately." : ""}
          </p>
        </div>
      </ModalWrapper>
    </div>
  );
}

export default function BulkRequestDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const { can } = useCan();
  const canWrite = can("orders:write");

  const { data: req, isLoading, isError, error, refetch, isFetching } = useBulkRequest(id);
  const saveQuote = useSaveBulkQuote(id);

  const [draft, setDraft] = useState<DraftQuote>(() => draftFromQuote(null));
  const [showErrors, setShowErrors] = useState(false);
  const serverSig = req ? draftSignature(draftFromQuote(req.quote)) : "";
  const syncedSig = useRef<string | null>(null);
  const dirty = !!req && draftSignature(draft) !== serverSig;

  // Load the saved quote into the editor, and follow later server changes
  // unless the admin is in the middle of editing.
  useEffect(() => {
    if (!req) return;
    if (syncedSig.current === serverSig) return;
    const editing = syncedSig.current !== null && draftSignature(draft) !== syncedSig.current;
    if (!editing) setDraft(draftFromQuote(req.quote));
    syncedSig.current = serverSig;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [req, serverSig]);

  useUnsavedGuard(dirty);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-64">
        <Loader2 className="w-6 h-6 text-text-tertiary animate-spin" />
        <p className="text-text-tertiary text-sm mt-3">Loading bulk request…</p>
      </div>
    );
  }

  if (isError || !req) {
    return (
      <EmptyState
        title="Bulk request not found"
        description={isError ? (error as Error).message : id}
        action={
          <div className="flex items-center gap-4">
            {isError && (
              <button onClick={() => refetch()} disabled={isFetching} className="text-primary text-sm font-medium hover:underline">
                {isFetching ? "Retrying…" : "Try again"}
              </button>
            )}
            <Link href="/bulk-orders" className="text-accent text-sm font-medium hover:underline">
              ← Back to Bulk Orders
            </Link>
          </div>
        }
      />
    );
  }

  const locked = req.status === "cancelled";
  const editable = canWrite && !locked;
  const check = validateDraft(draft);

  const onSaveQuote = async () => {
    setShowErrors(true);
    if (draft.lines.length === 0) {
      toast.error("Add at least one line to the quote");
      return;
    }
    if (check.count) {
      toast.error("Fix the highlighted fields first");
      return;
    }
    try {
      const saved = await saveQuote.mutateAsync(draftToInput(draft));
      const next = draftFromQuote(saved.quote);
      syncedSig.current = draftSignature(next);
      setDraft(next);
      setShowErrors(false);
      toast.success(`Quote saved · total ${inr2(saved.quote?.total ?? 0)}`);
    } catch (err) {
      toast.error((err as Error).message || "Could not save the quote");
    }
  };

  const discard = () => {
    if (!window.confirm("Discard your unsaved quote changes?")) return;
    setDraft(draftFromQuote(req.quote));
    setShowErrors(false);
  };

  return (
    <div>
      <div className="flex items-start justify-between gap-4 mb-6 flex-wrap">
        <div className="flex items-center gap-3">
          <Link href="/bulk-orders">
            <button className="text-text-tertiary hover:text-text-primary transition-colors p-1 rounded-lg border border-divider" aria-label="Back to Bulk Orders">
              <ChevronLeft className="w-5 h-5" />
            </button>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-text-secondary text-sm">Bulk Orders</span>
              <span className="text-text-tertiary text-sm">›</span>
              <span className="text-text-primary text-sm font-medium">{req.requestNumber}</span>
            </div>
            <div className="flex items-center gap-3 mt-1 flex-wrap">
              <h1 className="text-text-primary font-semibold text-xl">{req.requestNumber}</h1>
              <BulkStatusChip status={req.status} size="md" />
              <SourceBadge source={req.source} />
              <span className="text-xs font-bold px-2 py-0.5 rounded-pill bg-primary text-white" title="Bulk request: priced and invoiced by the admin, paid outside the app">
                BULK REQUEST
              </span>
            </div>
            <p className="text-text-tertiary text-xs mt-1">
              Created {formatDateTime(req.createdAt)} · Updated {formatDateTime(req.updatedAt)}
            </p>
          </div>
        </div>
        {canWrite && <StatusControl req={req} />}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mb-4">
        <div className="xl:col-span-2">
          <RequestedItemsCard req={req} />
        </div>
        <CustomerBillingCard req={req} canWrite={canWrite} />
      </div>

      <div className={`${cardCls} mb-4`}>
        <div className="flex items-start justify-between gap-3 mb-4 flex-wrap">
          <div>
            <h3 className={cardTitleCls}>
              <Calculator className="w-4 h-4 text-text-secondary" /> Quote
              {dirty && (
                <span className="text-xs font-semibold px-2 py-0.5 rounded-pill bg-warning-surface text-accent-dark">Unsaved changes</span>
              )}
            </h3>
            <p className="text-xs text-text-tertiary mt-0.5">
              Price each line (prices include GST). The saved quote is what the invoice is built from.
              {locked ? " This request is cancelled, so the quote is read-only." : ""}
            </p>
          </div>
          {editable && (
            <div className="flex items-center gap-2">
              {dirty && (
                <button onClick={discard} disabled={saveQuote.isPending} className={ghostBtn}>
                  <RotateCcw className="w-4 h-4" /> Discard
                </button>
              )}
              <button onClick={onSaveQuote} disabled={!dirty || saveQuote.isPending} className={primaryBtn}>
                {saveQuote.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                {saveQuote.isPending ? "Saving…" : "Save quote"}
              </button>
            </div>
          )}
        </div>

        <QuoteEditor
          value={draft}
          onChange={setDraft}
          disabled={!editable}
          requestedItems={editable ? req.items ?? [] : undefined}
          showErrors={showErrors}
        />

        <div className="mt-4 pt-4 border-t border-divider grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4">
          <div className="text-xs text-text-tertiary self-end">
            {req.quote ? (
              <>
                {dirty ? (
                  <p className="text-accent-dark flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    {" These saved totals don't include your unsaved edits yet."}
                  </p>
                ) : (
                  <p>Saved totals, calculated by the server.</p>
                )}
                {req.quote.validUntil && <p className="mt-1">Valid until {formatDate(req.quote.validUntil)}</p>}
              </>
            ) : (
              <p>No quote saved yet. Add lines and save to get the server&apos;s GST breakdown.</p>
            )}
          </div>
          {req.quote && (
            <div className="bg-primary-surface/60 rounded-card p-4">
              <p className="text-xs uppercase tracking-wide font-semibold text-primary mb-2">Saved quote</p>
              <ServerTotals quote={req.quote} />
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <BulkInvoiceCard req={req} canWrite={canWrite} quoteDirty={dirty} />
        <BulkPaymentCard req={req} canWrite={canWrite} />
        <div className="space-y-4">
          <AdminNoteCard req={req} canWrite={canWrite} />
          <ActivityCard req={req} />
        </div>
      </div>
    </div>
  );
}
