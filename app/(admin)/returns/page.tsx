"use client";

import { useState } from "react";
import { ColumnDef } from "@tanstack/react-table";
import { CheckCircle, XCircle, RefreshCw, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

import { SearchInput } from "@/components/shared/search-input";
import { DataTable } from "@/components/shared/data-table";
import { StatusChip } from "@/components/shared/status-chip";
import {
  AdminReturnRow,
  ReturnStatus,
  useAdminReturns,
  useApproveReturn,
  useCompleteReturn,
  useRefundReturn,
  useRejectReturn,
} from "@/lib/api/returns";
import { formatDate } from "@/lib/utils/date";
import { formatINR } from "@/lib/utils/currency";

const STATUS_TABS: { v: ReturnStatus | "all"; label: string }[] = [
  { v: "all", label: "All" },
  { v: "requested", label: "Pending" },
  { v: "approved", label: "Approved" },
  { v: "received", label: "Refund Initiated" },
  { v: "refunded", label: "Refunded" },
  { v: "rejected", label: "Rejected" },
];

/** StatusChip palette keys for each return state. */
function statusChipLabel(s: ReturnStatus) {
  return (
    {
      requested: "Pending",
      approved: "Approved",
      picked: "Dispatched",
      received: "Confirmed",
      refunded: "Refunded",
      rejected: "Rejected",
    }[s] ?? "Pending"
  );
}

/** Asks for a refund amount, defaulting to the row's expected amount. */
function askAmount(row: AdminReturnRow): number | null {
  const fallback = row.refundAmount != null ? String(row.refundAmount) : "";
  const raw = window.prompt("Refund amount (₹)", fallback);
  if (raw == null) return null; // cancelled
  const amount = Number(raw);
  if (!Number.isFinite(amount) || amount <= 0) {
    toast.error("Enter a valid amount greater than 0");
    return null;
  }
  return amount;
}

function ActionButtons({ row }: { row: AdminReturnRow }) {
  const approve = useApproveReturn(row.id);
  const reject = useRejectReturn(row.id);
  const refund = useRefundReturn(row.id);
  const complete = useCompleteReturn(row.id);
  const busy =
    approve.isPending ||
    reject.isPending ||
    refund.isPending ||
    complete.isPending;

  const wrap = async (label: string, fn: () => Promise<unknown>) => {
    try {
      await fn();
      toast.success(`Return ${label}`);
    } catch (err) {
      toast.error((err as Error).message || "Failed");
    }
  };

  const onApprove = () => {
    const refundAmount = askAmount(row);
    if (refundAmount == null) return;
    wrap("approved", () => approve.mutateAsync({ refundAmount }));
  };
  const onReject = () => {
    const reason = window.prompt("Reason for rejecting this return?");
    if (reason == null || !reason.trim()) return;
    wrap("rejected", () => reject.mutateAsync({ reason: reason.trim() }));
  };
  const onRefund = () => {
    const amount = askAmount(row);
    if (amount == null) return;
    // A COD order has no online payment to reverse: the admin pays the
    // customer by UPI/bank and records it here as a manual refund.
    const isCod = row.paymentMethod === "cod";
    if (
      isCod &&
      !window.confirm(
        "This was a Cash on Delivery order. Refund the customer by UPI/bank transfer, then press OK to record it as a manual refund.",
      )
    ) {
      return;
    }
    wrap("refund initiated", () =>
      refund.mutateAsync({
        amount,
        method: isCod ? "manual" : "razorpay",
        idempotencyKey: `ret-${row.id}-${Math.round(amount * 100)}`,
      }),
    );
  };
  const onComplete = () => wrap("completed", () => complete.mutateAsync());

  const s = row.status;
  const isPending = s === "requested";
  const isApproved = s === "approved" || s === "picked";
  const isRefunding = s === "received";

  if (busy) {
    return <Loader2 className="w-4 h-4 animate-spin text-text-tertiary" />;
  }
  if (!isPending && !isApproved && !isRefunding) return null;

  return (
    <div className="flex items-center gap-1">
      {isPending && (
        <>
          <button
            onClick={onApprove}
            className="p-1.5 rounded text-success hover:bg-success-surface"
            title="Approve"
          >
            <CheckCircle className="w-4 h-4" />
          </button>
          <button
            onClick={onReject}
            className="p-1.5 rounded text-error hover:bg-error-surface"
            title="Reject"
          >
            <XCircle className="w-4 h-4" />
          </button>
        </>
      )}
      {isApproved && (
        <button
          onClick={onRefund}
          className="p-1.5 rounded text-primary hover:bg-primary-surface"
          title="Process refund"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      )}
      {isRefunding && (
        <button
          onClick={onComplete}
          className="p-1.5 rounded text-success hover:bg-success-surface"
          title="Mark completed"
        >
          <CheckCircle className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}

export default function ReturnsPage() {
  const [status, setStatus] = useState<ReturnStatus | "all">("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const { data, isLoading } = useAdminReturns({
    status,
    search: search.trim() || undefined,
    page,
    limit: 25,
  });
  const rows = data?.data ?? [];
  const meta = data?.meta;

  const columns: ColumnDef<AdminReturnRow>[] = [
    {
      accessorKey: "id",
      header: "Return ID",
      cell: ({ row }) => (
        <span className="text-text-tertiary text-xs font-mono">{row.original.id}</span>
      ),
    },
    {
      accessorKey: "orderNumber",
      header: "Order",
      cell: ({ row }) => (
        <span className="text-primary font-semibold text-sm">{row.original.orderNumber}</span>
      ),
    },
    {
      accessorKey: "customer",
      header: "Customer",
      cell: ({ row }) => (
        <span className="text-text-primary text-sm">{row.original.customer}</span>
      ),
    },
    {
      accessorKey: "reason",
      header: "Reason",
      cell: ({ row }) => (
        <span className="text-text-secondary text-sm">{row.original.reason}</span>
      ),
    },
    {
      accessorKey: "refundAmount",
      header: "Amount",
      cell: ({ row }) =>
        row.original.refundAmount != null ? (
          <span className="text-text-primary font-semibold text-sm">
            {formatINR(row.original.refundAmount)}
          </span>
        ) : (
          <span className="text-text-tertiary text-sm">—</span>
        ),
    },
    {
      accessorKey: "requestedAt",
      header: "Requested",
      cell: ({ row }) => (
        <span className="text-text-secondary text-sm">{formatDate(row.original.requestedAt)}</span>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <span title={row.original.statusLabel}>
          <StatusChip status={statusChipLabel(row.original.status)} />
        </span>
      ),
    },
    {
      id: "actions",
      header: "",
      enableSorting: false,
      cell: ({ row }) => <ActionButtons row={row.original} />,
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
              className={`px-3 py-1.5 rounded-pill text-xs font-medium whitespace-nowrap transition-colors ${
                active ? "bg-primary text-white" : "bg-surface text-text-primary border border-divider"
              }`}
            >
              {t.label}
            </button>
          );
        })}
        <SearchInput
          placeholder="Search return ID, order, customer…"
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
              columns={columns}
              data={rows}
              emptyTitle="No return requests"
              emptyDescription="Try a different filter"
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
    </div>
  );
}
