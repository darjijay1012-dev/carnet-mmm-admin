"use client";

import { useState } from "react";
import Link from "next/link";
import { ColumnDef } from "@tanstack/react-table";
import { Eye, Download, Loader2 } from "lucide-react";
import { useCan } from "@/lib/hooks/use-can";
import toast from "react-hot-toast";

import { SearchInput } from "@/components/shared/search-input";
import { StatusChip } from "@/components/shared/status-chip";
import { DataTable } from "@/components/shared/data-table";
import { BulkBadge } from "@/components/features/orders/bulk-order-card";
import { ModalWrapper } from "@/components/shared/modal-wrapper";
import {
  ADMIN_ORDER_STATUSES,
  AdminOrderListRow,
  AdminOrderStatus,
  exportOrders,
  useAdminOrderCounts,
  useAdminOrders,
  useBulkUpdateOrderStatus,
} from "@/lib/api/orders";
import { formatINR } from "@/lib/utils/currency";
import { formatDate } from "@/lib/utils/date";
import { orderStatusLabel } from "@/lib/utils/order-status";

type FilterTab = "All" | AdminOrderStatus;

const TABS: { label: string; value: FilterTab }[] = [
  { label: "All", value: "All" },
  { label: "New", value: "Placed" },
  { label: "Confirmed", value: "Confirmed" },
  { label: "Packed", value: "Packed" },
  { label: "Dispatched", value: "Dispatched" },
  { label: "Out for Delivery", value: "Out for Delivery" },
  { label: "Delivered", value: "Delivered" },
  { label: "Cancelled", value: "Cancelled" },
  { label: "Return", value: "Return Requested" },
];

export default function OrdersPage() {
  const [activeTab, setActiveTab] = useState<FilterTab>("All");
  const [search, setSearch] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [bulkStatus, setBulkStatus] = useState<AdminOrderStatus>("Confirmed");
  const [bulkNote, setBulkNote] = useState("");
  const [exporting, setExporting] = useState(false);
  const { can } = useCan();
  const canWrite = can("orders:write");
  const canExport = can("orders:export");

  const filters = {
    status: activeTab,
    search: search.trim() || undefined,
    dateFrom: dateFrom || undefined,
    dateTo: dateTo || undefined,
  };

  const { data, isLoading, isFetching, isError, error, refetch } = useAdminOrders({
    ...filters,
    page,
    limit: 20,
  });
  const counts = useAdminOrderCounts();
  const bulk = useBulkUpdateOrderStatus();

  const rows = data?.data ?? [];
  const meta = data?.meta;
  const allSelected =
    rows.length > 0 && rows.every((r) => selectedIds.has(r.id));

  const toggleAll = () => {
    if (allSelected) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        rows.forEach((r) => next.delete(r.id));
        return next;
      });
    } else {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        rows.forEach((r) => next.add(r.id));
        return next;
      });
    }
  };

  const toggleOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      await exportOrders(filters);
      toast.success("Export downloaded");
    } catch (err) {
      toast.error((err as Error).message || "Export failed");
    } finally {
      setExporting(false);
    }
  };

  const submitBulk = async () => {
    if (selectedIds.size === 0) return;
    try {
      const result = await bulk.mutateAsync({
        ids: Array.from(selectedIds),
        status: bulkStatus,
        note: bulkNote.trim() || undefined,
      });
      toast.success(
        `Updated ${result.modified} of ${result.matched} orders${
          result.errors.length ? ` · ${result.errors.length} errors` : ""
        }`,
      );
      setBulkModalOpen(false);
      setSelectedIds(new Set());
      setBulkNote("");
    } catch (err) {
      toast.error((err as Error).message || "Bulk update failed");
    }
  };

  const selectColumn: ColumnDef<AdminOrderListRow>[] = [
    {
      id: "select",
      header: () => (
        <input
          type="checkbox"
          checked={allSelected}
          onChange={toggleAll}
          className="accent-accent"
        />
      ),
      cell: ({ row }) => (
        <input
          type="checkbox"
          checked={selectedIds.has(row.original.id)}
          onChange={() => toggleOne(row.original.id)}
          onClick={(e) => e.stopPropagation()}
          className="accent-accent"
        />
      ),
      enableSorting: false,
      size: 40,
    },
  ];

  const columns: ColumnDef<AdminOrderListRow>[] = [
    // Bulk selection only for roles that can change orders.
    ...(canWrite ? selectColumn : []),
    {
      accessorKey: "id",
      header: "Order ID",
      cell: ({ row }) => (
        <Link
          href={`/orders/${row.original.id}`}
          className="text-primary font-semibold text-sm hover:text-accent transition-colors"
          onClick={(e) => e.stopPropagation()}
        >
          {row.original.id}
          {row.original.orderType === "bulk" && <BulkBadge />}
          {row.original.isTest && (
            <span
              title="Test Mode order: never shipped, not counted in revenue"
              className="ml-1.5 align-middle text-[10px] font-bold px-1.5 py-0.5 rounded-pill bg-warning text-white"
            >
              TEST
            </span>
          )}
        </Link>
      ),
    },
    {
      accessorKey: "customer",
      header: "Customer",
      cell: ({ row }) => (
        <div>
          <p className="text-text-primary text-sm font-medium">{row.original.customer}</p>
          <p className="text-text-tertiary text-xs">{row.original.city}</p>
        </div>
      ),
    },
    {
      accessorKey: "date",
      header: "Date",
      cell: ({ row }) =>
        row.original.date ? (
          <span className="text-text-secondary text-sm">{formatDate(row.original.date)}</span>
        ) : (
          <span className="text-text-tertiary text-sm">—</span>
        ),
    },
    {
      accessorKey: "itemCount",
      header: "Items",
      cell: ({ row }) => (
        <span className="text-text-secondary text-sm">
          {row.original.itemCount} item{row.original.itemCount !== 1 ? "s" : ""}
        </span>
      ),
    },
    {
      accessorKey: "total",
      header: "Amount",
      cell: ({ row }) => (
        <span className="text-text-primary font-semibold text-sm">{formatINR(row.original.total, row.original.orderType === "bulk" ? 2 : 0)}</span>
      ),
    },
    {
      accessorKey: "paymentMethod",
      header: "Payment",
      cell: ({ row }) => (
        <span className="text-text-secondary text-sm">{row.original.paymentMethod}</span>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <StatusChip status={orderStatusLabel(row.original)} />,
    },
    {
      id: "actions",
      header: "",
      enableSorting: false,
      cell: ({ row }) => (
        <Link href={`/orders/${row.original.id}`} onClick={(e) => e.stopPropagation()}>
          <button className="text-text-tertiary hover:text-primary transition-colors p-1">
            <Eye className="w-4 h-4" />
          </button>
        </Link>
      ),
    },
  ];

  return (
    <div>
      {/* Bulk actions bar */}
      {canWrite && selectedIds.size > 0 && (
        <div className="bg-primary text-white rounded-card px-4 py-3 mb-3 flex items-center gap-3">
          <span className="text-sm font-medium">{selectedIds.size} selected</span>
          <button
            onClick={() => setBulkModalOpen(true)}
            className="bg-accent text-text-primary text-xs font-semibold rounded-pill px-3 py-1.5"
          >
            Update Status
          </button>
          <button
            onClick={() => setSelectedIds(new Set())}
            className="text-xs text-white/70 hover:text-white"
          >
            Clear
          </button>
        </div>
      )}

      {/* Filter bar */}
      <div className="bg-surface rounded-card shadow-card p-3 mb-4">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex gap-1.5 flex-wrap">
            {TABS.map((tab) => {
              const count =
                tab.value === "All"
                  ? counts.data?.All ?? 0
                  : counts.data?.[tab.value as AdminOrderStatus] ?? 0;
              const active = activeTab === tab.value;
              return (
                <button
                  key={tab.value}
                  onClick={() => {
                    setActiveTab(tab.value);
                    setPage(1);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-pill px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    active
                      ? "bg-primary text-white border-0"
                      : "bg-surface text-text-primary border border-divider"
                  }`}
                >
                  {tab.label}
                  {count > 0 && (
                    <span
                      className={`px-1.5 rounded-pill text-[10.5px] font-semibold ${
                        active ? "bg-white/20 text-white" : "bg-surface-variant text-text-secondary"
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <div className="flex-1" />
          <div className="flex items-center gap-2 bg-surface-variant rounded-input px-3 h-9 text-text-secondary text-xs">
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
              className="bg-transparent border-0 focus:outline-none text-xs"
            />
            <span>→</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
              className="bg-transparent border-0 focus:outline-none text-xs"
            />
          </div>
          <SearchInput
            placeholder="Search order ID or customer…"
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            width="w-52"
          />
          {canExport && (
            <button
              onClick={handleExport}
              disabled={exporting}
              className="border border-divider text-text-secondary font-medium text-sm rounded-button h-9 px-4 hover:bg-surface-variant transition-colors flex items-center gap-2 flex-shrink-0 disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              {exporting ? "Exporting…" : "Export CSV"}
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="bg-surface rounded-card shadow-card overflow-hidden">
        {isLoading && rows.length === 0 ? (
          <div className="py-16 text-center text-text-tertiary text-sm flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            Loading orders…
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
              emptyTitle="No orders found"
              emptyDescription="Try adjusting the filters or search query"
            />
            {meta && (meta.totalPages ?? 1) > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-divider">
                <span className="text-xs text-text-tertiary">
                  Page {meta.page ?? 1} of {meta.totalPages ?? 1} · {meta.total ?? 0} total
                  {isFetching ? " · refreshing…" : ""}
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

      <ModalWrapper
        open={bulkModalOpen}
        onClose={() => setBulkModalOpen(false)}
        title={`Update ${selectedIds.size} order${selectedIds.size === 1 ? "" : "s"}`}
        width="max-w-md"
        footer={
          <>
            <button
              onClick={() => setBulkModalOpen(false)}
              className="border border-divider text-text-secondary font-medium text-sm rounded-button h-11 px-4 hover:bg-surface-variant"
            >
              Cancel
            </button>
            <button
              onClick={submitBulk}
              disabled={bulk.isPending}
              className="bg-accent hover:bg-accent-dark text-text-primary font-semibold text-sm rounded-button h-11 px-4 disabled:opacity-60"
            >
              {bulk.isPending ? "Updating…" : "Confirm Update"}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="text-xs font-medium text-text-secondary mb-1 block">
              New Status
            </label>
            <select
              value={bulkStatus}
              onChange={(e) => setBulkStatus(e.target.value as AdminOrderStatus)}
              className="bg-surface-variant border border-divider rounded-input h-11 px-3 text-sm text-text-primary w-full focus:outline-none focus:border-primary"
            >
              {ADMIN_ORDER_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-text-secondary mb-1 block">
              Note (optional)
            </label>
            <textarea
              value={bulkNote}
              onChange={(e) => setBulkNote(e.target.value)}
              rows={3}
              placeholder="Internal note to attach to each timeline entry"
              className="bg-surface-variant border border-divider rounded-input p-3 text-sm text-text-primary w-full focus:outline-none focus:border-primary"
            />
          </div>
          <p className="text-xs text-text-tertiary">
            Calls <span className="font-mono">POST /v1/admin/orders/bulk-status</span>.
            Delivered orders cannot be reverted; any failures are reported in the result.
          </p>
        </div>
      </ModalWrapper>
    </div>
  );
}
