import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { PageMeta, api, get, getPaged, patch, post, put } from "./client";

/**
 * Bulk requests. A customer sends a request from the app (what they need and
 * how many); the admin prices it line by line, issues a GST invoice, sends it
 * (email / app push / WhatsApp) and records payment by hand. Nothing is paid
 * in the app. Backed by /v1/admin/bulk-orders.
 */

export type BulkRequestStatus =
  | "received"
  | "in_review"
  | "quoted"
  | "invoiced"
  | "paid"
  | "completed"
  | "cancelled";

export const BULK_REQUEST_STATUSES: { value: BulkRequestStatus; label: string }[] = [
  { value: "received", label: "New" },
  { value: "in_review", label: "In review" },
  { value: "quoted", label: "Quoted" },
  { value: "invoiced", label: "Invoiced" },
  { value: "paid", label: "Paid" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

export const bulkStatusLabel = (s: BulkRequestStatus | string) =>
  BULK_REQUEST_STATUSES.find((x) => x.value === s)?.label ?? s;

export type BulkPaymentStatus = "unpaid" | "partial" | "paid";
export type BulkPaymentMethod = "upi" | "bank" | "cash" | "cheque" | "other";

export const BULK_PAYMENT_METHODS: { value: BulkPaymentMethod; label: string }[] = [
  { value: "upi", label: "UPI" },
  { value: "bank", label: "Bank transfer" },
  { value: "cash", label: "Cash" },
  { value: "cheque", label: "Cheque" },
  { value: "other", label: "Other" },
];

export interface BulkAddress {
  line1?: string | null;
  line2?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
}

export interface BulkBilling {
  businessName?: string | null;
  contactName?: string | null;
  email?: string | null;
  phone?: string | null;
  gstin?: string | null;
  address?: BulkAddress | null;
}

/**
 * What the customer asked for in the app (read-only for the admin).
 * "product" = a catalogue product (name / brand / image are a snapshot taken
 * when the request was sent), "category" = anything from a category,
 * "custom" = free text.
 */
export interface BulkRequestedItem {
  id: string;
  kind: "product" | "category" | "custom";
  /** kind "product" only. */
  productId?: string | null;
  categoryId?: string | null;
  name: string;
  /** kind "product" only. */
  brand?: string | null;
  icon?: string | null;
  imageUrl?: string | null;
  qty: number;
}

export interface BulkQuoteLine {
  id?: string;
  productId?: string | null;
  name: string;
  hsnCode?: string | null;
  gstRate?: number | null;
  qty: number;
  unitPrice: number;
  lineTotal?: number;
}

export interface BulkQuoteTax {
  cgst: number;
  sgst: number;
  igst: number;
  total: number;
}

export interface BulkQuote {
  lines: BulkQuoteLine[];
  subtotal: number;
  discount: number;
  delivery: number;
  taxableValue: number;
  tax: BulkQuoteTax;
  total: number;
  notes?: string | null;
  validUntil?: string | null;
}

export interface BulkInvoice {
  number: string;
  revision: number;
  issuedAt: string;
  total: number;
  sentAt?: string | null;
  sentVia?: string[] | string | null;
}

export interface BulkPayment {
  status: BulkPaymentStatus;
  amountPaid?: number | null;
  method?: BulkPaymentMethod | null;
  reference?: string | null;
  paidAt?: string | null;
  note?: string | null;
}

export interface BulkEvent {
  code: string;
  label: string;
  note?: string | null;
  at: string;
  by?: string | { name?: string | null } | null;
}

export interface BulkRequestAdmin {
  id: string;
  requestNumber: string;
  businessName?: string | null;
  email?: string | null;
  phone?: string | null;
  status: BulkRequestStatus;
  statusLabel?: string;
  items: BulkRequestedItem[];
  notes?: string | null;
  userId?: string | null;
  source: "app" | "admin";
  contactName?: string | null;
  billing?: BulkBilling | null;
  quote: BulkQuote | null;
  invoice: BulkInvoice | null;
  payment?: BulkPayment | null;
  adminNote?: string | null;
  events?: BulkEvent[];
  customer?: { name?: string | null; email?: string | null; phone?: string | null } | null;
  legacy?: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * List rows. The list may return a trimmed version of the detail shape, so
 * every field the table reads past the basics is optional.
 */
export type BulkRequestRow = Partial<BulkRequestAdmin> &
  Pick<BulkRequestAdmin, "id" | "requestNumber" | "status" | "createdAt"> & {
    itemCount?: number;
    totalQty?: number;
    quoteTotal?: number | null;
  };

export type BulkRequestCounts = Record<BulkRequestStatus | "all", number>;

export interface BulkCustomer {
  userId: string | null;
  name?: string | null;
  businessName?: string | null;
  email?: string | null;
  phone?: string | null;
  gstin?: string | null;
  requestCount: number;
  lastRequestAt?: string | null;
}

export interface BulkRequestsListArgs {
  status?: BulkRequestStatus | "all";
  search?: string;
  /** userId, or email for customers without an app account. */
  customer?: string;
  page?: number;
  limit?: number;
}

const KEY = ["admin", "bulk-orders"] as const;
const BASE = "/admin/bulk-orders";
const path = (id: string) => `${BASE}/${encodeURIComponent(id)}`;

export const GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

/* ── Reads ─────────────────────────────────────────────────────────────── */

export function useBulkRequests(args: BulkRequestsListArgs, enabled = true) {
  return useQuery({
    queryKey: [...KEY, "list", args],
    enabled,
    queryFn: async () => {
      const env = await getPaged<BulkRequestRow[]>(BASE, {
        params: {
          ...args,
          status: args.status && args.status !== "all" ? args.status : undefined,
          search: args.search?.trim() || undefined,
          customer: args.customer || undefined,
        },
      });
      const meta: PageMeta | undefined = env.meta ?? env.page;
      return { data: env.data ?? [], meta };
    },
    placeholderData: keepPreviousData,
  });
}

export function useBulkRequestCounts() {
  return useQuery({
    queryKey: [...KEY, "counts"],
    queryFn: () => get<BulkRequestCounts>(`${BASE}/counts`),
    refetchInterval: 60_000,
  });
}

/** New ("received") requests, for the sidebar badge. */
export function useBulkOrdersNewCount(enabled: boolean) {
  return useQuery({
    queryKey: [...KEY, "new-count"],
    queryFn: () => get<{ count: number }>(`${BASE}/new-count`),
    refetchInterval: 60_000,
    enabled,
  });
}

export function useBulkCustomers(search: string, enabled = true) {
  return useQuery({
    queryKey: [...KEY, "customers", search],
    enabled,
    queryFn: () =>
      get<BulkCustomer[]>(`${BASE}/customers`, { params: { search: search.trim() || undefined } }),
    placeholderData: keepPreviousData,
  });
}

export function useBulkRequest(id: string | null) {
  return useQuery({
    queryKey: [...KEY, "detail", id],
    enabled: !!id,
    queryFn: () => get<BulkRequestAdmin>(path(id as string)),
  });
}

/* ── Writes ────────────────────────────────────────────────────────────── */

/** Every write returns the full request: cache it and refresh the lists. */
function useRequestMutation<V, R extends BulkRequestAdmin = BulkRequestAdmin>(
  id: string,
  fn: (vars: V) => Promise<R>,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (data) => {
      qc.setQueryData([...KEY, "detail", id], data);
      qc.invalidateQueries({
        queryKey: KEY,
        predicate: (q) => q.queryKey[2] !== "detail",
      });
    },
  });
}

export interface BulkRequestPatch {
  status?: BulkRequestStatus;
  adminNote?: string | null;
  billing?: {
    businessName: string;
    contactName: string;
    email: string;
    phone: string;
    gstin: string;
    address: { line1: string; line2: string; city: string; state: string; pincode: string };
  };
}

export function useUpdateBulkRequest(id: string) {
  return useRequestMutation(id, (body: BulkRequestPatch) => patch<BulkRequestAdmin>(path(id), body));
}

export interface BulkQuoteInput {
  lines: {
    productId?: string;
    name: string;
    hsnCode?: string;
    gstRate?: number;
    qty: number;
    unitPrice: number;
  }[];
  discount?: number;
  delivery?: number;
  notes?: string;
  validUntil?: string | null;
}

export function useSaveBulkQuote(id: string) {
  return useRequestMutation(id, (body: BulkQuoteInput) => put<BulkRequestAdmin>(`${path(id)}/quote`, body));
}

/** Issued, but with something the admin should fix (bulkRequest.invoice.js). */
export type BulkInvoiceWarning = "SELLER_GSTIN_MISSING" | "INVOICE_STORAGE_UNAVAILABLE" | string;

export function useGenerateBulkInvoice(id: string) {
  return useRequestMutation(id, (_: void) =>
    post<BulkRequestAdmin & { warnings?: BulkInvoiceWarning[] }>(`${path(id)}/invoice`),
  );
}

export interface BulkSendResult {
  sentAt: string;
  email: { sent: boolean; to?: string | null };
  push: { sent: boolean };
  whatsappUrl: string | null;
}

export function useSendBulkInvoice(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { email?: boolean; push?: boolean }) =>
      post<BulkSendResult>(`${path(id)}/send`, body),
    // The send stamps the invoice and the timeline: reload the request.
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export interface BulkPaymentInput {
  status: BulkPaymentStatus;
  amountPaid?: number;
  method?: BulkPaymentMethod;
  reference?: string;
  paidAt?: string;
  note?: string;
}

export function useRecordBulkPayment(id: string) {
  return useRequestMutation(id, (body: BulkPaymentInput) =>
    post<BulkRequestAdmin>(`${path(id)}/payment`, body),
  );
}

export interface BulkCreateInput {
  customer:
    | { userId: string }
    | {
        businessName: string;
        contactName?: string;
        email: string;
        phone?: string;
        gstin?: string;
        address?: { line1?: string; line2?: string; city?: string; state?: string; pincode?: string };
      };
  /** Exactly one of productId / categoryId / customName per line. */
  items?: { productId?: string; categoryId?: string; customName?: string; qty: number }[];
  quote?: BulkQuoteInput;
}

export function useCreateBulkRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: BulkCreateInput) => post<BulkRequestAdmin>(BASE, body),
    onSuccess: (data) => {
      qc.setQueryData([...KEY, "detail", data.id], data);
      qc.invalidateQueries({ queryKey: KEY, predicate: (q) => q.queryKey[2] !== "detail" });
    },
  });
}

/* ── Invoice files ─────────────────────────────────────────────────────── */

/** Error bodies come back as Blobs when responseType is blob; read the message. */
async function blobErrorMessage(err: unknown, fallback: string): Promise<string> {
  const data = (err as { response?: { data?: unknown } })?.response?.data;
  if (data instanceof Blob) {
    try {
      const parsed = JSON.parse(await data.text());
      return parsed?.error?.message ?? fallback;
    } catch {
      return fallback;
    }
  }
  return (err as Error)?.message || fallback;
}

async function fetchInvoiceFile(id: string, sub: "preview" | "pdf"): Promise<Blob> {
  try {
    const resp = await api().get(`${path(id)}/invoice/${sub}`, {
      responseType: "blob",
      timeout: 60_000,
    });
    return resp.data as Blob;
  } catch (err) {
    throw new Error(await blobErrorMessage(err, "Could not load the invoice"));
  }
}

/** Open the HTML invoice in a new tab. The tab opens synchronously so popup blockers allow it. */
export async function previewBulkInvoice(id: string) {
  const tab = window.open("", "_blank");
  try {
    const blob = await fetchInvoiceFile(id, "preview");
    const url = URL.createObjectURL(new Blob([blob], { type: "text/html" }));
    if (tab) tab.location.href = url;
    else window.location.href = url;
  } catch (err) {
    tab?.close();
    throw err;
  }
}

export async function downloadBulkInvoice(id: string, invoiceNumber?: string | null) {
  const blob = await fetchInvoiceFile(id, "pdf");
  const url = URL.createObjectURL(new Blob([blob], { type: "application/pdf" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${(invoiceNumber ?? `bulk-invoice-${id}`).replace(/\//g, "-")}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
