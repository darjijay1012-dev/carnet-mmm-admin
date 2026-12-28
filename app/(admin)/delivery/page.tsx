"use client";

import { useState } from "react";
import { ColumnDef } from "@tanstack/react-table";
import { Truck, Package, Check, Loader2 } from "lucide-react";

import { SearchInput } from "@/components/shared/search-input";
import { DataTable } from "@/components/shared/data-table";
import { StatusChip } from "@/components/shared/status-chip";
import {
  DeliveryRow,
  DeliveryStatus,
  useDeliveries,
} from "@/lib/api/delivery";
import { formatDate } from "@/lib/utils/date";

const STATUS_TABS: { v: DeliveryStatus | "all"; label: string }[] = [
  { v: "all", label: "All" },
  { v: "Packed", label: "Packed" },
  { v: "Dispatched", label: "Sent" },
  { v: "Out for Delivery", label: "Out for delivery" },
  { v: "Delivered", label: "Delivered" },
];

function KpiCard({
  label,
  value,
  icon: Icon,
  color,
}: {
  label: string;
  value: string;
  icon: React.ElementType;
  color: string;
}) {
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

export default function DeliveryPage() {
  const [status, setStatus] = useState<DeliveryStatus | "all">("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, error, refetch, isFetching } = useDeliveries({
    status,
    search: search.trim() || undefined,
    page,
    limit: 25,
  });
  const rows = data?.data ?? [];
  const meta = data?.meta;

  const counts = {
    dispatched: rows.filter((r) => r.status === "Dispatched").length,
    out: rows.filter((r) => r.status === "Out for Delivery").length,
    delivered: rows.filter((r) => r.status === "Delivered").length,
  };

  const columns: ColumnDef<DeliveryRow>[] = [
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
      accessorKey: "awb",
      header: "Tracking number",
      cell: ({ row }) =>
        row.original.awb ? (
          <span className="text-text-secondary text-xs font-mono">{row.original.awb}</span>
        ) : (
          <span className="text-text-tertiary text-xs">—</span>
        ),
    },
    {
      accessorKey: "agent",
      header: "Delivery person",
      cell: ({ row }) => (
        <span className="text-text-secondary text-sm">{row.original.agent ?? "—"}</span>
      ),
    },
    {
      accessorKey: "zone",
      header: "Area",
      cell: ({ row }) => (
        <span className="text-text-secondary text-sm">{row.original.zone ?? "—"}</span>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <StatusChip status={row.original.status} />,
    },
    {
      accessorKey: "expectedAt",
      header: "Arrives",
      cell: ({ row }) =>
        row.original.expectedAt ? (
          <span className="text-text-secondary text-sm">{formatDate(row.original.expectedAt)}</span>
        ) : (
          <span className="text-text-tertiary text-sm">—</span>
        ),
    },
  ];

  return (
    <div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
        <KpiCard
          label="Sent"
          value={String(counts.dispatched)}
          icon={Package}
          color="#1C2951"
        />
        <KpiCard
          label="Out for delivery"
          value={String(counts.out)}
          icon={Truck}
          color="#E8650A"
        />
        <KpiCard
          label="Delivered"
          value={String(counts.delivered)}
          icon={Check}
          color="#2D9B4E"
        />
      </div>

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
          placeholder="Search by order, customer or tracking number"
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
            <Loader2 className="w-4 h-4 animate-spin" /> Loading parcels…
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
              emptyTitle="No parcels here"
              emptyDescription="A parcel shows up here once you mark its order as packed or sent."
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
