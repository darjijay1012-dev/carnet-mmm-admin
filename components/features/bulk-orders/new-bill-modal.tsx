"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Building2, ChevronRight, FilePlus2, Loader2, Mail, Phone, UserPlus, UserRound } from "lucide-react";
import toast from "react-hot-toast";

import { ModalWrapper } from "@/components/shared/modal-wrapper";
import { SearchInput } from "@/components/shared/search-input";
import {
  BulkCreateInput,
  BulkCustomer,
  useBulkCustomers,
  useBulkRequests,
  useCreateBulkRequest,
} from "@/lib/api/bulk-orders";
import { formatDate } from "@/lib/utils/date";

import { BillingDraft, BillingForm, emptyBilling, validateBilling } from "./billing-form";
import { BulkStatusChip, PaymentChip, ghostBtn, inr2, primaryBtn, useDebounced } from "./bulk-ui";
import { DraftQuote, QuoteEditor, draftToInput, emptyDraft, validateDraft } from "./quote-editor";

type Step = "customer" | "new-customer" | "orders" | "bill";

/** The customer the bill is for: an existing one from search, or one typed in. */
type Chosen =
  | { kind: "existing"; customer: BulkCustomer }
  | { kind: "new"; billing: BillingDraft };

const customerKey = (c: BulkCustomer) => c.userId ?? c.email ?? "";
const displayName = (c: BulkCustomer) => c.businessName || c.name || c.email || "Customer";

/**
 * "Generate new bill": pick (or add) a customer, then open one of that
 * customer's own bulk requests or start a new bill for them. Requests are
 * only ever listed for the chosen customer, and a new bill is created on that
 * customer, so a bill can't end up on someone else's request.
 */
export function NewBillModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("customer");
  const [chosen, setChosen] = useState<Chosen | null>(null);
  const [search, setSearch] = useState("");
  const [billing, setBilling] = useState<BillingDraft>(emptyBilling());
  const [billingTouched, setBillingTouched] = useState(false);
  const [draft, setDraft] = useState<DraftQuote>(emptyDraft());
  const [showErrors, setShowErrors] = useState(false);
  const create = useCreateBulkRequest();

  useEffect(() => {
    if (!open) return;
    setStep("customer");
    setChosen(null);
    setSearch("");
    setBilling(emptyBilling());
    setBillingTouched(false);
    setDraft(emptyDraft());
    setShowErrors(false);
  }, [open]);

  const debounced = useDebounced(search.trim(), 300);
  const customers = useBulkCustomers(debounced, open && step === "customer");

  const existing = chosen?.kind === "existing" ? chosen.customer : null;
  const key = existing ? customerKey(existing) : "";
  const requests = useBulkRequests({ customer: key, limit: 50, page: 1 }, open && step === "orders" && !!key);

  // Belt and braces: never show a request that belongs to someone else, even
  // if the server ignored the filter.
  const ownRequests = useMemo(() => {
    if (!existing) return [];
    const email = existing.email?.toLowerCase();
    return (requests.data?.data ?? []).filter((r) => {
      if (existing.userId) return !r.userId || r.userId === existing.userId;
      const rEmail = (r.billing?.email ?? r.email ?? "").toLowerCase();
      return !rEmail || rEmail === email;
    });
  }, [requests.data, existing]);

  const billingErrors = validateBilling(billing);
  const quoteCheck = validateDraft(draft);

  const close = () => {
    if (step === "bill" && draft.lines.length > 0 && !window.confirm("Discard this new bill?")) return;
    onClose();
  };

  const pickCustomer = (c: BulkCustomer) => {
    setChosen({ kind: "existing", customer: c });
    setStep("orders");
  };

  const continueNewCustomer = () => {
    setBillingTouched(true);
    if (Object.keys(billingErrors).length) return;
    setChosen({ kind: "new", billing });
    setStep("bill");
  };

  const openRequest = (id: string) => {
    onClose();
    router.push(`/bulk-orders/${encodeURIComponent(id)}`);
  };

  const submit = async () => {
    if (!chosen) return;
    setShowErrors(true);
    if (draft.lines.length === 0) {
      toast.error("Add at least one line to the bill");
      return;
    }
    if (quoteCheck.count) {
      toast.error("Fix the highlighted lines first");
      return;
    }
    let customer: BulkCreateInput["customer"];
    if (chosen.kind === "existing") {
      const c = chosen.customer;
      if (c.userId) customer = { userId: c.userId };
      else if (c.email) {
        customer = {
          businessName: c.businessName || c.name || c.email,
          contactName: c.name || undefined,
          email: c.email,
          phone: c.phone || undefined,
          gstin: c.gstin || undefined,
        };
      } else {
        toast.error("This customer has no app account or email; add them as a new customer instead");
        return;
      }
    } else {
      const b = chosen.billing;
      const hasAddress = [b.line1, b.line2, b.city, b.state, b.pincode].some((x) => x.trim());
      customer = {
        businessName: b.businessName.trim(),
        contactName: b.contactName.trim() || undefined,
        email: b.email.trim().toLowerCase(),
        phone: b.phone.trim() || undefined,
        gstin: b.gstin.trim().toUpperCase() || undefined,
        ...(hasAddress
          ? {
              address: {
                line1: b.line1.trim() || undefined,
                line2: b.line2.trim() || undefined,
                city: b.city.trim() || undefined,
                state: b.state.trim() || undefined,
                pincode: b.pincode.trim() || undefined,
              },
            }
          : {}),
      };
    }
    try {
      const created = await create.mutateAsync({ customer, quote: draftToInput(draft) });
      toast.success(`Bill ${created.requestNumber} created. Generate and send the invoice from here.`);
      onClose();
      router.push(`/bulk-orders/${encodeURIComponent(created.id)}`);
    } catch (err) {
      toast.error((err as Error).message || "Could not create the bill");
    }
  };

  const title =
    step === "customer"
      ? "Generate new bill · Choose customer"
      : step === "new-customer"
        ? "Generate new bill · New customer"
        : step === "orders"
          ? "Generate new bill · Customer's bulk requests"
          : "Generate new bill · Bill details";

  const footer =
    step === "customer" ? (
      <button onClick={close} className={ghostBtn}>Cancel</button>
    ) : step === "new-customer" ? (
      <>
        <button onClick={() => setStep("customer")} className={ghostBtn}>
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <button onClick={continueNewCustomer} className={primaryBtn}>
          Continue to bill <ChevronRight className="w-4 h-4" />
        </button>
      </>
    ) : step === "orders" ? (
      <>
        <button onClick={() => setStep("customer")} className={ghostBtn}>
          <ArrowLeft className="w-4 h-4" /> Change customer
        </button>
        <button onClick={() => setStep("bill")} className={primaryBtn}>
          <FilePlus2 className="w-4 h-4" /> Create a new bill for this customer
        </button>
      </>
    ) : (
      <>
        <button
          onClick={() => setStep(chosen?.kind === "new" ? "new-customer" : "orders")}
          disabled={create.isPending}
          className={ghostBtn}
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <button onClick={submit} disabled={create.isPending} className={primaryBtn}>
          {create.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <FilePlus2 className="w-4 h-4" />}
          {create.isPending ? "Creating…" : "Create bill"}
        </button>
      </>
    );

  return (
    <ModalWrapper
      open={open}
      onClose={close}
      title={title}
      width={step === "bill" ? "max-w-6xl" : "max-w-2xl"}
      footer={footer}
    >
      {step === "customer" && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <SearchInput
              placeholder="Search business, name, email, phone or GSTIN…"
              value={search}
              onChange={setSearch}
              className="flex-1"
            />
            <button
              onClick={() => {
                setBilling(emptyBilling());
                setBillingTouched(false);
                setStep("new-customer");
              }}
              className="inline-flex items-center gap-1.5 border border-primary text-primary font-medium text-sm rounded-button h-10 px-3 hover:bg-primary-surface whitespace-nowrap"
            >
              <UserPlus className="w-4 h-4" /> New customer
            </button>
          </div>

          <div className="border border-divider rounded-card divide-y divide-divider max-h-[420px] overflow-y-auto">
            {customers.isError ? (
              <div className="p-6 text-center text-sm">
                <p className="text-error">Couldn&apos;t load customers.</p>
                <button onClick={() => customers.refetch()} className="text-primary text-xs font-medium mt-2 hover:underline">
                  Try again
                </button>
              </div>
            ) : customers.isLoading ? (
              <p className="p-6 text-center text-text-tertiary text-sm flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" /> Loading customers…
              </p>
            ) : (customers.data ?? []).length === 0 ? (
              <div className="p-6 text-center">
                <p className="text-text-primary text-sm font-medium">
                  {debounced ? `No customers match “${debounced}”` : "No bulk customers yet"}
                </p>
                <p className="text-text-tertiary text-xs mt-1">Use “New customer” to bill someone who hasn&apos;t sent a request.</p>
              </div>
            ) : (
              (customers.data ?? []).map((c, i) => (
                <button
                  key={`${c.userId ?? c.email ?? "c"}-${i}`}
                  onClick={() => pickCustomer(c)}
                  className="w-full text-left flex items-center gap-3 px-4 py-3 hover:bg-surface-variant transition-colors"
                >
                  <div className="w-9 h-9 rounded-full bg-primary-surface text-primary flex items-center justify-center flex-shrink-0">
                    {c.businessName ? <Building2 className="w-4 h-4" /> : <UserRound className="w-4 h-4" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-text-primary truncate">
                      {displayName(c)}
                      {c.businessName && c.name && <span className="text-text-tertiary font-normal"> · {c.name}</span>}
                    </p>
                    <p className="text-xs text-text-tertiary truncate">
                      {[c.email, c.phone, c.gstin].filter(Boolean).join(" · ") || "No contact details"}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-xs text-text-secondary">
                      {c.requestCount} request{c.requestCount === 1 ? "" : "s"}
                    </p>
                    <p className="text-[11px] text-text-tertiary">
                      {c.userId ? "App account" : "No app account"}
                      {c.lastRequestAt ? ` · ${formatDate(c.lastRequestAt)}` : ""}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-text-tertiary flex-shrink-0" />
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {step === "new-customer" && (
        <div className="space-y-4">
          <p className="text-text-secondary text-sm">
            The bill, invoice and every message are sent to exactly these details. You can correct them later on the bill page.
          </p>
          <BillingForm value={billing} onChange={setBilling} errors={billingTouched ? billingErrors : {}} idPrefix="nc" />
        </div>
      )}

      {step === "orders" && existing && (
        <div className="space-y-4">
          <CustomerSummary
            name={displayName(existing)}
            contact={existing.businessName ? existing.name : null}
            email={existing.email}
            phone={existing.phone}
            note={existing.userId ? "App account" : "No app account (email only)"}
          />
          <div>
            <p className="text-sm font-semibold text-text-primary mb-2">Bulk requests from this customer</p>
            <div className="border border-divider rounded-card divide-y divide-divider max-h-[360px] overflow-y-auto">
              {!key ? (
                <p className="p-6 text-center text-text-tertiary text-sm">This customer has no app account or email to look up requests.</p>
              ) : requests.isError ? (
                <div className="p-6 text-center text-sm">
                  <p className="text-error">Couldn&apos;t load this customer&apos;s requests.</p>
                  <button onClick={() => requests.refetch()} className="text-primary text-xs font-medium mt-2 hover:underline">
                    Try again
                  </button>
                </div>
              ) : requests.isLoading ? (
                <p className="p-6 text-center text-text-tertiary text-sm flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" /> Loading requests…
                </p>
              ) : ownRequests.length === 0 ? (
                <p className="p-6 text-center text-text-tertiary text-sm">No bulk requests yet. Create a new bill below.</p>
              ) : (
                ownRequests.map((r) => {
                  const total = r.quoteTotal ?? r.quote?.total ?? null;
                  const items = r.itemCount ?? r.items?.length ?? 0;
                  return (
                    <button
                      key={r.id}
                      onClick={() => openRequest(r.id)}
                      className="w-full text-left flex items-center gap-3 px-4 py-3 hover:bg-surface-variant transition-colors"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-primary">{r.requestNumber}</p>
                        <p className="text-xs text-text-tertiary">
                          {formatDate(r.createdAt)} · {items} item{items === 1 ? "" : "s"}
                          {r.invoice?.number ? ` · Invoice ${r.invoice.number}` : ""}
                        </p>
                      </div>
                      <span className="text-sm font-medium text-text-primary whitespace-nowrap">{total != null ? inr2(total) : "Not priced"}</span>
                      <PaymentChip status={r.payment?.status} />
                      <BulkStatusChip status={r.status} />
                      <ChevronRight className="w-4 h-4 text-text-tertiary flex-shrink-0" />
                    </button>
                  );
                })
              )}
            </div>
            <p className="text-[11px] text-text-tertiary mt-2">
              Opening a request takes you to its quote and invoice editor.
            </p>
          </div>
        </div>
      )}

      {step === "bill" && chosen && (
        <div className="space-y-4">
          {chosen.kind === "existing" ? (
            <CustomerSummary
              name={displayName(chosen.customer)}
              contact={chosen.customer.businessName ? chosen.customer.name : null}
              email={chosen.customer.email}
              phone={chosen.customer.phone}
              note="New bill for this customer"
            />
          ) : (
            <CustomerSummary
              name={chosen.billing.businessName}
              contact={chosen.billing.contactName}
              email={chosen.billing.email}
              phone={chosen.billing.phone}
              note="New customer"
            />
          )}
          <QuoteEditor value={draft} onChange={setDraft} showErrors={showErrors} />
          <p className="text-[11px] text-text-tertiary">
            After creating, you&apos;ll land on the bill page to generate the GST invoice and send it to this customer.
          </p>
        </div>
      )}
    </ModalWrapper>
  );
}

function CustomerSummary({
  name,
  contact,
  email,
  phone,
  note,
}: {
  name: string;
  contact?: string | null;
  email?: string | null;
  phone?: string | null;
  note: string;
}) {
  return (
    <div className="bg-primary-surface rounded-card px-4 py-3 flex items-center gap-3 flex-wrap">
      <Building2 className="w-5 h-5 text-primary flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-text-primary truncate">
          {name}
          {contact && <span className="font-normal text-text-secondary"> · {contact}</span>}
        </p>
        <p className="text-xs text-text-secondary flex items-center gap-3 flex-wrap mt-0.5">
          {email && (
            <span className="inline-flex items-center gap-1">
              <Mail className="w-3 h-3" /> {email}
            </span>
          )}
          {phone && (
            <span className="inline-flex items-center gap-1">
              <Phone className="w-3 h-3" /> {phone}
            </span>
          )}
        </p>
      </div>
      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-pill bg-surface text-primary">{note}</span>
    </div>
  );
}
