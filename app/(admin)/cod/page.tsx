"use client";

import { useState } from "react";
import { ColumnDef } from "@tanstack/react-table";
import { Banknote, AlertCircle, TrendingUp, CheckCircle, Loader2, RotateCcw } from "lucide-react";
import toast from "react-hot-toast";

import { SearchInput } from "@/components/shared/search-input";
import { DataTable } from "@/components/shared/data-table";
import { StatusChip } from "@/components/shared/status-chip";
import {
  CodOrderRow,
  CodStatus,
  useCodOrders,
  useCodSummary,
  useMarkCodCollected,
  useRetryCodCollection,
} from "@/lib/api/cod";
import { useCan } from "@/lib/hooks/use-can";
import { formatINR } from "@/lib/utils/currency";
import { formatDate } from "@/lib/utils/date";

function CodStatusChip({ status }: { status: CodStatus }) {
  if (status === "Collected") return <StatusChip status="Captured" />;
  if (status === "Failed") return <StatusChip status="Failed" />;
  return <StatusChip status="Pending" />;
}

function RowActions({ row, canWrite }: { row: CodOrderRow; canWrite: boolean }) {
  const mark = useMarkCodCollected();
  const retry = useRetryCodCollection();
  const [confirming, setConfirming] = useState(false);
  const [amount, setAmount] = useState(String(row.total));

  if (!canWrite || row.status === "Collected") return null;

  if (row.status === "Failed") {
    return (
      <button
        onClick={async () => {
          try {
            await retry.mutateAsync(row.id);
            toast.success(`${row.orderNumber} moved back to pending`);
          } catch (err) {
            toast.error((err as Error).message || "Couldn't retry this collection");
          }
        }}
        disabled={retry.isPending}
        className="text-primary font-medium text-xs rounded-button h-8 px-3 border border-divider hover:bg-surface-variant flex items-center gap-1 disabled:opacity-50"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        {retry.isPending ? "Saving…" : "Retry"}
      </button>
    );
  }

  if (!confirming) {
    return (
      <button
        onClick={() => {
          setAmount(String(row.total));
          setConfirming(true);
        }}
        className="bg-success/10 text-success font-medium text-xs rounded-button h-8 px-3 hover:bg-success/20 flex items-center gap-1"
      >
        <CheckCircle className="w-3.5 h-3.5" />
        Mark Collected
      </button>
    );
  }

  const value = Number(amount);
  const valid = amount.trim() !== "" && Number.isFinite(value) && value > 0;
  const submit = async () => {
    if (!valid) {
      toast.error("Enter the amount collected (more than ₹0)");
      return;
    }
    try {
      await mark.mutateAsync({ orderId: row.id, amount: Math.round(value * 100) / 100 });
      toast.success(`${row.orderNumber} marked collected`);
      setConfirming(false);
    } catch (err) {
      toast.error((err as Error).message || "Couldn't mark this order collected");
    }
  };

  return (
    <form
      className="flex items-center gap-1.5"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <span className="text-xs text-text-tertiary">₹</span>
      <input
        autoFocus
        type="number"
        min="0"
        step="0.01"
        inputMode="decimal"
        aria-label="Amount collected"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        className="w-24 h-8 px-2 text-sm rounded-input border border-divider focus:outline-none focus:border-primary"
      />
      <button
        type="submit"
        disabled={mark.isPending || !valid}
        className="bg-success text-white font-medium text-xs rounded-button h-8 px-3 disabled:opacity-50"
      >
        {mark.isPending ? "Saving…" : "Confirm"}
      </button>
      <button
        type="button"
        onClick={() => setConfirming(false)}
        disabled={mark.isPending}
        className="text-text-secondary text-xs h-8 px-2 hover:text-text-primary"
      >
        Cancel
      </button>
    </form>
  );
}

interface KpiProps {
  label: string;
  value: string;
  icon: React.ElementType;
  color: string;
}

function KpiCard({ label, value, icon: Icon, color }: KpiProps) {
  return (
    <div className="bg-surface rounded-card shadow-card p-5 flex items-center gap-3.5">
      <div
        className="w-11 h-11 rounded-card flex items-center justify-center flex-shrink-0"
        style={{ backgroundColor: `${color}18`, color }}
      >
        <Icon className="w-5 h-5" />
      </div>
      <div className="flex-1">
        <p className="text-xs text-text-secondary">{label}</p>
        <p className="text-2xl font-semibold leading-tight mt-0.5 text-text-primary">{value}</p>
      </div>
    </div>
  );
}

export default function CodPage() {
  const [status, setStatus] = useState<CodStatus | "all">("all");
  const { can } = useCan();
  const canWrite = can("cod:write");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const summary = useCodSummary();
  const { data, isLoading, isError, error, refetch, isFetching } = useCodOrders({
    status,
    search: search.trim() || undefined,
    page,
    limit: 25,
  });
  const rows = data?.data ?? [];
  const meta = data?.meta;

  const columns: ColumnDef<CodOrderRow>[] = [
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
      accessorKey: "address",
      header: "Address",
      cell: ({ row }) => (
        <span className="text-text-secondary text-sm">{row.original.address || "—"}</span>
      ),
    },
    {
      accessorKey: "total",
      header: "Amount",
      cell: ({ row }) => (
        <span className="text-text-primary font-semibold text-sm">{formatINR(row.original.total)}</span>
      ),
    },
    {
      accessorKey: "agent",
      header: "Agent",
      cell: ({ row }) => (
        <span className="text-text-secondary text-sm">{row.original.agent ?? "—"}</span>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <CodStatusChip status={row.original.status} />,
    },
    {
      accessorKey: "collectedAt",
      header: "Collected",
      cell: ({ row }) =>
        row.original.status === "Collected" ? (
          <span className="text-text-secondary text-sm">
            {formatINR(row.original.collected ?? row.original.total)}
            {row.original.collectedAt ? ` · ${formatDate(row.original.collectedAt)}` : ""}
          </span>
        ) : (
          <span className="text-text-tertiary text-sm">—</span>
        ),
    },
    {
      id: "actions",
      header: "",
      enableSorting: false,
      cell: ({ row }) => <RowActions row={row.original} canWrite={canWrite} />,
    },
  ];

  return (
    <div>
      <div className="grid grid-cols-4 gap-4 mb-5">
        <KpiCard
          label="Pending Collection"
          value={summary.isLoading ? "…" : formatINR(summary.data?.pendingCollection ?? 0)}
          icon={AlertCircle}
          color="#F59E0B"
        />
        <KpiCard
          label="COD Orders Today"
          value={
            summary.isLoading
              ? "…"
              : `${summary.data?.codOrdersToday ?? 0} · ${summary.data?.conversionRate ?? 0}% collected`
          }
          icon={Banknote}
          color="#E8A020"
        />
        <KpiCard
          label="Cash Collected Today"
          value={summary.isLoading ? "…" : formatINR(summary.data?.cashCollectedToday ?? 0)}
          icon={CheckCircle}
          color="#2D9B4E"
        />
        <KpiCard
          label="Collected This Month"
          value={summary.isLoading ? "…" : formatINR(summary.data?.thisMonth ?? 0)}
          icon={TrendingUp}
          color="#1C2951"
        />
      </div>

      <div className="bg-surface rounded-card shadow-card p-3 mb-4 flex items-center gap-3 flex-wrap">
        <SearchInput
          placeholder="Search order or customer…"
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
            setStatus(e.target.value as CodStatus | "all");
            setPage(1);
          }}
          className="bg-surface border border-divider rounded-input h-9 px-3 text-sm text-text-primary focus:outline-none focus:border-primary"
        >
          <option value="all">All</option>
          <option value="Pending">Pending</option>
          <option value="Collected">Collected</option>
          <option value="Failed">Failed</option>
        </select>
      </div>

      <div className="bg-surface rounded-card shadow-card overflow-hidden">
        {isLoading && rows.length === 0 ? (
          <div className="py-16 text-center text-text-tertiary text-sm flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading COD orders…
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
              emptyTitle="No COD orders"
              emptyDescription="Adjust the filters or check back later"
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
