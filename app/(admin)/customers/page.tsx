"use client";

import { useState } from "react";
import { ColumnDef } from "@tanstack/react-table";
import { Users, UserCheck, UserX, Ban, CheckCircle, Loader2, Download } from "lucide-react";
import toast from "react-hot-toast";

import { SearchInput } from "@/components/shared/search-input";
import { StatusChip } from "@/components/shared/status-chip";
import { DataTable } from "@/components/shared/data-table";
import {
  AdminCustomer,
  exportCustomers,
  useAdminCustomers,
  useToggleCustomerBlock,
} from "@/lib/api/customers";
import { formatINR } from "@/lib/utils/currency";
import { formatDate } from "@/lib/utils/date";

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

function BlockButton({ customer }: { customer: AdminCustomer }) {
  const toggle = useToggleCustomerBlock();
  const blocked = customer.isBlocked;

  const onClick = async () => {
    try {
      await toggle.mutateAsync({ id: customer.id, block: !blocked });
      toast.success(blocked ? `${customer.name} can order again` : `${customer.name} can't order any more`);
    } catch (err) {
      toast.error((err as Error).message || "Couldn't save. Try again.");
    }
  };

  return (
    <button
      onClick={onClick}
      disabled={toggle.isPending}
      className={`h-11 px-3 inline-flex items-center gap-1.5 rounded-button text-sm font-medium transition-colors ${
        blocked ? "text-success hover:bg-success-surface" : "text-text-secondary hover:text-error hover:bg-error-surface"
      } disabled:opacity-50`}
      title={blocked ? "Let them order again" : "Stop them from ordering"}
    >
      {blocked ? <CheckCircle className="w-4 h-4" /> : <Ban className="w-4 h-4" />}
      {blocked ? "Unblock" : "Block"}
    </button>
  );
}

export default function CustomersPage() {
  const [search, setSearch] = useState("");
  const [cityFilter, setCityFilter] = useState("");
  const [status, setStatus] = useState<"all" | "active" | "blocked">("all");
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);

  const filters = {
    search: search.trim() || undefined,
    city: cityFilter || undefined,
    status,
    page,
    limit: 20,
  };
  const { data, isLoading, isError, error, refetch, isFetching } = useAdminCustomers(filters);
  const rows = data?.data ?? [];
  const meta = data?.meta;

  const handleExport = async () => {
    setExporting(true);
    try {
      await exportCustomers(filters);
      toast.success("Downloaded");
    } catch (err) {
      toast.error((err as Error).message || "Couldn't download");
    } finally {
      setExporting(false);
    }
  };

  const totalCustomers = meta?.total ?? rows.length;
  const blockedCount = rows.filter((c) => c.isBlocked).length;

  const columns: ColumnDef<AdminCustomer>[] = [
    {
      id: "customer",
      header: "Customer",
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center text-xs font-semibold flex-shrink-0">
            {initials(row.original.name)}
          </div>
          <div>
            <p className="text-text-primary text-sm font-medium">{row.original.name}</p>
            {row.original.email && (
              <p className="text-text-tertiary text-xs">{row.original.email}</p>
            )}
          </div>
        </div>
      ),
    },
    {
      accessorKey: "phone",
      header: "Phone",
      cell: ({ row }) => <span className="text-text-secondary text-sm">{row.original.phone}</span>,
    },
    {
      accessorKey: "city",
      header: "Town",
      cell: ({ row }) => <span className="text-text-secondary text-sm">{row.original.city}</span>,
    },
    {
      accessorKey: "ordersCount",
      header: "Orders",
      cell: ({ row }) => (
        <span className="text-text-primary font-semibold text-sm">{row.original.ordersCount}</span>
      ),
    },
    {
      accessorKey: "lifetimeValue",
      header: "Bought for",
      cell: ({ row }) => (
        <span className="text-text-primary font-semibold text-sm">
          {formatINR(row.original.lifetimeValue)}
        </span>
      ),
    },
    {
      accessorKey: "joinedAt",
      header: "Joined",
      cell: ({ row }) =>
        row.original.joinedAt ? (
          <span className="text-text-secondary text-sm">{formatDate(row.original.joinedAt)}</span>
        ) : (
          <span className="text-text-tertiary text-sm">—</span>
        ),
    },
    {
      id: "status",
      header: "Status",
      cell: ({ row }) => (
        <StatusChip status={row.original.isBlocked ? "Blocked" : "Active"} />
      ),
    },
    {
      id: "actions",
      header: "",
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <BlockButton customer={row.original} />
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
        {[
          {
            label: "Customers",
            value: meta?.total != null ? String(meta.total) : String(totalCustomers),
            icon: Users,
          },
          {
            label: "Can order (on this page)",
            value: String(rows.length - blockedCount),
            icon: UserCheck,
          },
          {
            label: "Blocked (on this page)",
            value: String(blockedCount),
            icon: UserX,
          },
        ].map(({ label, value, icon: Icon }) => (
          <div key={label} className="bg-surface rounded-card shadow-card p-5 flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-card bg-accent-light text-accent flex items-center justify-center flex-shrink-0">
              <Icon className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <p className="text-xs text-text-secondary">{label}</p>
              <p className="text-2xl font-semibold leading-tight mt-0.5 text-text-primary">{value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-surface rounded-card shadow-card p-3 mb-4 flex flex-wrap items-center gap-3">
        <SearchInput
          placeholder="Search by name, phone or email"
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          width="flex-1 min-w-[220px]"
        />
        <input
          value={cityFilter}
          onChange={(e) => {
            setCityFilter(e.target.value);
            setPage(1);
          }}
          placeholder="Town"
          className="bg-surface border border-divider rounded-input h-11 px-3 text-sm text-text-primary focus:outline-none focus:border-primary w-32 flex-1 sm:flex-none"
        />
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as typeof status);
            setPage(1);
          }}
          className="bg-surface border border-divider rounded-input h-11 px-3 text-sm text-text-primary focus:outline-none focus:border-primary"
        >
          <option value="all">All customers</option>
          <option value="active">Can order</option>
          <option value="blocked">Blocked</option>
        </select>
        <button
          onClick={handleExport}
          disabled={exporting}
          className="border border-divider text-text-secondary font-medium text-sm rounded-button h-11 px-4 hover:bg-surface-variant transition-colors flex items-center gap-2 disabled:opacity-50"
        >
          <Download className="w-3.5 h-3.5" />
          {exporting ? "Downloading…" : "Download"}
        </button>
      </div>

      <div className="bg-surface rounded-card shadow-card overflow-hidden">
        {isLoading && rows.length === 0 ? (
          <div className="py-16 text-center text-text-tertiary text-sm flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading customers…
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
              emptyTitle="No customers found"
              emptyDescription="Try fewer letters."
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
