"use client";

import { useState } from "react";
import { ColumnDef } from "@tanstack/react-table";
import { Banknote, AlertCircle, TrendingUp, CheckCircle, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

import { SearchInput } from "@/components/shared/search-input";
import { DataTable } from "@/components/shared/data-table";
import { StatusChip } from "@/components/shared/status-chip";
import {
  CodOrderRow,
  useCodOrders,
  useCodSummary,
  useMarkCodCollected,
} from "@/lib/api/cod";
import { formatINR } from "@/lib/utils/currency";
import { formatDate } from "@/lib/utils/date";

function CodStatusChip({ status }: { status: CodOrderRow["status"] }) {
  if (status === "collected") return <StatusChip status="Captured" />;
  if (status === "remitted") return <StatusChip status="Delivered" />;
  return <StatusChip status="Pending" />;
}

function MarkCollectedButton({ row }: { row: CodOrderRow }) {
  const mark = useMarkCodCollected();
  const onClick = async () => {
    try {
      await mark.mutateAsync({ orderId: row.id, amount: row.total });
      toast.success(`${row.orderNumber} marked collected`);
    } catch (err) {
      toast.error((err as Error).message || "Failed to update");
    }
  };
  if (row.status === "collected" || row.status === "remitted") return null;
  return (
    <button
      onClick={onClick}
      disabled={mark.isPending}
      className="bg-success/10 text-success font-medium text-xs rounded-button h-8 px-3 hover:bg-success/20 flex items-center gap-1 disabled:opacity-50"
    >
      <CheckCircle className="w-3.5 h-3.5" />
      {mark.isPending ? "Saving…" : "Mark Collected"}
    </button>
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
  const [status, setStatus] = useState<CodOrderRow["status"] | "all">("all");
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
      accessorKey: "city",
      header: "City",
      cell: ({ row }) => (
        <span className="text-text-secondary text-sm">{row.original.city}</span>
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
        row.original.collectedAt ? (
          <span className="text-text-secondary text-sm">{formatDate(row.original.collectedAt)}</span>
        ) : (
          <span className="text-text-tertiary text-sm">—</span>
        ),
    },
    {
      id: "actions",
      header: "",
      enableSorting: false,
      cell: ({ row }) => <MarkCollectedButton row={row.original} />,
    },
  ];

  return (
    <div>
      <div className="grid grid-cols-4 gap-4 mb-5">
        <KpiCard
          label="Pending COD"
          value={summary.isLoading ? "…" : String(summary.data?.pendingCount ?? 0)}
          icon={AlertCircle}
          color="#F59E0B"
        />
        <KpiCard
          label="Pending Amount"
          value={summary.isLoading ? "…" : formatINR(summary.data?.pendingAmount ?? 0)}
          icon={Banknote}
          color="#E8A020"
        />
        <KpiCard
          label="Collected Today"
          value={summary.isLoading ? "…" : String(summary.data?.collectedToday ?? 0)}
          icon={CheckCircle}
          color="#2D9B4E"
        />
        <KpiCard
          label="Collected Amount"
          value={summary.isLoading ? "…" : formatINR(summary.data?.collectedTodayAmount ?? 0)}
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
            setStatus(e.target.value as CodOrderRow["status"] | "all");
            setPage(1);
          }}
          className="bg-surface border border-divider rounded-input h-9 px-3 text-sm text-text-primary focus:outline-none focus:border-primary"
        >
          <option value="all">All</option>
          <option value="pending_collection">Pending</option>
          <option value="collected">Collected</option>
          <option value="remitted">Remitted</option>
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
