"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Building2,
  ClipboardList,
  Copy,
  FileText,
  History,
  Loader2,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Smartphone,
} from "lucide-react";
import toast from "react-hot-toast";

import { ModalWrapper } from "@/components/shared/modal-wrapper";
import { BulkEvent, BulkRequestAdmin, BulkRequestedItem, useUpdateBulkRequest } from "@/lib/api/bulk-orders";
import { formatDate } from "@/lib/utils/date";

import { BillingDraft, BillingForm, billingFromApi, billingToPatch, validateBilling } from "./billing-form";
import {
  ItemThumb,
  addressLines,
  cardCls,
  cardTitleCls,
  formatDateTime,
  ghostBtn,
  inr2,
  primaryBtn,
  textareaCls,
} from "./bulk-ui";

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-3 text-sm">
      <span className="text-text-secondary flex-shrink-0">{label}</span>
      <span className="text-text-primary text-right min-w-0 break-words">{children}</span>
    </div>
  );
}

/* ── Customer & billing ────────────────────────────────────────────────── */

export function CustomerBillingCard({ req, canWrite }: { req: BulkRequestAdmin; canWrite: boolean }) {
  const [editing, setEditing] = useState(false);
  const b = req.billing;
  const email = b?.email ?? req.email;
  const phone = b?.phone ?? req.phone;
  const lines = addressLines(b);

  const copyGstin = async () => {
    if (!b?.gstin) return;
    try {
      await navigator.clipboard.writeText(b.gstin);
      toast.success("GSTIN copied");
    } catch {
      toast.error("Couldn't copy the GSTIN");
    }
  };

  return (
    <div className={cardCls}>
      <div className="flex items-center justify-between mb-3">
        <h3 className={cardTitleCls}>
          <Building2 className="w-4 h-4 text-text-secondary" /> Customer &amp; billing
        </h3>
        {canWrite && (
          <button onClick={() => setEditing(true)} className="text-primary text-xs font-medium inline-flex items-center gap-1 hover:underline">
            <Pencil className="w-3.5 h-3.5" /> Edit
          </button>
        )}
      </div>
      <div className="space-y-2">
        <InfoRow label="Business">
          <span className="font-medium">{b?.businessName || req.businessName || "—"}</span>
        </InfoRow>
        <InfoRow label="Contact">{b?.contactName || req.contactName || "—"}</InfoRow>
        <InfoRow label="Email">
          {email ? (
            <a href={`mailto:${email}`} className="text-primary inline-flex items-center gap-1">
              <Mail className="w-3.5 h-3.5" /> {email}
            </a>
          ) : (
            <span className="text-error text-xs">Missing — needed to email the invoice</span>
          )}
        </InfoRow>
        <InfoRow label="Phone">
          {phone ? (
            <a href={`tel:${phone}`} className="text-primary inline-flex items-center gap-1">
              <Phone className="w-3.5 h-3.5" /> {phone}
            </a>
          ) : (
            "—"
          )}
        </InfoRow>
        <InfoRow label="GSTIN">
          {b?.gstin ? (
            <span className="inline-flex items-center gap-1.5">
              <span className="font-mono text-xs">{b.gstin}</span>
              <button onClick={copyGstin} title="Copy GSTIN" aria-label="Copy GSTIN" className="text-text-tertiary hover:text-primary p-0.5">
                <Copy className="w-3.5 h-3.5" />
              </button>
            </span>
          ) : (
            <span className="text-text-tertiary">Not given (B2C invoice)</span>
          )}
        </InfoRow>
        <div className="flex gap-3 text-sm pt-1">
          <MapPin className="w-4 h-4 text-text-tertiary flex-shrink-0 mt-0.5" />
          {lines.length ? (
            <p className="text-text-secondary leading-relaxed">
              {lines.map((l, i) => (
                <span key={i} className="block">{l}</span>
              ))}
            </p>
          ) : (
            <p className="text-text-tertiary">No billing address</p>
          )}
        </div>
        <div className="pt-2 border-t border-divider text-xs text-text-tertiary flex items-center gap-1.5">
          <Smartphone className="w-3.5 h-3.5" />
          {req.userId ? (
            <>
              App account
              {req.customer?.name || req.customer?.email ? `: ${[req.customer?.name, req.customer?.email].filter(Boolean).join(" · ")}` : " linked"}
            </>
          ) : (
            "No app account: app notifications aren't available"
          )}
        </div>
        <p className="text-[11px] text-text-tertiary leading-snug">
          The invoice and every message (email, app, WhatsApp) always use these details.
        </p>
      </div>
      {editing && <EditBillingModal req={req} onClose={() => setEditing(false)} />}
    </div>
  );
}

export function EditBillingModal({ req, onClose }: { req: BulkRequestAdmin; onClose: () => void }) {
  const update = useUpdateBulkRequest(req.id);
  const [draft, setDraft] = useState<BillingDraft>(() =>
    billingFromApi(req.billing, {
      businessName: req.businessName ?? "",
      contactName: req.contactName ?? "",
      email: req.email ?? "",
      phone: req.phone ?? "",
    }),
  );
  const [touched, setTouched] = useState(false);
  const errors = validateBilling(draft);

  const save = async () => {
    setTouched(true);
    if (Object.keys(errors).length) return;
    try {
      await update.mutateAsync({ billing: billingToPatch(draft) });
      toast.success("Billing details saved");
      onClose();
    } catch (err) {
      toast.error((err as Error).message || "Could not save billing details");
    }
  };

  return (
    <ModalWrapper
      open
      onClose={onClose}
      title="Edit customer & billing"
      width="max-w-xl"
      footer={
        <>
          <button onClick={onClose} className={ghostBtn}>Cancel</button>
          <button onClick={save} disabled={update.isPending} className={primaryBtn}>
            {update.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
            {update.isPending ? "Saving…" : "Save details"}
          </button>
        </>
      }
    >
      <div className="flex gap-2 bg-warning-surface text-accent-dark rounded-input px-3 py-2.5 text-xs mb-4">
        <AlertTriangle className="w-4 h-4 flex-shrink-0" />
        <p>
          Invoices and sends always go to these details. Changing the email changes where the invoice is emailed.
          {req.invoice ? " Regenerate the invoice afterwards so the PDF shows the new details." : ""}
        </p>
      </div>
      <BillingForm value={draft} onChange={setDraft} errors={touched ? errors : {}} idPrefix="eb" />
    </ModalWrapper>
  );
}

/* ── What the customer asked for ───────────────────────────────────────── */

const LEGACY_LABELS: Record<string, string> = {
  name: "Name",
  institution: "Business name",
  productsNeeded: "Products needed",
  quantity: "Quantity",
  requiredBy: "Required by",
  phone: "Phone",
  email: "Email",
  notes: "Notes",
  quotedAmount: "Quoted amount (old)",
};

function legacyValue(k: string, v: unknown): string | null {
  if (v == null || v === "") return null;
  if (typeof v === "number") return k === "quotedAmount" ? inr2(v) : v.toLocaleString("en-IN");
  if (typeof v === "string") return k === "requiredBy" ? formatDate(v) : v;
  if (typeof v === "boolean") return v ? "Yes" : "No";
  return null;
}

const KIND_TAG: Record<BulkRequestedItem["kind"], { label: string; cls: string }> = {
  product: { label: "Product", cls: "bg-primary-surface text-primary" },
  category: { label: "Category", cls: "bg-accent-light text-accent-dark" },
  custom: { label: "Custom", cls: "bg-surface-variant text-text-secondary" },
};

function KindTag({ kind }: { kind: BulkRequestedItem["kind"] }) {
  const t = KIND_TAG[kind] ?? KIND_TAG.custom;
  return <span className={`inline-flex items-center text-[10px] font-semibold px-1.5 py-0.5 rounded-pill whitespace-nowrap ${t.cls}`}>{t.label}</span>;
}

export function RequestedItemsCard({ req }: { req: BulkRequestAdmin }) {
  const items = req.items ?? [];
  const totalQty = items.reduce((s, it) => s + (Number(it.qty) || 0), 0);
  const legacy = req.legacy
    ? Object.entries(req.legacy)
        .map(([k, v]) => [LEGACY_LABELS[k] ?? k, legacyValue(k, v), k] as const)
        .filter((e): e is readonly [string, string, string] => e[1] != null)
    : [];

  return (
    <div className={cardCls}>
      <div className="flex items-center justify-between mb-3">
        <h3 className={cardTitleCls}>
          <ClipboardList className="w-4 h-4 text-text-secondary" /> Customer asked for
        </h3>
        {items.length > 0 && (
          <span className="text-xs text-text-tertiary">
            {items.length} line{items.length === 1 ? "" : "s"} · {totalQty.toLocaleString("en-IN")} units
          </span>
        )}
      </div>

      {items.length === 0 && legacy.length === 0 ? (
        <p className="text-text-tertiary text-sm py-3">
          {req.source === "admin" ? "Created by an admin: no items were requested in the app." : "No items listed."}
        </p>
      ) : (
        items.length > 0 && (
          <ul className="divide-y divide-divider border border-divider rounded-card">
            {items.map((it) => (
              <li key={it.id} className="flex items-center gap-3 px-3 py-2.5">
                <ItemThumb imageUrl={it.imageUrl} icon={it.icon} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-text-primary truncate">{it.name}</p>
                  <div className="flex items-center gap-1.5 mt-0.5 min-w-0">
                    <KindTag kind={it.kind} />
                    {it.kind === "product" && it.brand && <span className="text-[11px] text-text-tertiary truncate">{it.brand}</span>}
                  </div>
                </div>
                <span className="text-sm font-semibold text-text-primary whitespace-nowrap">× {Number(it.qty).toLocaleString("en-IN")}</span>
              </li>
            ))}
          </ul>
        )
      )}

      {req.notes && (
        <div className="mt-3">
          <p className="text-xs font-medium text-text-secondary mb-1">Customer notes</p>
          <p className="text-sm text-text-primary whitespace-pre-wrap bg-surface-variant rounded-input p-3">{req.notes}</p>
        </div>
      )}

      {legacy.length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-medium text-text-secondary mb-1">Original inquiry (older request format)</p>
          <div className="bg-surface-variant rounded-input p-3 space-y-1.5">
            {legacy.map(([label, value, k]) => (
              <div key={k} className="text-sm">
                <span className="text-text-tertiary">{label}: </span>
                <span className="text-text-primary whitespace-pre-wrap">{value}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Activity + admin note ─────────────────────────────────────────────── */

const byName = (by: BulkEvent["by"]) => (typeof by === "string" ? by : by?.name ?? null);

export function ActivityCard({ req }: { req: BulkRequestAdmin }) {
  const events = [...(req.events ?? [])].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
  return (
    <div className={cardCls}>
      <h3 className={`${cardTitleCls} mb-3`}>
        <History className="w-4 h-4 text-text-secondary" /> Activity
      </h3>
      {events.length === 0 ? (
        <p className="text-text-tertiary text-sm">No activity yet.</p>
      ) : (
        <ol className="relative max-h-[420px] overflow-y-auto pr-1">
          {events.map((e, i) => (
            <li key={`${e.code}-${e.at}-${i}`} className="flex gap-3 pb-4 last:pb-0 relative">
              {i < events.length - 1 && <span className="absolute left-[5px] top-4 bottom-0 w-px bg-divider" />}
              <span className={`w-[11px] h-[11px] rounded-full mt-1 flex-shrink-0 ${i === 0 ? "bg-accent" : "bg-divider border-2 border-surface"}`} />
              <div className="min-w-0">
                <p className="text-sm text-text-primary font-medium leading-snug">{e.label}</p>
                {e.note && <p className="text-xs text-text-secondary mt-0.5 whitespace-pre-wrap">{e.note}</p>}
                <p className="text-[11px] text-text-tertiary mt-0.5">
                  {formatDateTime(e.at)}
                  {byName(e.by) ? ` · ${byName(e.by)}` : ""}
                </p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

export function AdminNoteCard({ req, canWrite }: { req: BulkRequestAdmin; canWrite: boolean }) {
  const update = useUpdateBulkRequest(req.id);
  const [note, setNote] = useState(req.adminNote ?? "");
  useEffect(() => setNote(req.adminNote ?? ""), [req.adminNote]);

  const save = async () => {
    try {
      await update.mutateAsync({ adminNote: note.trim() || null });
      toast.success("Note saved");
    } catch (err) {
      toast.error((err as Error).message || "Could not save the note");
    }
  };

  return (
    <div className={cardCls}>
      <h3 className={`${cardTitleCls} mb-3`}>
        <FileText className="w-4 h-4 text-text-secondary" /> Admin note
      </h3>
      <textarea
        rows={3}
        value={note}
        disabled={!canWrite}
        onChange={(e) => setNote(e.target.value)}
        maxLength={2000}
        placeholder="Call notes, agreed terms, delivery plan… (never shown to the customer)"
        className={textareaCls}
      />
      {canWrite && (
        <button
          onClick={save}
          disabled={update.isPending || note.trim() === (req.adminNote ?? "").trim()}
          className="mt-2 border border-primary text-primary font-medium text-sm rounded-button h-9 px-4 hover:bg-primary-surface transition-colors w-full disabled:opacity-50"
        >
          {update.isPending ? "Saving…" : "Save note"}
        </button>
      )}
    </div>
  );
}
