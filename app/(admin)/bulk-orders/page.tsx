"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Boxes, FilePlus2, Mail, Phone } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { QueryError, TableSkeleton } from "@/components/shared/query-error";
import { SearchInput } from "@/components/shared/search-input";
import { BulkStatusChip, PaymentChip, SourceBadge, inr2, useDebounced } from "@/components/features/bulk-orders/bulk-ui";
import { NewBillModal } from "@/components/features/bulk-orders/new-bill-modal";
import {
  BULK_REQUEST_STATUSES,
  BulkRequestRow,
  BulkRequestStatus,
  useBulkRequestCounts,
  useBulkRequests,
} from "@/lib/api/bulk-orders";
import { useCan } from "@/lib/hooks/use-can";
import { formatDate } from "@/lib/utils/date";

type Tab = "all" | BulkRequestStatus;

const TABS: { v: Tab; l: string }[] = [
  { v: "all", l: "All" },
  ...BULK_REQUEST_STATUSES.map((s) => ({ v: s.value as Tab, l: s.label })),
];

function itemSummary(r: BulkRequestRow) {
  const count = r.itemCount ?? r.items?.length ?? 0;
  const qty = r.totalQty ?? (r.items ?? []).reduce((s, it) => s + (Number(it.qty) || 0), 0);
  return { count, qty };
}

export default function BulkOrdersPage() {
  const router = useRouter();
  const { can } = useCan();
  const canWrite = can("orders:write");
  const [tab, setTab] = useState<Tab>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [newBillOpen, setNewBillOpen] = useState(false);
  const debounced = useDebounced(search);

  useEffect(() => setPage(1), [debounced]);

  const counts = useBulkRequestCounts();
  const { data, isLoading, isError, error, refetch, isFetching } = useBulkRequests({
    status: tab,
    search: debounced,
    page,
    limit: 20,
  });
  const rows = data?.data ?? [];
  const meta = data?.meta;
  const filtered = !!debounced.trim() || tab !== "all";

  return (
    <div>
      <div className="bg-surface rounded-card shadow-card p-3 mb-4 flex items-center gap-3 flex-wrap">
        <div className="flex gap-1.5 flex-1 flex-wrap" role="tablist">
          {TABS.map((t) => {
            const active = tab === t.v;
            const n = counts.data?.[t.v];
            return (
              <button
                key={t.v}
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setTab(t.v);
                  setPage(1);
                }}
                className={`inline-flex items-center gap-1.5 rounded-pill px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  active ? "bg-primary text-white" : "bg-surface text-text-primary border border-divider"
                }`}
              >
                {t.l}
                {!!n && (
                  <span
                    className={`px-1.5 rounded-pill text-[10.5px] font-semibold ${
                      active
                        ? "bg-white/20 text-white"
                        : t.v === "received"
                          ? "bg-accent text-text-primary"
                          : "bg-surface-variant text-text-secondary"
                    }`}
                  >
                    {n}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <SearchInput placeholder="Search request no, business, email, phone…" value={search} onChange={setSearch} width="w-72" />
        {canWrite && (
          <button
            onClick={() => setNewBillOpen(true)}
            className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-10 px-4 flex items-center gap-1.5 transition-colors"
          >
            <FilePlus2 className="w-4 h-4" /> New bulk bill
          </button>
        )}
      </div>

      {isError ? (
        <div className="bg-surface rounded-card shadow-card">
          <QueryError
            title="Couldn't load bulk requests"
            detail={(error as Error)?.message}
            onRetry={() => refetch()}
            retrying={isFetching}
          />
        </div>
      ) : isLoading && rows.length === 0 ? (
        <div className="bg-surface rounded-card shadow-card">
          <TableSkeleton rows={8} cols={8} />
        </div>
      ) : rows.length === 0 ? (
        <div className="bg-surface rounded-card shadow-card p-12">
          <EmptyState
            icon={Boxes}
            title={filtered ? "No bulk requests match" : "No bulk requests yet"}
            description={
              filtered
                ? "Try another tab or search."
                : "Bulk requests customers send from the app appear here. You can also start a bill yourself with “New bulk bill”."
            }
          />
        </div>
      ) : (
        <div className="bg-surface rounded-card shadow-card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-text-tertiary text-xs border-b border-divider">
                <th className="px-4 py-3 font-medium">Request no</th>
                <th className="px-4 py-3 font-medium">Business</th>
                <th className="px-4 py-3 font-medium">Contact</th>
                <th className="px-4 py-3 font-medium">Items</th>
                <th className="px-4 py-3 font-medium text-right">Quote total</th>
                <th className="px-4 py-3 font-medium">Payment</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Created</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const { count, qty } = itemSummary(r);
                const total = r.quoteTotal ?? r.quote?.total ?? null;
                const email = r.billing?.email ?? r.email;
                const phone = r.billing?.phone ?? r.phone;
                const href = `/bulk-orders/${encodeURIComponent(r.id)}`;
                return (
                  <tr
                    key={r.id}
                    onClick={() => router.push(href)}
                    className="border-b border-divider last:border-0 hover:bg-surface-variant cursor-pointer"
                  >
                    <td className="px-4 py-3 whitespace-nowrap">
                      <a
                        href={href}
                        onClick={(e) => {
                          e.preventDefault();
                          router.push(href);
                        }}
                        className="text-primary font-semibold text-sm hover:text-accent transition-colors"
                      >
                        {r.requestNumber}
                      </a>
                      <div className="mt-1">
                        <SourceBadge source={r.source} />
                      </div>
                    </td>
                    <td className="px-4 py-3 max-w-[220px]">
                      <p className="text-text-primary font-medium truncate">
                        {r.billing?.businessName || r.businessName || r.customer?.name || "—"}
                      </p>
                      {(r.billing?.contactName || r.contactName) && (
                        <p className="text-text-tertiary text-xs truncate">{r.billing?.contactName || r.contactName}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {email && (
                        <p className="flex items-center gap-1.5 text-text-secondary">
                          <Mail className="w-3 h-3 text-text-tertiary" /> {email}
                        </p>
                      )}
                      {phone && (
                        <p className="flex items-center gap-1.5 text-text-secondary mt-0.5">
                          <Phone className="w-3 h-3 text-text-tertiary" /> {phone}
                        </p>
                      )}
                      {!email && !phone && <span className="text-text-tertiary">—</span>}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="text-text-primary">
                        {count} line{count === 1 ? "" : "s"}
                      </p>
                      <p className="text-text-tertiary text-xs">{qty.toLocaleString("en-IN")} units</p>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {total != null ? (
                        <span className="text-text-primary font-semibold">{inr2(total)}</span>
                      ) : (
                        <span className="text-text-tertiary text-xs">Not priced</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <PaymentChip status={r.payment?.status} />
                    </td>
                    <td className="px-4 py-3">
                      <BulkStatusChip status={r.status} />
                    </td>
                    <td className="px-4 py-3 text-text-secondary whitespace-nowrap">{formatDate(r.createdAt)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {meta && (meta.totalPages ?? 1) > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-divider">
              <span className="text-xs text-text-tertiary">
                Page {meta.page ?? page} of {meta.totalPages ?? 1}
                {meta.total != null ? ` · ${meta.total} total` : ""}
                {isFetching ? " · refreshing…" : ""}
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={(meta.page ?? page) <= 1}
                  className="px-3 py-1 text-xs rounded-input border border-divider disabled:opacity-40 hover:bg-surface-variant"
                >
                  Prev
                </button>
                <button
                  onClick={() => setPage((p) => p + 1)}
                  disabled={(meta.page ?? page) >= (meta.totalPages ?? 1)}
                  className="px-3 py-1 text-xs rounded-input border border-divider disabled:opacity-40 hover:bg-surface-variant"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {canWrite && <NewBillModal open={newBillOpen} onClose={() => setNewBillOpen(false)} />}
    </div>
  );
}
