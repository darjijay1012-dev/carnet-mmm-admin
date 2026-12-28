"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ColumnDef } from "@tanstack/react-table";
import { Loader2 } from "lucide-react";

import { SearchInput } from "@/components/shared/search-input";
import { DataTable } from "@/components/shared/data-table";
import { StatusChip } from "@/components/shared/status-chip";
import { ReturnDetailModal } from "@/components/features/returns/return-detail-modal";
import { AdminReturnRow, ReturnStatus, useAdminReturns } from "@/lib/api/returns";
import { formatDate } from "@/lib/utils/date";
import { formatINR } from "@/lib/utils/currency";

const STATUS_TABS: { v: ReturnStatus | "all"; label: string }[] = [
  { v: "all", label: "All" },
  { v: "requested", label: "To answer" },
  { v: "approved", label: "To pick up" },
  { v: "picked", label: "Picked up" },
  { v: "item_received", label: "Item is back" },
  { v: "received", label: "Refund on the way" },
  { v: "refunded", label: "Paid back" },
  { v: "rejected", label: "Said no" },
];

/** What needs doing next, shown in the row so the list works as a to-do list. */
function nextStep(r: AdminReturnRow): string | null {
  if (r.status === "requested") return "Say yes or no";
  if (r.status === "approved" && !r.pickup?.awb) return "Book the pickup";
  if (r.status === "item_received") return "Pay them back";
  if (r.refund?.status === "failed") return "Refund did not go through";
  return null;
}

function ReturnsPageInner() {
  const router = useRouter();
  const params = useSearchParams();
  const [status, setStatus] = useState<ReturnStatus | "all">("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<string | null>(params.get("open"));

  // Deep links from the order page and the notification bell: /returns?open=<id>
  useEffect(() => {
    setOpenId(params.get("open"));
  }, [params]);

  const open = (id: string | null) => {
    setOpenId(id);
    router.replace(id ? `/returns?open=${id}` : "/returns", { scroll: false });
  };

  const { data, isLoading, isError, error, refetch, isFetching } = useAdminReturns({
    status,
    search: search.trim() || undefined,
    page,
    limit: 25,
  });
  const rows = data?.data ?? [];
  const meta = data?.meta;

  const columns: ColumnDef<AdminReturnRow>[] = [
    {
      accessorKey: "orderNumber",
      header: "Order",
      cell: ({ row }) => (
        <div>
          <span className="text-primary font-semibold text-sm">{row.original.orderNumber}</span>
        </div>
      ),
    },
    {
      accessorKey: "customer",
      header: "Customer",
      cell: ({ row }) => <span className="text-text-primary text-sm">{row.original.customer}</span>,
    },
    {
      accessorKey: "reason",
      header: "Reason",
      cell: ({ row }) => <span className="text-text-secondary text-sm">{row.original.reason}</span>,
    },
    {
      id: "pickup",
      header: "Tracking number",
      cell: ({ row }) =>
        row.original.pickup?.awb ? (
          <div>
            <span className="text-text-primary font-mono text-xs">{row.original.pickup.awb}</span>
            <p className="text-text-tertiary text-xs">{row.original.pickup.courierLabel}</p>
          </div>
        ) : (
          <span className="text-text-tertiary text-sm">—</span>
        ),
    },
    {
      accessorKey: "refundAmount",
      header: "Pay back",
      cell: ({ row }) => (
        <div>
          <span className="text-text-primary font-semibold text-sm">{formatINR(row.original.refundAmount ?? 0)}</span>
          <p className="text-text-tertiary text-xs">{row.original.paymentMethod === "cod" ? "You pay by UPI or cash" : "Goes back online"}</p>
        </div>
      ),
    },
    {
      accessorKey: "requestedAt",
      header: "Asked on",
      cell: ({ row }) => <span className="text-text-secondary text-sm">{formatDate(row.original.requestedAt)}</span>,
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const step = nextStep(row.original);
        return (
          <div className="flex flex-col items-start gap-1">
            <StatusChip status={row.original.statusLabel} />
            {step && <span className="text-xs font-medium text-accent-dark">→ {step}</span>}
          </div>
        );
      },
    },
    {
      id: "actions",
      header: "",
      enableSorting: false,
      cell: ({ row }) => (
        <button
          onClick={() => open(row.original.id)}
          className="border border-divider text-text-primary text-sm font-medium rounded-button h-11 px-4 hover:bg-surface-variant"
        >
          Open
        </button>
      ),
    },
  ];

  return (
    <div>
      <div className="bg-surface rounded-card shadow-card p-3 mb-4 flex items-center gap-2 flex-wrap">
        {STATUS_TABS.map((t) => {
          const active = status === t.v;
          return (
            <button
              key={t.v}
              onClick={() => {
                setStatus(t.v);
                setPage(1);
              }}
              className={`h-11 px-4 rounded-pill text-sm font-medium whitespace-nowrap transition-colors ${
                active ? "bg-primary text-white" : "bg-surface text-text-primary border border-divider"
              }`}
            >
              {t.label}
            </button>
          );
        })}
        <SearchInput
          placeholder="Search by order or customer"
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          width="flex-1 min-w-[220px]"
        />
      </div>

      <div className="bg-surface rounded-card shadow-card overflow-hidden">
        {isLoading && rows.length === 0 ? (
          <div className="py-16 text-center text-text-tertiary text-sm flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading returns…
          </div>
        ) : (
          <>
            <DataTable
              error={isError ? error : undefined}
              isLoading={isLoading}
              isRetrying={isFetching}
              onRetry={() => refetch()}
              columns={columns}
              data={rows}
              emptyTitle="No returns here"
            />
            {meta && (meta.totalPages ?? 1) > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-divider">
                <span className="text-xs text-text-tertiary">
                  Page {meta.page ?? 1} of {meta.totalPages ?? 1}
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={(meta.page ?? 1) <= 1}
                    className="px-3 py-1 text-xs rounded-input border border-divider disabled:opacity-40 hover:bg-surface-variant"
                  >
                    Prev
                  </button>
                  <button
                    onClick={() => setPage((p) => p + 1)}
                    disabled={(meta.page ?? 1) >= (meta.totalPages ?? 1)}
                    className="px-3 py-1 text-xs rounded-input border border-divider disabled:opacity-40 hover:bg-surface-variant"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <ReturnDetailModal id={openId} onClose={() => open(null)} />
    </div>
  );
}

export default function ReturnsPage() {
  // useSearchParams needs a Suspense boundary in the app router.
  return (
    <Suspense fallback={null}>
      <ReturnsPageInner />
    </Suspense>
  );
}
