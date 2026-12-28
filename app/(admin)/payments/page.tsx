"use client";

import { useState } from "react";
import { ColumnDef } from "@tanstack/react-table";
import { Download, ExternalLink, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

import { SearchInput } from "@/components/shared/search-input";
import { DataTable } from "@/components/shared/data-table";
import { StatusChip } from "@/components/shared/status-chip";
import {
  AdminPaymentRow,
  exportPayments,
  PaymentMethod,
  PaymentStatus,
  useAdminPayments,
} from "@/lib/api/payments";
import { formatINR } from "@/lib/utils/currency";
import { formatDate } from "@/lib/utils/date";

function statusLabel(s: PaymentStatus): string {
  return {
    captured: "Captured",
    authorized: "Awaiting payment",
    failed: "Failed",
    refunded: "Refunded",
    pending: "Awaiting payment",
  }[s];
}

export default function PaymentsPage() {
  const [status, setStatus] = useState<PaymentStatus | "all">("all");
  const [method, setMethod] = useState<PaymentMethod | "all">("all");
  const [search, setSearch] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);

  const filters = {
    status,
    method,
    search: search.trim() || undefined,
    dateFrom: dateFrom || undefined,
    dateTo: dateTo || undefined,
    page,
    limit: 25,
  };
  const { data, isLoading, isError, error, refetch, isFetching } = useAdminPayments(filters);
  const rows = data?.data ?? [];
  const meta = data?.meta;

  const handleExport = async () => {
    if (dateFrom && dateTo && dateFrom > dateTo) {
      toast.error("The start date is after the end date");
      return;
    }
    setExporting(true);
    try {
      await exportPayments(filters);
      toast.success("Downloaded");
    } catch (err) {
      toast.error((err as Error).message || "Couldn't download");
    } finally {
      setExporting(false);
    }
  };

  const columns: ColumnDef<AdminPaymentRow>[] = [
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
      accessorKey: "method",
      header: "Paid by",
      cell: ({ row }) => (
        <span className="text-text-secondary text-sm">{row.original.method === "COD" ? "Cash on delivery" : row.original.method}</span>
      ),
    },
    {
      accessorKey: "amount",
      header: "Amount",
      cell: ({ row }) => (
        <div>
          <p className="text-text-primary font-semibold text-sm">{formatINR(row.original.amount)}</p>
          {(row.original.refundedAmount ?? 0) > 0 && (
            <p className="text-xs text-text-tertiary">
              − {formatINR(row.original.refundedAmount ?? 0)} refunded
            </p>
          )}
        </div>
      ),
    },
    {
      accessorKey: "razorpayPaymentId",
      header: "Payment number",
      cell: ({ row }) =>
        row.original.razorpayPaymentId ? (
          <a
            href={`https://dashboard.razorpay.com/app/payments/${row.original.razorpayPaymentId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono text-xs text-primary hover:text-accent flex items-center gap-1"
            onClick={(e) => e.stopPropagation()}
          >
            {row.original.razorpayPaymentId}
            <ExternalLink className="w-3 h-3" />
          </a>
        ) : (
          <span className="text-text-tertiary text-xs">—</span>
        ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <StatusChip status={statusLabel(row.original.status)} />,
    },
    {
      accessorKey: "capturedAt",
      header: "Date",
      cell: ({ row }) =>
        row.original.capturedAt ? (
          <span className="text-text-secondary text-sm">{formatDate(row.original.capturedAt)}</span>
        ) : (
          <span className="text-text-tertiary text-sm">—</span>
        ),
    },
  ];

  return (
    <div>
      <div className="bg-surface rounded-card shadow-card p-3 mb-4 flex items-center gap-3 flex-wrap">
        <SearchInput
          placeholder="Search by order, customer or payment number"
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          width="flex-1 min-w-[220px]"
        />
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as PaymentStatus | "all");
            setPage(1);
          }}
          className="bg-surface border border-divider rounded-input h-11 px-3 text-sm text-text-primary focus:outline-none focus:border-primary"
        >
          <option value="all">All payments</option>
          <option value="captured">Paid</option>
          <option value="pending">Not paid yet</option>
          <option value="failed">Failed</option>
          <option value="refunded">Paid back</option>
        </select>
        <select
          value={method}
          onChange={(e) => {
            setMethod(e.target.value as PaymentMethod | "all");
            setPage(1);
          }}
          className="bg-surface border border-divider rounded-input h-11 px-3 text-sm text-text-primary focus:outline-none focus:border-primary"
        >
          <option value="all">Any way of paying</option>
          <option value="UPI">UPI</option>
          <option value="Card">Card</option>
          <option value="Netbanking">Netbanking</option>
          <option value="Wallet">Wallet</option>
          <option value="EMI">EMI</option>
          <option value="Pay Later">Pay Later</option>
          <option value="COD">Cash on delivery</option>
        </select>
        <div className="flex items-center gap-2 bg-surface-variant rounded-input px-3 h-9 text-xs text-text-secondary">
          <input
            type="date"
            aria-label="From date"
            value={dateFrom}
            max={dateTo || undefined}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
            className="bg-transparent border-0 focus:outline-none text-xs"
          />
          <span>→</span>
          <input
            type="date"
            aria-label="To date"
            value={dateTo}
            min={dateFrom || undefined}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
            className="bg-transparent border-0 focus:outline-none text-xs"
          />
        </div>
        <button
          onClick={handleExport}
          disabled={exporting}
          className="border border-divider text-text-secondary font-medium text-sm rounded-button h-11 px-4 hover:bg-surface-variant flex items-center gap-2 disabled:opacity-50"
        >
          <Download className="w-3.5 h-3.5" />
          {exporting ? "Downloading…" : "Download"}
        </button>
      </div>

      <div className="bg-surface rounded-card shadow-card overflow-hidden">
        {isLoading && rows.length === 0 ? (
          <div className="py-16 text-center text-text-tertiary text-sm flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading payments…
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
              emptyTitle="No payments found"
            />
            {meta && (meta.totalPages ?? 1) > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-divider">
                <span className="text-xs text-text-tertiary">
                  Page {meta.page ?? 1} of {meta.totalPages ?? 1} · {meta.total ?? 0} total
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
